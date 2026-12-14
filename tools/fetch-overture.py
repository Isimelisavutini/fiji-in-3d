#!/usr/bin/env python3
"""
Fetch Overture Maps Foundation data for Fiji (Viti Levu) and export compact JSON layers
for Virtual City:
  - city/map/data/global/overture-places.json        (high-confidence Places across the 13 towns)
  - city/map/data/global/overture-main-bridges.json  (explicit is_bridge spans on trunk/primary roads)

Setup (one-time):
  python3 -m venv .venv
  source .venv/bin/activate
  pip install overturemaps

Usage:
  python3 tools/fetch-overture.py
  python3 tools/fetch-overture.py --min-confidence 0.7
"""
import argparse
import json
import math
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOWNS_PATH = ROOT / "tools" / "towns.json"
OUT_PLACES = ROOT / "city" / "map" / "data" / "global" / "overture-places.json"
OUT_BRIDGES = ROOT / "city" / "map" / "data" / "global" / "overture-main-bridges.json"

# Viti Levu bounding box (min_lon, min_lat, max_lon, max_lat)
VITI_LEVU_BBOX = (177.25, -18.30, 178.70, -17.30)

# Exact projection constants from city/map/projection.js (Albert Park, Suva origin)
LAT0 = -18.140
LON0 = 178.435
KX = 111320.0 * math.cos(math.radians(LAT0))
KZ = 110574.0


def to_xz(lon: float, lat: float) -> tuple[int, int]:
    x = (lon - LON0) * KX
    z = (LAT0 - lat) * KZ
    return round(x), round(z)


def run_overture_download(overture_bin: str, bbox: tuple[float, float, float, float], feature_type: str, out_path: Path) -> None:
    bbox_str = ",".join(str(v) for v in bbox)
    cmd = [
        overture_bin,
        "download",
        f"--bbox={bbox_str}",
        "-f",
        "geojson",
        f"--type={feature_type}",
        "-o",
        str(out_path),
    ]
    print(f"Running: {' '.join(cmd)}", flush=True)
    subprocess.run(cmd, check=True)


def find_town(lon: float, lat: float, towns: dict) -> tuple[str | None, str | None]:
    for town_id, (name, box) in towns.items():
        if box[0] <= lon <= box[2] and box[1] <= lat <= box[3]:
            return town_id, name
    return None, None


def extract_places(geojson_path: Path, towns: dict, min_conf: float) -> dict:
    raw = json.loads(geojson_path.read_text(encoding="utf-8"))
    features = raw.get("features", [])
    places = []
    by_town = {}
    sources = {}

    for f in features:
        geom = f.get("geometry") or {}
        if geom.get("type") != "Point":
            continue
        coords = geom.get("coordinates") or []
        if len(coords) < 2:
            continue
        lon, lat = float(coords[0]), float(coords[1])
        props = f.get("properties") or {}
        conf = float(props.get("confidence") or 0.0)
        if conf < min_conf:
            continue
        name = (props.get("names") or {}).get("primary")
        if not name or not name.strip():
            continue
        town_id, town_name = find_town(lon, lat, towns)
        if not town_id:
            continue

        cats = props.get("categories") or props.get("taxonomy") or {}
        category = cats.get("primary") or "place"
        src_list = props.get("sources") or []
        dataset = src_list[0].get("dataset", "Overture") if src_list and isinstance(src_list[0], dict) else "Overture"
        sources[dataset] = sources.get(dataset, 0) + 1
        by_town[town_id] = by_town.get(town_id, 0) + 1

        x, z = to_xz(lon, lat)
        places.append({
            "id": props.get("id"),
            "name": name.strip(),
            "category": category,
            "confidence": round(conf, 3),
            "townId": town_id,
            "town": town_name,
            "lat": round(lat, 5),
            "lon": round(lon, 5),
            "x": x,
            "z": z,
            "source": dataset,
        })

    places.sort(key=lambda p: (p["townId"], -p["confidence"], p["name"]))
    return {
        "source": "Overture Maps Foundation (theme=places/type=place)",
        "license": "CDLA-Permissive-2.0 (see https://docs.overturemaps.org/attribution/)",
        "minConfidence": min_conf,
        "summary": {
            "total": len(places),
            "byTown": dict(sorted(by_town.items())),
            "bySource": dict(sorted(sources.items())),
        },
        "places": places,
    }


def bridge_spans(road_flags) -> list[tuple[float, float]]:
    if not road_flags:
        return []
    spans = []
    for entry in road_flags:
        if not isinstance(entry, dict):
            continue
        vals = entry.get("values") or []
        if "is_bridge" not in vals:
            continue
        between = entry.get("between")
        if isinstance(between, list) and len(between) == 2:
            a, b = float(between[0]), float(between[1])
            spans.append((max(0.0, min(1.0, a)), max(0.0, min(1.0, b))))
        else:
            spans.append((0.0, 1.0))
    return spans


def point_at_fraction(coords: list, frac: float) -> tuple[float, float, float]:
    """Return (lon, lat, total_length_m) at fraction frac in [0, 1] along a LineString."""
    xz = [to_xz(c[0], c[1]) for c in coords]
    cum = [0.0]
    for i in range(1, len(xz)):
        cum.append(cum[-1] + math.hypot(xz[i][0] - xz[i - 1][0], xz[i][1] - xz[i - 1][1]))
    total = cum[-1]
    if total <= 0:
        return float(coords[0][0]), float(coords[0][1]), 0.0
    target = frac * total
    for i in range(1, len(cum)):
        if cum[i] >= target:
            seg = cum[i] - cum[i - 1]
            t = (target - cum[i - 1]) / seg if seg > 0 else 0.0
            lon = coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * t
            lat = coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * t
            return float(lon), float(lat), total
    return float(coords[-1][0]), float(coords[-1][1]), total


def extract_main_bridges(geojson_path: Path, towns: dict) -> dict:
    raw = json.loads(geojson_path.read_text(encoding="utf-8"))
    features = raw.get("features", [])
    bridges = []
    by_class = {}

    for f in features:
        geom = f.get("geometry") or {}
        if geom.get("type") != "LineString":
            continue
        props = f.get("properties") or {}
        if props.get("subtype") != "road":
            continue
        road_class = props.get("class") or ""
        if road_class not in ("motorway", "trunk", "primary"):
            continue
        spans = bridge_spans(props.get("road_flags"))
        if not spans:
            continue

        coords = geom.get("coordinates") or []
        if len(coords) < 2:
            continue
        name = (props.get("names") or {}).get("primary") or f"Unnamed {road_class} bridge"
        seg_id = props.get("id")

        for idx, (f0, f1) in enumerate(spans):
            mid_frac = (f0 + f1) / 2.0
            lon, lat, total_m = point_at_fraction(coords, mid_frac)
            x, z = to_xz(lon, lat)
            town_id, town_name = find_town(lon, lat, towns)
            span_m = round(abs(f1 - f0) * total_m, 1)
            by_class[road_class] = by_class.get(road_class, 0) + 1

            bridges.append({
                "id": f"{seg_id}#{idx}" if len(spans) > 1 else seg_id,
                "name": name.strip(),
                "class": road_class,
                "lengthM": span_m,
                "townId": town_id,
                "town": town_name,
                "lat": round(lat, 5),
                "lon": round(lon, 5),
                "x": x,
                "z": z,
                "hasSpeedLimit": bool(props.get("speed_limits")),
                "hasAccessRules": bool(props.get("access_restrictions")),
            })

    bridges.sort(key=lambda b: (b["class"], b["name"], b["x"], b["z"]))
    return {
        "source": "Overture Maps Foundation (theme=transportation/type=segment, is_bridge)",
        "license": "ODbL 1.0 (OpenStreetMap & Overture Maps Foundation)",
        "summary": {
            "total": len(bridges),
            "byClass": dict(sorted(by_class.items())),
        },
        "bridges": bridges,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Fetch Overture Maps Fiji Places & Main-Road Bridges")
    parser.add_argument("--min-confidence", type=float, default=0.7, help="Minimum Places confidence (default: 0.7)")
    parser.add_argument("--overture-bin", default="overturemaps", help="Path to overturemaps CLI binary")
    args = parser.parse_args()

    towns = json.loads(TOWNS_PATH.read_text(encoding="utf-8"))

    with tempfile.TemporaryDirectory(prefix="vc-overture-") as tmp:
        tmp_dir = Path(tmp)
        places_raw = tmp_dir / "viti_levu_places.geojson"
        roads_raw = tmp_dir / "viti_levu_segments.geojson"

        run_overture_download(args.overture_bin, VITI_LEVU_BBOX, "place", places_raw)
        run_overture_download(args.overture_bin, VITI_LEVU_BBOX, "segment", roads_raw)

        places_out = extract_places(places_raw, towns, args.min_confidence)
        bridges_out = extract_main_bridges(roads_raw, towns)

        OUT_PLACES.write_text(json.dumps(places_out, indent=2) + "\n", encoding="utf-8")
        OUT_BRIDGES.write_text(json.dumps(bridges_out, indent=2) + "\n", encoding="utf-8")

        print("Overture Places written:", OUT_PLACES, places_out["summary"])
        print("Overture Main Bridges written:", OUT_BRIDGES, bridges_out["summary"])


if __name__ == "__main__":
    main()

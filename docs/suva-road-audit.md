# Suva road route audit

Scope: Suva map and simulator at commit 2c9fa4e. The Drive roadmap identifies Victoria Parade, Queen Elizabeth Drive and Grantham Road as the first corridors to validate. The checked-in OpenStreetMap extract supplies the route geometry.

| Check | Result |
| --- | --- |
| Road and path records | 1,190 with 324 distinct non-empty names |
| Drivable records | 1,021 and about 174.6 km of mapped centreline, including separate carriageways |
| One-way flags | 216 drivable records |
| Lane counts | Present on 90 records |
| Connectivity | Four undirected components by shared rounded coordinates. The largest contains 1,007 road records. The others contain 12, 1 and 1. |
| Repeated adjacent points | No zero-length segments in the source extract |

Connectivity counts describe the extracted graph before direction, access, or turn restrictions. A small component can be intentional or an extract boundary and needs evidence before connecting it.

## Priority corridors

- Victoria Parade has six mapped road records. Five are flagged one-way. Test continuity across the way splits in both traffic directions using the applicable carriageways.
- Queen Elizabeth Drive has 14 records. Nine are flagged one-way. Check continuity across the divided sections and roundabouts.
- Grantham Road has eight records, all with a lane count of four. Four are flagged one-way. Check pedestrian crossings and lane markings against street imagery before altering the source.
- Constitution Avenue is stored as one two-way, two-lane road and is a useful comparison near Government Buildings.

## Applied to Suva

Use the existing centreline, roundabout, kerb and marking geometry. Suva traffic now keeps speed at shape points and prefers the same named public corridor where a way ends. A vehicle reaching a one-way dead end stops and respawns rather than repeatedly trying the same node within one frame.

The extract has road class, names, widths, one-way flags and some lane counts. It does not encode turn restrictions, bridge layers, speed limits or private access. The existing graph joins by rounded coordinate, and the declared widths and traffic speeds can be estimates. Review those gaps against a fresh OpenStreetMap extract before using the simulator for detailed route validation. The Drive roadmap describes planned architecture and supplies corridor priorities rather than replacement geometry.

## Verification

The routing selector preferred a legal same-name continuation at 4 Victoria Parade, 16 Queen Elizabeth Drive and 8 Grantham Road directed way ends in the checked-in map. Synthetic checks covered a bend with a service-road branch and an empty set of exits. Full-scene browser driving still needs visual verification.

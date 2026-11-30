#!/usr/bin/env python3
"""Acquire Pacific Data Hub Tikina rasters; export categorical local grid."""
import argparse
import json
import math
from pathlib import Path
import shutil
import zipfile
import numpy as np
import requests
import rasterio
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_bounds
from pyproj import Transformer

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/lulc'
OUT = ROOT / 'city/map/data/global'
LAT0, LON0 = -18.140, 178.435
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574
NAMES = ['water','mangrove','bare_soil_rock','urban_impervious',
         'cropland_agriculture','grassland','shrubland','trees']
MAPPING = dict(enumerate(NAMES, 1))
API = 'https://pacificdata.org/data/api/3/action/package_show'

def acquire(years):
    for year in years:
        slug = f'fiji-land-use-land-cover-{year}'
        try:
            r = requests.get(API, params={'id': slug}, timeout=60)
            r.raise_for_status()
            package = r.json()['result']
            resource = next(x for x in package['resources']
                            if x.get('format','').upper() == 'ZIP'
                            or x['url'].lower().split('?')[0].endswith('.zip'))
            folder = RAW / str(year)
            folder.mkdir(parents=True, exist_ok=True)
            archive = folder / 'dataset.zip'
            if not archive.exists():
                temp = archive.with_suffix('.part')
                with requests.get(resource['url'], stream=True, timeout=(30,120)) as response:
                    response.raise_for_status()
                    with temp.open('wb') as fp:
                        for chunk in response.iter_content(1024*1024):
                            fp.write(chunk)
                if not zipfile.is_zipfile(temp):
                    raise ValueError('Resource is not a ZIP archive')
                temp.replace(archive)
            with zipfile.ZipFile(archive) as zf:
                # Extract only TIFF members and reject traversal.
                for entry in zf.infolist():
                    if Path(entry.filename).suffix.lower() not in ('.tif','.tiff'):
                        continue
                    dest = (folder / entry.filename).resolve()
                    if not dest.is_relative_to(folder.resolve()):
                        raise ValueError('Unsafe ZIP member')
                    dest.parent.mkdir(parents=True, exist_ok=True)
                    with zf.open(entry) as src, dest.open('wb') as dst:
                        shutil.copyfileobj(src,dst)
            files = sorted(p for p in folder.rglob('*') if p.suffix.lower() in ('.tif','.tiff'))
            if not files:
                raise ValueError('No GeoTIFFs in archive')
            return year, files, resource['url']
        except (requests.RequestException, KeyError, StopIteration, ValueError, zipfile.BadZipFile) as exc:
            print(f'{year}: {exc}')
    raise RuntimeError('No usable LULC dataset')

def inspect(files):
    observed, inventory = set(), []
    for file in files:
        with rasterio.open(file) as src:
            if src.crs is None or src.count != 1:
                raise ValueError(f'Unexpected raster format: {file}')
            codes = set()
            for _, window in src.block_windows(1):
                values = np.unique(src.read(1,window=window,masked=True).compressed())
                if not np.all(np.isfinite(values)) or not np.all(values == np.floor(values)):
                    raise ValueError(f'Non-integer unmasked classes: {file}')
                codes.update(map(int,values))
            if codes - MAPPING.keys():
                raise ValueError(f'Unexpected codes {codes - MAPPING.keys()} in {file}; review source legend and nodata')
            observed.update(codes)
            item = {'file':str(file.relative_to(ROOT)), 'codes':sorted(codes),
                    'nodata':None if src.nodata is None else str(src.nodata), 'crs':str(src.crs)}
            inventory.append(item)
            print(json.dumps(item))
    if observed != MAPPING.keys():
        raise ValueError(f'Expected all eight documented classes, observed {sorted(observed)}')
    return inventory

def export(files, bounds, cell):
    x0,z0,x1,z1 = bounds
    w,h = math.ceil((x1-x0)/cell),math.ceil((z1-z0)/cell)
    if min(w,h)<1 or w*h>30_000_000:
        raise ValueError('Invalid or oversized grid; use larger --cell')
    west,east = LON0+x0/KX,LON0+(x0+w*cell)/KX
    north,south = LAT0-z0/KZ,LAT0-(z0+h*cell)/KZ
    # Keep original split Tikina files separate. Destination is Viti Levu only.
    if not (-180 <= west < east <= 180):
        raise ValueError('Export AOI crosses antimeridian; split it before exporting')
    transform = from_bounds(west,south,east,north,w,h)
    result = np.zeros((h,w),dtype=np.uint8)
    for file in files:
        with rasterio.open(file) as src:
            # GDAL handles source CRS (including EPSG:3460) directly. Never merge
            # source longitude extents across the antimeridian.
            # Use masked reads so declared nodata and raster masks are respected.
            values = src.read(1,masked=True).filled(0).astype(np.uint8)
            part = np.zeros_like(result)
            reproject(values,part,src_transform=src.transform,src_crs=src.crs,
                      src_nodata=0,dst_transform=transform,dst_crs='EPSG:4326',
                      dst_nodata=0,resampling=Resampling.nearest)
            mask = (result == 0) & (part != 0)
            result[mask] = part[mask]
    if not result.any():
        raise ValueError('No data in requested AOI')
    return result, {'x0':x0,'z0':z0,'cell':cell,'w':w,'h':h}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--year',type=int,choices=[2021,2022],default=2022)
    p.add_argument('--cell',type=int,default=60)
    p.add_argument('--bounds',type=float,nargs=4,metavar=('X0','Z0','X1','Z1'))
    args=p.parse_args()
    if args.cell<=0:
        p.error('--cell must be positive')
    year, files, url = acquire([2022,2021] if args.year==2022 else [2021])
    inventory=inspect(files)
    bounds=args.bounds or json.loads((OUT/'island.json').read_text())['bounds']
    grid, meta=export(files,bounds,args.cell)
    meta.update(mapping=MAPPING,nodata=0,file='fiji-lulc.bin',year=year,
                source=f'https://pacificdata.org/data/dataset/fiji-land-use-land-cover-{year}',
                resource=url,license='ODbL',source_resolution_m=10,
                origin={'lat':LAT0,'lon':LON0},source_inventory=inventory,
                mapping_basis='Publisher numbered class legend; observed integer values validated against legend')
    # Demonstrate the official projected CRS without replacing the city frame.
    project=Transformer.from_crs('EPSG:4326','EPSG:3460',always_xy=True)
    print('Albert Park EPSG:3460:',project.transform(LON0,LAT0))
    OUT.mkdir(parents=True,exist_ok=True)
    (OUT/'fiji-lulc.bin').write_bytes(grid.tobytes())
    (OUT/'fiji-lulc-meta.json').write_text(json.dumps(meta,indent=2)+'\n')
    print(f'Exported {grid.shape}, {grid.nbytes} bytes, classes {np.unique(grid)}')

if __name__=='__main__':
    main()

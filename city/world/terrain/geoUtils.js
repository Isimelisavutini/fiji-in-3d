// Existing city frame is an equirectangular approximation, not EPSG:3460.
export const LAT0 = -18.140, LON0 = 178.435;
export const KX = 111320 * Math.cos(LAT0 * Math.PI / 180), KZ = 110574;
export const wrapLongitude = lon => ((lon + 180) % 360 + 360) % 360 - 180;
export function splitBounds([west,south,east,north]) {
  if (![west,south,east,north].every(Number.isFinite) || south > north || west < -180 || west > 180 || east < -180 || east > 180) throw new RangeError('Invalid geographic bounds');
  return west <= east ? [[west,south,east,north]] : [[west,south,180,north],[-180,south,east,north]];
}
export function toLocal(lon,lat) { return [wrapLongitude(lon-LON0)*KX,(LAT0-lat)*KZ]; }
export function toLonLat(x,z) { return [wrapLongitude(LON0+x/KX),LAT0-z/KZ]; }
// EPSG:3460 conversions belong in preprocessing via PROJ/rasterio;
// transform to EPSG:4326 before using toLocal, and reverse for export.

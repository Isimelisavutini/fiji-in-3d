export const PALETTE = Object.freeze({
  water:'#277CB5', mangrove:'#285E4D', bare_soil_rock:'#AA987F',
  urban_impervious:'#999DA3', cropland_agriculture:'#C5B653',
  grassland:'#91B65B', shrubland:'#718B46', trees:'#32643A'
});
export const DEFAULT_MAPPING = Object.freeze(Object.fromEntries(Object.keys(PALETTE).map((name,i)=>[i+1,name])));
let state=null, warned=false;
export function setLandCover(meta, pixels) {
  if (!meta) { state=null; return; }
  const {x0,z0,cell,w,h}=meta;
  if (![x0,z0,cell,w,h].every(Number.isFinite)||cell<=0||!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||pixels.length!==w*h) throw new Error('Invalid LULC grid');
  const mapping=meta.mapping??DEFAULT_MAPPING;
  if(Object.values(mapping).some(k=>!Object.hasOwn(PALETTE,k))) throw new Error('Unknown LULC class');
  state={...meta,mapping,pixels};
}
export function getLandCoverAt(x,z) {
  if(!state||!Number.isFinite(x)||!Number.isFinite(z)) return null;
  const {x0,z0,cell,w,h,pixels,mapping,nodata}=state;
  const i=Math.floor((x-x0)/cell),j=Math.floor((z-z0)/cell);
  if(i<0||j<0||i>=w||j>=h) return null;
  const code=pixels[j*w+i];
  return code===nodata?null:mapping[code]??null;
}
export async function loadLandCover(base, fetcher=globalThis.fetch) {
  try {
    const response=await fetcher(new URL('fiji-lulc-meta.json',base));
    if(!response.ok) throw new Error('Metadata unavailable');
    const meta=await response.json();
    if(!meta.mapping && !warned){console.warn('Fiji LULC: using unverified default class mapping');warned=true;}
    const grid=await fetcher(new URL(meta.file??'fiji-lulc.bin',base));
    if(!grid.ok) throw new Error('Grid unavailable');
    setLandCover(meta,new Uint8Array(await grid.arrayBuffer()));
  } catch {
    setLandCover(null);
    if(!warned){console.warn('Fiji LULC unavailable; default 1–8 mapping is provisional; run tools/fetch-fiji-lulc.py');warned=true;}
  }
}

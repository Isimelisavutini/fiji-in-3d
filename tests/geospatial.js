import assert from 'node:assert/strict';
import { terrain, enableOuterTerrain, disableOuterTerrain, prefetchOuterHeight } from '../city/world/terrain/heights.js';
import { decodeRGB, wrapTileX, pixelAt, createTerrariumProvider } from '../city/world/terrain/terrariumProvider.js';
import { splitBounds, toLocal, toLonLat } from '../city/world/terrain/geoUtils.js';
import { PALETTE, DEFAULT_MAPPING, getLandCoverAt, setLandCover } from '../city/world/terrain/landcover.js';

// Synthetic grids exercise the original triangle interpolation and priority.
terrain.index={fine:{tile:30,cell:30,size:2},fineSet:new Set(['0,0']),coarse:{x0:-240,z0:-240,cell:240,w:3,h:3},seabed:-4};
terrain.coarse=Float32Array.from([1,2,3,4,5,6,7,8,9]);
terrain.fine.set('0,0',{h:Float32Array.from([10,20,30,40])});
const points=[[0,0],[15,15],[20,20],[-240,-240],[-120,-120],[240,240]];
const expected=[10,25,30,1,3,9];
// heights are interpolated in floating point, so compare to within a micrometre
const close=(actual,want)=>assert.deepEqual(actual.map(v=>Math.round(v*1e6)/1e6),want);
close(points.map(p=>terrain.heightAt(...p)),expected);
let fetched=0;
enableOuterTerrain({provider:{sample:()=>123,ensurePoint:async()=>{fetched++;}}});
close(points.map(p=>terrain.heightAt(...p)),expected);
await prefetchOuterHeight(0,0); assert.equal(fetched,0);
assert.equal(await prefetchOuterHeight(100000,100000),123); assert.equal(fetched,1);
terrain.denarau={bounds:[-10,-10,10,10],size:2,cell:20,h:Float32Array.from([1,3,5,7])};
assert.equal(terrain.heightAt(0,0),4);
disableOuterTerrain(); assert.equal(terrain.heightAt(100000,100000),-4);
assert.equal(decodeRGB(128,0,0),0);
assert.equal(decodeRGB(128,100,128),100.5);
assert.equal(decodeRGB(127,255,0),-1);
assert.equal(wrapTileX(-1,12),4095);
assert.equal(wrapTileX(4096,12),0);
assert.equal(Math.floor(pixelAt(179.9,-18,12)[0]/256),4094);
assert.equal(Math.floor(pixelAt(-179.9,-18,12)[0]/256),1);
assert.deepEqual(splitBounds([176.5,-21,-178,-12]),[[176.5,-21,180,-12],[-180,-21,-178,-12]]);
for(const lon of [179.9,-179.9]){
  const p=toLonLat(...toLocal(lon,-18));
  assert.ok(Math.abs(p[0]-lon)<1e-9);
  assert.ok(Math.abs(p[1]+18)<1e-9);
}
const missing=createTerrariumProvider({fetcher:async()=>({ok:false})});
assert.ok(Number.isNaN(await missing.ensurePoint(...toLocal(-179.9,-18))));
assert.equal(getLandCoverAt(0,0),null);
setLandCover({x0:0,z0:0,cell:10,w:3,h:3,nodata:0},Uint8Array.from([1,2,3,4,5,6,7,8,0]));
for(let i=0;i<8;i++){
  const name=getLandCoverAt(i%3*10,Math.floor(i/3)*10);
  assert.equal(name,DEFAULT_MAPPING[i+1]); assert.match(PALETTE[name],/^#[0-9A-F]{6}$/);
}
assert.equal(PALETTE.trees,'#32643A');
assert.equal(getLandCoverAt(20,20),null);
assert.equal(getLandCoverAt(-1,0),null);
setLandCover(null); assert.equal(getLandCoverAt(0,0),null);
console.log('Geospatial checks passed (synthetic grids, no live raster download).');

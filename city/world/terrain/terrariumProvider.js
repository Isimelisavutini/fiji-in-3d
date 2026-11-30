import { toLonLat } from './geoUtils.js';
export const decodeRGB = (r,g,b) => r*256+g+b/256-32768;
export const wrapTileX = (x,z) => ((x % 2**z)+2**z)%2**z;
export function pixelAt(lon,lat,z) {
  const n=256*2**z, phi=Math.max(-85.05112878,Math.min(85.05112878,lat))*Math.PI/180;
  return [(lon+180)/360*n-.5,(1-Math.asinh(Math.tan(phi))/Math.PI)/2*n-.5];
}
export function createTerrariumProvider({zoom=12,timeout=8000,fetcher=globalThis.fetch}={}) {
  const cache=new Map(), pending=new Map(), n=2**zoom;
  async function tile(x,y) {
    if(y<0||y>=n) return null;
    x=wrapTileX(x,zoom); const key=x+','+y;
    if(cache.has(key)) return cache.get(key);
    if(!pending.has(key)) pending.set(key,(async()=>{
      const abort=new AbortController(), timer=setTimeout(()=>abort.abort(),timeout);
      let bmp;
      try {
        const res=await fetcher('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+zoom+'/'+x+'/'+y+'.png',{signal:abort.signal});
        if(!res.ok) return null;
        bmp=await createImageBitmap(await res.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
        if(bmp.width!==256||bmp.height!==256) return null;
        const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(256,256):Object.assign(document.createElement('canvas'),{width:256,height:256});
        const ctx=canvas.getContext('2d'); ctx.drawImage(bmp,0,0);
        const rgba=ctx.getImageData(0,0,256,256).data, h=new Float32Array(65536);
        for(let i=0;i<h.length;i++) h[i]=rgba[i*4+3]?decodeRGB(...rgba.subarray(i*4,i*4+3)):NaN;
        cache.set(key,h); return h;
      } catch { return null; } finally {clearTimeout(timer);bmp?.close();}
    })().finally(()=>pending.delete(key)));
    return pending.get(key);
  }
  function pixel(x,y) {
    const tx=wrapTileX(Math.floor(x/256),zoom),ty=Math.floor(y/256);
    return cache.get(tx+','+ty)?.[((y%256+256)%256)*256+(x%256+256)%256] ?? NaN;
  }
  function sample(x,z) {
    const [u,v]=pixelAt(...toLonLat(x,z),zoom),i=Math.floor(u),j=Math.floor(v),fx=u-i,fy=v-j;
    let sum=0,w=0;
    for(const [dx,dy,a] of [[0,0,(1-fx)*(1-fy)],[1,0,fx*(1-fy)],[0,1,(1-fx)*fy],[1,1,fx*fy]]) {
      const h=pixel(i+dx,j+dy); if(Number.isFinite(h)&&a>0){sum+=h*a;w+=a;}
    }
    return w?sum/w:NaN;
  }
  async function ensurePoint(x,z) {
    const [u,v]=pixelAt(...toLonLat(x,z),zoom),i=Math.floor(u),j=Math.floor(v);
    await Promise.all([0,1].flatMap(dx=>[0,1].map(dy=>tile(Math.floor((i+dx)/256),Math.floor((j+dy)/256)))));
    return sample(x,z);
  }
  return {sample,ensurePoint};
}

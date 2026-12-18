// Convex road strips, spatially indexed; subtract convex polygons from triangulated footprints.
import * as THREE from '../shared/three.js';
import { points } from './projection.js';
import { offsetLine, roundCorners } from './road-geometry.js';
import { DRIVE, PATHS, roadWidth, drawnWidth } from './road-width.js';

const EPS=1e-7, CELL=40;
const cross=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
const signed=P=>P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a.x*b.z-b.x*a.z;},0)/2;
export const polygonArea=P=>Math.abs(signed(P));
const ccw=P=>signed(P)<0?P.slice().reverse():P;
const box=P=>P.reduce((b,p)=>[Math.min(b[0],p.x),Math.min(b[1],p.z),Math.max(b[2],p.x),Math.max(b[3],p.z)],[Infinity,Infinity,-Infinity,-Infinity]);
const overlap=(a,b)=>a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
function* keys(b){for(let x=Math.floor(b[0]/CELL);x<=Math.floor(b[2]/CELL);x++)for(let z=Math.floor(b[1]/CELL);z<=Math.floor(b[3]/CELL);z++)yield x+','+z;}
function hull(P){
 const a=P.slice().sort((p,q)=>p.x-q.x||p.z-q.z),lo=[],hi=[];
 for(const p of a){while(lo.length>1&&cross(lo.at(-2),lo.at(-1),p)<=EPS)lo.pop();lo.push(p);}
 for(const p of a.reverse()){while(hi.length>1&&cross(hi.at(-2),hi.at(-1),p)<=EPS)hi.pop();hi.push(p);}
 return lo.slice(0,-1).concat(hi.slice(0,-1));
}
function clean(P){
 const q=[];for(const p of P)if(!q.length||Math.hypot(p.x-q.at(-1).x,p.z-q.at(-1).z)>EPS)q.push(p);
 if(q.length>1&&Math.hypot(q[0].x-q.at(-1).x,q[0].z-q.at(-1).z)<=EPS)q.pop();
 return q;
}
function half(P,a,b,inside){
 const out=[];if(!P.length)return out;
 for(let i=0;i<P.length;i++){
  const p=P[i],q=P[(i+1)%P.length],d=cross(a,b,p),e=cross(a,b,q),ip=inside?d>=0:d<=0,iq=inside?e>=0:e<=0;
  if(ip)out.push(p);
  if(ip!==iq){const t=d/(d-e);out.push({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t});}
 }return clean(out);
}
function intersection(P,C){for(let i=0;i<C.length&&P.length>=3;i++)P=half(P,C[i],C[(i+1)%C.length],true);return P;}
function difference(P,C){
 const pieces=[];let remain=P;
 for(let i=0;i<C.length&&remain.length>=3;i++){
  const a=C[i],b=C[(i+1)%C.length],outside=half(remain,a,b,false);
  if(outside.length>=3&&polygonArea(outside)>EPS)pieces.push(outside);
  remain=half(remain,a,b,true);
 }return pieces;
}
function triangles(P){
 const q=clean(P);if(q.length<3)return [];
 return THREE.ShapeUtils.triangulateShape(q.map(p=>new THREE.Vector2(p.x,p.z)),[]).map(t=>ccw(t.map(i=>q[i])));
}
export function createRoadClearance(roads,setback=0.5){
 const cells=new Map();
 const insert=P=>{if(P.length<3)return;const item={P:ccw(P),b:box(P)};for(const k of keys(item.b)){if(!cells.has(k))cells.set(k,[]);cells.get(k).push(item);}};
 // Use the same rounded centerline and mitred offsets as the renderer. Also
 // cover original straight centerlines and junction discs conservatively.
 for(const r of roads){
  if(!DRIVE.has(r.t)&&!PATHS.has(r.t))continue;
  const P=points(r.p),hw=drawnWidth(r)/2, pad=hw+setback+0.02;
  if(P.length<2)continue;
  const Q=roundCorners(P,DRIVE.has(r.t)?hw+2:2),L=offsetLine(Q,pad),R=offsetLine(Q,-pad);
  for(let i=1;i<Q.length;i++)insert(hull([L[i-1],L[i],R[i],R[i-1]]));
  for(let i=1;i<P.length;i++){
   const a=P[i-1],b=P[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<EPS)continue;
   const ux=dx/len,uz=dz/len,nx=-uz,nz=ux;
   insert(ccw([{x:a.x-ux*pad+nx*pad,z:a.z-uz*pad+nz*pad},{x:b.x+ux*pad+nx*pad,z:b.z+uz*pad+nz*pad},{x:b.x+ux*pad-nx*pad,z:b.z+uz*pad-nz*pad},{x:a.x-ux*pad-nx*pad,z:a.z-uz*pad-nz*pad}]));
  }
 }
 function candidates(P){const b=box(P),out=new Set();for(const k of keys(b))for(const c of cells.get(k)||[])if(overlap(b,c.b))out.add(c);return [...out];}
 function intersects(P){if(P.length<3)return false;const T=triangles(P);return candidates(P).some(c=>T.some(t=>polygonArea(intersection(t,c.P))>EPS));}
 function clear(P,procedural=false){
  P=clean(P);if(P.length<3)return {parts:[],status:'skipped'};
  const near=candidates(P);if(!near.length||!intersects(P))return {parts:[P],status:'unchanged'};
  if(procedural)return {parts:[],status:'skipped'};
  let parts=triangles(P);
  for(const c of near)parts=parts.flatMap(p=>overlap(box(p),c.b)&&polygonArea(intersection(p,c.P))>EPS?difference(p,c.P):[p]);
  // Keep all connected residual pieces collectively when their total is viable.
  // Triangulated pieces are not independent buildings.
  if(parts.reduce((s,p)=>s+polygonArea(p),0)<6)return {parts:[],status:'skipped'};
  return {parts,status:'clipped'};
 }
 return {clear,intersects};
}
export const isProcedural=b=>b.procedural===true||b.fallback===true||b.source==='procedural'||b.source==='fallback';

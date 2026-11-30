// Adapted from the supplied TappooCity architectural reference; approximate heights.
// Absolute local X/Z coordinates, with every surface constrained to cleared polygons.
import * as THREE from '../../../../../../../../../city/shared/three.js';
import { signBoard } from '../../../../../../../../../city/shared/sign.js';
export const ROOF_HEIGHT = 21.55, SAIL_HEIGHT = 29.8;
const materials = Object.fromEntries(Object.entries({silver:'#d9e0e6',glass:'#165e6b',frame:'#83919f',blue:'#1372c4',roof:'#596570',base:'#b9bfc6',white:'#f1f5f9'}).map(([k,color])=>[k,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide,roughness:k==='glass'?0.24:0.55,metalness:k==='glass'?0.15:0.25})]));
export function buildTappooCity(b) {
 const g=new THREE.Group();g.name='tappoo-city';
 const y=b.y??0, bottom=b.y0??y;
 const buffers={};
 const triangle=(mat,a,c,d)=>{(buffers[mat]??=[]).push(...a,...c,...d);};
 const quad=(mat,a,c,d,e)=>{triangle(mat,a,c,d);triangle(mat,a,d,e);};
 const area=P=>P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p.x*q.z-q.x*p.z;},0)/2;
 // Remove internal partition edges by splitting at all collinear endpoints.
 const parts=b.parts??[b.P], all=parts.flat(), edges=new Map();
 const key=p=>Math.round(p.x*1e5)+','+Math.round(p.z*1e5);
 for(const raw of parts){
  const P=area(raw)<0?raw.slice().reverse():raw;
  const tri=THREE.ShapeUtils.triangulateShape(P.map(p=>new THREE.Vector2(p.x,p.z)),[]);
  for(const t of tri)triangle('roof',...t.map(i=>[P[i].x,y+ROOF_HEIGHT,P[i].z]));
  for(let i=0;i<P.length;i++){
   const a=P[i],c=P[(i+1)%P.length],dx=c.x-a.x,dz=c.z-a.z,L2=dx*dx+dz*dz;
   if(L2<1e-12)continue;
   const ts=[0,1];for(const p of all){const t=((p.x-a.x)*dx+(p.z-a.z)*dz)/L2;if(t>1e-6&&t<1-1e-6&&Math.abs(dx*(p.z-a.z)-dz*(p.x-a.x))/Math.sqrt(L2)<1e-5)ts.push(t);}
   ts.sort((a,b)=>a-b);
   for(let j=1;j<ts.length;j++){
    if(ts[j]-ts[j-1]<1e-6)continue;
    const at=t=>({x:a.x+dx*t,z:a.z+dz*t}),p=at(ts[j-1]),q=at(ts[j]),k=[key(p),key(q)].sort().join('|');
    if(edges.has(k))edges.delete(k);else edges.set(k,[p,q]);
   }
  }
 }
 // Creek side faces southwest; street sail wall faces northeast.
 const westSouth={x:-0.55,z:0.83};
 let signEdge=null;
 for(const [a,c] of edges.values()){
  const dx=c.x-a.x,dz=c.z-a.z,L=Math.hypot(dx,dz);if(L<0.05)continue;
  const nx=dz/L,nz=-dx/L, creek=nx*westSouth.x+nz*westSouth.z>0.35;
  const pt=(u,h,inset=0)=>[a.x+dx*u-nx*inset,y+h,a.z+dz*u-nz*inset];
  const strip=(m,u,v,lo,hi)=>quad(m,pt(u,lo),pt(v,lo),pt(v,hi),pt(u,hi));
  strip('base',0,1,bottom-y,0);
  const bays=Math.max(1,Math.ceil(L/2.8));
  for(let floor=0;floor<6;floor++){
   const lo=floor===0?0:4.3+(floor-1)*3.45,hi=floor===0?4.3:4.3+floor*3.45;
   strip('frame',0,1,lo,lo+0.35);
   for(let j=0;j<bays;j++){const u=j/bays,v=(j+1)/bays,trim=Math.min((v-u)*0.15,0.1/L);strip('glass',u+trim,v-trim,lo+0.35,hi-0.22);strip('frame',u,u+trim,lo+0.35,hi-0.22);strip('frame',v-trim,v,lo+0.35,hi-0.22);}
   strip('silver',0,1,hi-0.22,hi);
  }
  if(!creek&&L>2){
   const count=Math.max(1,Math.round(L/8));
   for(let j=0;j<count;j++){
    const u=j/count,v=(j+0.88)/count;
    // Curved stepped silhouette; no horizontal projection beyond cleared wall.
    const h0=23+6.8*((j+1)/count);
    for(let k=0;k<12;k++){
     const t=k/12,s=(k+1)/12,top=t=>h0-2*(1-t)+0.6*Math.sin(Math.PI*t);
     quad('silver',pt(u+(v-u)*t,4.5),pt(u+(v-u)*s,4.5),pt(u+(v-u)*s,top(s)),pt(u+(v-u)*t,top(t)));
    }
   }
  }else if(creek&&L>2){
   for(let j=0;j<Math.max(1,Math.floor(L/7));j++){
    const u=(j+0.1)/Math.max(1,Math.floor(L/7)),v=Math.min(1,u+0.35/L);
    strip('white',u,v,0,24);
   }
   // Twin triangular entrance trusses represented as flush facade triangles.
   if(L>7)for(const u of [0.25,0.65])triangle('white',pt(u-0.12,4.3),pt(u+0.12,4.3),pt(u,6.4));
  }
  if(!signEdge||L>signEdge.L)signEdge={a,c,L,nx,nz};
 }
 for(const [m,pos] of Object.entries(buffers)){
  if(!pos.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,materials[m]);mesh.name='tappoo-'+m;mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 }
 if(signEdge){const {a,c,L,nx,nz}=signEdge;const sign=signBoard(g,'TAPPOOCITY',Math.min(L*0.7,12),1.8,(a.x+c.x)/2-nx*0.08,y+19,(a.z+c.z)/2-nz*0.08,Math.atan2(nx,nz),'#e1e8ee','#1372c4');sign.name='TAPPOOCITY signage';}
 return g;
}

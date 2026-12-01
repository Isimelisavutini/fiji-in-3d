import * as THREE from '../../../../../../../../../city/shared/three.js';
import { drape } from '../../../../../../../../../city/world/terrain/drape.js';

// Local map coordinates along Scott Street, Usher Street, Thomson Street and Terry Walk.
// Each segment records its clearance from the mapped centreline to the usable frontage.
const block = [
  [-1059.3,-307.6,5.5], [-1036.1,-339.7,3.8], [-1005.9,-328.1,3.8],
  [-952.7,-290.4,5.25], [-982.7,-249.2,1.5], [-1036.1,-282.4,1.5]
];

// Surveyed bank vertices from the Suva map, ordered from the harbour to the
// upstream stream junction and back along the opposite bank.
const harbourBank = [
  [-1280.7,-480.8],
  [-1157.1,-376.4],
  [-1152.4,-383.7],
  [-1139.2,-381.8],
  [-1139.2,-375.4],
  [-1130.1,-373.6],
  [-1123,-363.4],
  [-1074.5,-306.9],
  [-1070.2,-306],
  [-1056,-292.2],
  [-1054.8,-290.7],
  [-1042,-278],
  [-997.6,-251],
  [-993.4,-247],
  [-988.8,-235.3],
  [-953.9,-186],
  [-936.8,-161.1],
  [-927.8,-149.2],
  [-916.4,-137.2],
  [-903.9,-129],
  [-896.3,-124],
  [-892,-120.7],
  [-875.8,-111.6],
  [-869.3,-106.6],
  [-850.4,-94.6],
  [-840.5,-87.7],
  [-822.3,-77.8],
  [-797.2,-60.1]
];
const oppositeBank = [
  [-811.2,-53.6],
  [-922.8,-136.2],
  [-932.2,-147.3],
  [-954.9,-174.3],
  [-978.8,-214],
  [-985,-220.5],
  [-989.5,-224.5],
  [-996.5,-231.2],
  [-1003.9,-238.4],
  [-1043.9,-263.6],
  [-1059.3,-282.5],
  [-1077.5,-296.1],
  [-1164.6,-333],
  [-1206.1,-293.2]
];
// The upstream OSM feature supplies a centreline only. Taper its estimated
// width from the measured bank opening to a narrow stream at its mapped head.
const upstream = [
  [-803.5,-55.9],
  [-792.3,-32.5],
  [-790,-12.2],
  [-787.8,14.9],
  [-771.9,60],
  [-742.4,96],
  [-710.6,120.8],
  [-695.6,130.8],
  [-635.7,163.7],
  [-590.3,204.3],
  [-567.6,238.1],
  [-549.4,278.7],
  [-522.2,310.2],
  [-476.8,335],
  [-426.8,346.3],
  [-376.9,373.4]
];
function channelOutline() {
  const first = harbourBank.at(-1), second = oppositeBank[0];
  const halfMouth = Math.hypot(first[0]-second[0], first[1]-second[1])/2;
  const left = [], right = [];
  for (let i=1; i<upstream.length; i++) {
    const previous = upstream[i-1], point = upstream[i], next = upstream[i+1] || point;
    const dx = next[0]-previous[0], dz = next[1]-previous[1];
    const halfWidth = 1.2 + (halfMouth-1.2) * Math.exp(-i/2.5);
    const k = halfWidth/Math.hypot(dx,dz);
    left.push([point[0]+dz*k,point[1]-dx*k]);
    right.push([point[0]-dz*k,point[1]+dx*k]);
  }
  // Continue along the mapped harbour shoreline on either side of the mouth.
  // Close the outer edge offshore, beyond the coarse terrain's coastal shelf.
  return [[-1086.4,-937.1],...harbourBank,...left,...right.reverse(),...oppositeBank,
    [-1304.8,-159.9],[-1356.5,-51.8],[-1390.4,33.4],[-1411.2,116.7],
    [-1428,243.9],[-1483.3,293.6],[-1493.6,382],[-2600,382],[-2600,-937.1]];
}

function surface(points, height, colour, name) {
  const outline = points.map(([x,z]) => new THREE.Vector2(x,-z));
  const geometry = new THREE.ShapeGeometry(new THREE.Shape(outline));
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0,height,0);
  const mesh = new THREE.Mesh(drape(geometry),new THREE.MeshStandardMaterial({
    color: colour, roughness: name === 'Nabukalou Creek' ? 0.32 : 0.9, side: THREE.DoubleSide
  }));
  mesh.name = name;
  mesh.receiveShadow = true;
  return mesh;
}

export function addTappooFrontage(scene) {
  scene.add(surface(block,0.025,'#c6bfae','TappooCity forecourt'));
  scene.add(surface(channelOutline(),0.037,'#287f97','Nabukalou Creek'));
}

export function fitMallToBlock(group, yaw) {
  const bounds = new THREE.Box3().setFromObject(group);
  const size = bounds.getSize(new THREE.Vector3());
  const middle = bounds.getCenter(new THREE.Vector3());
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const x = -1008, z = -296;
  let scale = Infinity;
  for (let i = 0; i < block.length; i++) {
    const [ax,az,clearance] = block[i], [bx,bz] = block[(i+1)%block.length];
    const length = Math.hypot(bx-ax,bz-az);
    const nx = (az-bz)/length, nz = (bx-ax)/length;
    const distance = Math.abs((x-ax)*nx + (z-az)*nz) - clearance;
    const radius = (size.x*Math.abs(nx*c-nz*s) + size.z*Math.abs(nx*s+nz*c))/2;
    scale = Math.min(scale,distance/radius);
  }
  group.scale.setScalar(scale);
  group.rotation.y = yaw;
  group.position.x = x - scale*(middle.x*c+middle.z*s);
  group.position.z = z - scale*(-middle.x*s+middle.z*c);
}

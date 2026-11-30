import * as THREE from '../../../../../../../../../city/shared/three.js';
import { drape } from '../../../../../../../../../city/world/terrain/drape.js';

// Local map coordinates along Scott Street, Usher Street, Thomson Street and Terry Walk.
// Each segment records its clearance from the mapped centreline to the usable frontage.
const block = [
  [-1059.3,-307.6,5.5], [-1036.1,-339.7,3.8], [-1005.9,-328.1,3.8],
  [-952.7,-290.4,5.25], [-982.7,-249.2,1.5], [-1036.1,-282.4,1.5]
];

// Both banks of the creek are present in the Suva coastline ring. The coarse
// terrain spans the channel, so give its mapped surface its own ground layer.
const creek = [
  [-1074.5,-306.9],[-1070.2,-306],[-1056,-292.2],[-1054.8,-290.7],
  [-1042,-278],[-997.6,-251],[-993.4,-247],[-988.8,-235.3],[-978.8,-214],
  [-985,-220.5],[-989.5,-224.5],[-996.5,-231.2],[-1003.9,-238.4],
  [-1043.9,-263.6],[-1059.3,-282.5],[-1077.5,-296.1]
];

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
  scene.add(surface(creek,0.037,'#317d84','Nabukalou Creek'));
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

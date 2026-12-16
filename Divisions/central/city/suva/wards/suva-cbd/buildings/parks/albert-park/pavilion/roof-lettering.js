/*
  "ALBERT PARK" painted in big pale letters along the roof, as the user's satellite view shows.
  Drawn on a canvas in the browser; in Node (tests) it is left out.
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';

export function buildRoofLettering(g, { L }, roof) {
  if (typeof document === 'undefined') return;
  const W = 2048, H = 256, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W; c.height = H;
  x.fillStyle = '#e9e7e1'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 200px Poppins, system-ui, sans-serif';
  x.fillText('ALBERT  PARK', W / 2, H / 2 + 8);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.8, L * 0.1), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.9, depthWrite: false }));
  // lying on the roof, reading from the field side (the plane's top edge toward the road)
  m.rotation.x = -Math.PI / 2 - roof.tilt; m.rotation.z = Math.PI;
  const zc = roof.cz - 2, yc = roof.cy + 0.34 + 0.29 + (zc - roof.cz) * Math.tan(roof.tilt) + 0.05;
  m.position.set(0, yc, zc); m.userData.sign = true; m.name = 'sign: ALBERT PARK roof';
  g.add(m);
}

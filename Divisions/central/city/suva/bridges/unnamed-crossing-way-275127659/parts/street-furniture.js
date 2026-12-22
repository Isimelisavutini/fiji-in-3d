/*
  What stands along the bridge: tall street lights with a curved arm over the road, the traffic
  lights and their stop line at the market end, and the "traffic lights 65 m" signs at the city end.
*/
import * as THREE from '../../../../../../../city/shared/three.js';
import * as trafficLight from '../../../../../../../city/props/traffic-light.js';
import { HALF_ROAD } from '../path.js';
import { sweep, stand, std, flat } from './sweep.js';

const POLE = 9.2;
/* the curved-arm pole itself, for g standing at the kerb: arm is the side (+1 or -1 along x) the road is on */
export function lightPole(g, arm, glow) {
  const steel = std('#c9ced0', 0.45, { metalness: 0.4 });
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 4, 0], [0, POLE - 1, 0], [arm * 0.5, POLE - 0.15, 0], [arm * 1.6, POLE + 0.12, 0]].map(p => new THREE.Vector3(...p)));
  const pole = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.075, 7), steel); pole.castShadow = true; g.add(pole);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.4, 8), steel); foot.position.y = 0.4; g.add(foot);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.13, 0.28), steel); head.position.set(arm * 1.95, POLE + 0.14, 0); g.add(head);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.22), glow); lamp.position.set(arm * 1.95, POLE + 0.06, 0); g.add(lamp);
  return g;
}
export const streetLight = (s, o, glow) => lightPole(stand(s, o), Math.sign(o), glow);      // stand(): +x is the traffic's left

export function trafficLights(root, s) {
  for (const o of [-1, 1]) { const g = stand(s, o * (HALF_ROAD + 0.5), 0.14); g.add(trafficLight.build({ lit: 'green', pole: '#e0a51e' })); root.add(g); }
  const line = sweep([[-HALF_ROAD + 0.4, 0.085], [HALF_ROAD - 0.4, 0.085]], s - 1.4, s - 1.1, flat('#e8e8e2', 0.85)); root.add(line);
}

function face(w, h, draw) {
  if (typeof document === 'undefined') return std('#eab02a');
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide });
}
const ahead = () => face(256, 256, g => {
  const diamond = (r, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(128, 128 - r); g.lineTo(128 + r, 128); g.lineTo(128, 128 + r); g.lineTo(128 - r, 128); g.fill(); };
  diamond(127, '#1a1a1a'); diamond(116, '#efb120');
  g.fillStyle = '#1a1a1a'; g.fillRect(108, 62, 40, 132);
  for (const y of [70, 110, 150]) for (const k of [1, -1]) { g.beginPath(); g.moveTo(128 + k * 20, y); g.lineTo(128 + k * 44, y); g.lineTo(128 + k * 20, y + 30); g.fill(); }
  [['#c3372c', 84], ['#e8a13a', 128], ['#3f9a54', 172]].forEach(([c, y]) => { g.fillStyle = c; g.beginPath(); g.arc(128, y, 13, 0, 7); g.fill(); });
});
const plate = () => face(256, 96, g => {
  g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#efb120'; g.fillRect(6, 6, 244, 84);
  g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 62px Poppins, system-ui, sans-serif'; g.fillText('65 m', 128, 51);
});
export function warningSigns(root, spots) {
  const A = ahead(), B = plate(), pole = std('#c9ced0', 0.45, { metalness: 0.4 });
  for (const [s, o] of spots) {
    const g = stand(s, o, 0.14), p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 8), pole); p.position.y = 1.6; p.castShadow = true; g.add(p);
    for (const [w, h, y, m] of [[1.15, 1.15, 2.95, A], [0.8, 0.3, 2.15, B]]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(0, y, 0.06); b.userData.sign = true; g.add(b); }
    root.add(g);
  }
}

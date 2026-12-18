/*
  The shared body used by every character. A character file only chooses clothes, colours and size;
  this file builds the jointed figure and makes it walk.

  build options:
    height    metres (adult about 1.6 to 1.85, child about 1.0 to 1.3)
    build     0.85 slim to 1.2 broad
    skin, hair             colours
    hairStyle 'short', 'long', 'bun', 'afro', 'none'
    top, topAccent         shirt colour and print/stripe colour (a bula shirt has an accent)
    sleeves   'short' or 'long'
    bottom    'trousers', 'shorts', 'sulu' (wrapped skirt to mid-calf), 'skirt', 'dress'
    bottomColor
    hem       optional colour for a zigzag hem band on a sulu (police)
    hat       'none', 'cap', 'peaked' (police), 'sunhat'
    hatColor, shoes
    extra     function (parts) for anything else (a tie, a bag, a badge)

  The returned group has userData.walk(t, speed): call it each frame to swing arms and legs
  (t in seconds; speed 0 stands still).
*/
import * as THREE from '../../shared/three.js';
import { box, ball, cyl, group } from '../../shared/parts.js';
import { mat } from '../../graphics/materials.js';

export function human(name, o = {}) {
  const H = o.height || 1.72, B = o.build || 1, k = H / 1.72;
  const g = group(name);
  const legLen = 0.84 * k, torsoLen = 0.56 * k, headR = 0.115 * k * (H < 1.4 ? 1.12 : 1);
  const hipW = 0.30 * k * B, shoulderW = 0.40 * k * B;

  const hips = new THREE.Group(); hips.position.y = legLen; g.add(hips);
  // torso
  box(hips, shoulderW, torsoLen, 0.22 * k * B, o.top || '#3b6ea5', 0, 0, 0);
  if (o.topAccent) {                                                                        // bula print bands
    for (let i = 0; i < 3; i++) box(hips, shoulderW + 0.005, 0.05 * k, 0.225 * k * B, o.topAccent, 0, 0.1 * k + i * 0.15 * k, 0);
  }
  box(hips, 0.09 * k, 0.08 * k, 0.09 * k, o.skin, 0, torsoLen, 0);                         // neck
  const head = ball(hips, headR, o.skin, 0, torsoLen + 0.08 * k + headR, 0, 0.92, 1.05, 1);
  hair(hips, o, headR, torsoLen + 0.08 * k + headR, k);
  hat(hips, o, headR, torsoLen + 0.08 * k + headR, k);
  // eyes, so the face shows which way it looks
  for (const s of [-1, 1]) ball(hips, 0.014 * k, '#1b1b1b', s * 0.04 * k, torsoLen + 0.09 * k + headR * 1.05, headR * 0.86, 1, 1, 0.5, 6);

  // lower clothes on the hips
  const bc = o.bottomColor || '#2d3e50';
  if (o.bottom === 'sulu' || o.bottom === 'skirt' || o.bottom === 'dress') {
    const len = o.bottom === 'sulu' ? legLen * 0.78 : o.bottom === 'skirt' ? legLen * 0.62 : legLen * 0.7;
    const top = o.bottom === 'dress' ? o.top : bc;
    cyl(hips, hipW * 0.62, hipW * 0.56, len, top, 0, -len, 0, 12);
    if (o.hem) for (let i = 0; i < 12; i++) {                                                // zigzag hem
      const a = i / 12 * Math.PI * 2, m = box(hips, 0.07, 0.07, 0.02, o.hem, Math.sin(a) * hipW * 0.63, -len + 0.02, Math.cos(a) * hipW * 0.63);
      m.rotation.set(0, a, Math.PI / 4);
    }
  }

  // arms and legs hang from pivots so they can swing
  const limb = (x, y, len, thick, colour, lower, lowerColour, end, endColour) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, 0); hips.add(pivot);
    box(pivot, thick, len * lower, thick, colour, 0, -len * lower, 0);
    if (lower < 1) box(pivot, thick * 0.9, len * (1 - lower), thick * 0.9, lowerColour, 0, -len, 0);
    if (end) box(pivot, end[0], end[1], end[2], endColour, 0, -len - end[1], end[2] * 0.25);
    return pivot;
  };
  const armLen = 0.6 * k, armT = 0.085 * k * B;
  const sleeve = o.sleeves === 'long' ? 0.95 : 0.4;
  const armL = limb(-shoulderW / 2 - armT / 2, torsoLen - 0.04 * k, armLen, armT, o.top || '#3b6ea5', sleeve, o.skin, [armT, 0.08 * k, armT], o.skin);
  const armR = limb(shoulderW / 2 + armT / 2, torsoLen - 0.04 * k, armLen, armT, o.top || '#3b6ea5', sleeve, o.skin, [armT, 0.08 * k, armT], o.skin);
  const legT = 0.12 * k * B;
  const covered = o.bottom === 'trousers' ? 0.97 : o.bottom === 'shorts' ? 0.45 : 0;
  const legColour = covered ? bc : o.skin;
  const shoe = [legT * 1.05, 0.07 * k, 0.24 * k];
  const legL = limb(-hipW / 4, 0, legLen - 0.07 * k, legT, legColour, covered || 1, o.skin, shoe, o.shoes || '#2a2a2a');
  const legR = limb(hipW / 4, 0, legLen - 0.07 * k, legT, legColour, covered || 1, o.skin, shoe, o.shoes || '#2a2a2a');

  const parts = { g, hips, head, armL, armR, legL, legR, k, torsoLen, shoulderW };
  if (o.extra) o.extra(parts);

  g.userData.walk = (t, speed = 1) => {
    const a = Math.sin(t * 6 * Math.max(speed, 0.0001)) * 0.5 * Math.min(speed, 1.2);
    legL.rotation.x = a; legR.rotation.x = -a; armL.rotation.x = -a * 0.8; armR.rotation.x = a * 0.8;
    hips.position.y = legLen + Math.abs(Math.cos(t * 6 * speed)) * 0.03 * k * Math.min(speed, 1);
  };
  g.userData.height = H;
  return g;
}

function hair(p, o, r, y, k) {
  const c = o.hair || '#1c1a18';
  switch (o.hairStyle || 'short') {
    case 'none': return;
    case 'short': ball(p, r * 1.03, c, 0, y + r * 0.18, -r * 0.05, 1, 0.7, 1.02); break;
    case 'afro': ball(p, r * 1.35, c, 0, y + r * 0.3, -r * 0.1, 1, 0.9, 1); break;
    case 'bun': ball(p, r * 1.03, c, 0, y + r * 0.15, -r * 0.05, 1, 0.75, 1.02); ball(p, r * 0.45, c, 0, y + r * 0.6, -r * 0.7); break;
    case 'long': ball(p, r * 1.05, c, 0, y + r * 0.12, -r * 0.08, 1, 0.8, 1.04); box(p, r * 1.9, r * 2.4, r * 0.7, c, 0, y - r * 1.9, -r * 0.6); break;
  }
  void k;
}

function hat(p, o, r, y, k) {
  const c = o.hatColor || '#1b2a4a';
  if (o.hat === 'cap') { ball(p, r * 1.06, c, 0, y + r * 0.25, 0, 1, 0.6, 1.05); box(p, r * 1.4, 0.015, r * 0.9, c, 0, y + r * 0.2, r * 0.95); }
  if (o.hat === 'peaked') {
    cyl(p, r * 1.08, r * 1.2, r * 0.55, c, 0, y + r * 0.35, 0, 14);
    cyl(p, r * 1.1, r * 1.1, r * 0.18, o.hatBand || '#f4f4f4', 0, y + r * 0.35, 0, 14);
    box(p, r * 1.3, 0.015, r * 0.7, '#111', 0, y + r * 0.32, r * 1.0);
  }
  if (o.hat === 'sunhat') { cyl(p, r * 2, r * 2, 0.012, c, 0, y + r * 0.45, 0, 16); cyl(p, r * 1.05, r * 0.9, r * 0.5, c, 0, y + r * 0.45, 0, 14); }
  void k;
}

/* skin and hair tones for people in Suva: iTaukei, Indo-Fijian, Rotuman, Chinese, part-European and others */
export const SKIN = ['#5a3a26', '#6b4430', '#7d5038', '#8d5d3f', '#a06a48', '#b57d58', '#c99a74', '#e0b896'];
export const HAIR = ['#151311', '#1f1a16', '#2b211a', '#3a2a1f'];

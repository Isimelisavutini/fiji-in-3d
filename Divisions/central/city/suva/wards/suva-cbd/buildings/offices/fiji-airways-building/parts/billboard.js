/*
  The big LED billboard on the canopy at the Victoria Parade / Central Street corner, with moving
  text: the headline changes every few seconds (sliding in), and a ticker runs along the bottom.
  It redraws its own canvas about 20 times a second while the page is open (browser only; in Node,
  for the tests, the screen stays blank).
*/
import * as THREE from '../../../../../../../../../../city/shared/three.js';
import { textTexture } from '../../../../blocks/victoria-parade-central-street/scene.js';

const HAS_DOM = typeof document !== 'undefined';

export const HEADLINES = ['BETTER DEFINITION', 'BULA! WELCOME TO SUVA', 'FLY FIJI AIRWAYS', 'VICTORIA PARADE'];
export const TICKER = 'Bula Suva  •  Victoria Parade & Central Street  •  Fiji Airways Travel Centre  •  Open 8 am to 5 pm  •  Vinaka vakalevu  •  ';
const COLOURS = ['#e11d48', '#0f4c81', '#0e7490', '#7c2d12'];

/* a screen W x H metres; returns { group, material, draw(t) } */
export function createBillboard(W = 9.6, H = 5.4) {
  const group = new THREE.Group(); group.name = 'Corner LED billboard';
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.5, roughness: 0.4 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x8e9399, metalness: 0.4, roughness: 0.55 });
  // the frame box (the sketch's deep ribbed back, seen from the side) and its edge trim
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, H + 0.7, W + 0.7), backMat);
  box.position.x = -0.45; box.castShadow = true; group.add(box);
  for (const [y, h] of [[H / 2 + 0.3, 0.2], [-H / 2 - 0.3, 0.2]]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, h, W + 0.8), frameMat); t.position.set(0.02, y, 0); group.add(t);
  }
  for (const z of [W / 2 + 0.3, -W / 2 - 0.3]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, H + 0.8, 0.2), frameMat); t.position.set(0.02, 0, z); group.add(t);
  }
  // ribs on the back
  for (let i = -3; i <= 3; i++) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.12, H + 0.5, 0.12), frameMat); r.position.set(-0.95, 0, i * W / 7); group.add(r);
  }

  const c = HAS_DOM ? document.createElement('canvas') : null;
  if (c) { c.width = 768; c.height = 432; }
  const tex = c ? textTexture(c) : null;
  const material = new THREE.MeshBasicMaterial({ color: tex ? 0xffffff : 0xe11d48, map: tex, toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), material);
  screen.rotation.y = Math.PI / 2; screen.position.x = 0.03; screen.name = 'Billboard screen';
  group.add(screen);

  const ctx = c && c.getContext('2d');
  const tickerWidth = () => { ctx.font = '700 46px Inter, sans-serif'; return ctx.measureText(TICKER).width; };
  let tw = 0;
  function draw(t) {
    if (!ctx) return;
    const w = c.width, h = c.height, slot = 4.5, i = Math.floor(t / slot) % HEADLINES.length, k = (t % slot) / slot;
    // background in this headline's colour, with a soft sweep of light
    ctx.fillStyle = COLOURS[i]; ctx.fillRect(0, 0, w, h);
    const sweep = ((t * 0.35) % 1.6 - 0.3) * w;
    const g = ctx.createLinearGradient(sweep - 160, 0, sweep + 160, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,0.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // headline: slides in from the right, holds, slides out to the left
    const ease = x => x * x * (3 - 2 * x);
    const x = k < 0.15 ? w * (1.5 - ease(k / 0.15)) : k > 0.88 ? w * (0.5 - ease((k - 0.88) / 0.12)) : w * 0.5;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffffff';
    const words = HEADLINES[i].split(' '), lines = words.length > 2 ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')] : [words.join(' ')];
    let fs = 120; ctx.font = `900 ${fs}px Inter, sans-serif`;
    while (fs > 40 && Math.max(...lines.map(l => ctx.measureText(l).width)) > w * 0.9) { fs -= 6; ctx.font = `900 ${fs}px Inter, sans-serif`; }
    lines.forEach((l, j) => ctx.fillText(l, x, (h - 80) / 2 + (j - (lines.length - 1) / 2) * fs * 1.05));
    // ticker band
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(0, h - 74, w, 74);
    ctx.font = '700 46px Inter, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#facc15';
    if (!tw) tw = tickerWidth();
    const off = -((t * 110) % tw);
    for (let p = off; p < w; p += tw) ctx.fillText(TICKER, p, h - 36);
    tex.needsUpdate = true;
  }
  if (ctx) {
    draw(0);
    let last = 0;
    const loop = now => {
      if (now - last > 50) { draw(now / 1000); last = now; }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  return { group, material, draw };
}

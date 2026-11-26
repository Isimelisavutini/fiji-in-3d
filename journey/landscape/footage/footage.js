/*
  Footage hook: when real fly-through footage arrives, export it as numbered frames and list
  their URLs in FRAMES, in flight order. The frame matching the visitor's position is drawn
  behind the cards, replacing the scenery.
*/
import { $ } from '../../shared/dom.js';
import { END } from '../../route/route.js';

const FRAMES = [];
const imgs = [];
function frameAt(u) { if (!FRAMES.length) return; const cv = $('flight'); cv.style.display = 'block'; const n = Math.round(u / END * (FRAMES.length - 1)); for (let k = n; k < Math.min(FRAMES.length, n + 8); k++) if (!imgs[k]) { imgs[k] = new Image(); imgs[k].src = FRAMES[k]; } const im = imgs[n]; if (im && im.complete) { cv.width = cv.clientWidth; cv.height = cv.clientHeight; const c = cv.getContext('2d'); const r = Math.max(cv.width / im.width, cv.height / im.height); c.drawImage(im, (cv.width - im.width * r) / 2, (cv.height - im.height * r) / 2, im.width * r, im.height * r); } }

window.addEventListener('agf:move', e => frameAt(e.detail.t));

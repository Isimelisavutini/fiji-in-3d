/*
  The trip panel's way in to the route finder (agreed on issue #40 for PR #49):
    findRoutes({ from: {x, z}, to: {x, z}, mode: 'drive' | 'walk', via?: [{x, z}] })
      -> { routes: [{ distance_m, duration_s, points: [{x, z}], via: ['Queens Road'], stretches }], reason? }
  The work happens in a Web Worker (router-worker.js) on this device; the trip is never sent anywhere.
  The road network comes from city/map/data/global/routing/ (issue #39). Until it is there, findRoutes says so.
*/
const BASE = new URL('../map/data/global/routing/', import.meta.url).href;
let worker = null, seq = 0;
const waiting = new Map();

function start() {
  worker = new Worker(new URL('./router-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => { const w = waiting.get(data.id); if (w) { waiting.delete(data.id); w(data); } };
  worker.onerror = e => { for (const w of waiting.values()) w({ error: e.message || 'worker failed' }); waiting.clear(); worker = null; };
}

export async function findRoutes({ from, to, mode = 'drive', via = [] }) {
  if (!worker) start();
  const id = ++seq;
  const answer = await new Promise(res => { waiting.set(id, res); worker.postMessage({ id, type: 'route', base: BASE, ask: { from, to, mode, via } }); });
  if (answer.error) {
    if (/manifest\.json|404/.test(answer.error)) return { routes: [], reason: 'The Viti Levu road network for directions is still being built (issue #39), so no route can be worked out yet.' };
    throw new Error(answer.error);
  }
  return answer.result;
}

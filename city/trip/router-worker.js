/*
  Runs the route finder (router.js) off the main thread, so the 3D view never stutters (issue #40).
  Messages in:  { id, type: 'route', base, ask: { from, to, mode, via } }    base = the routing folder's URL
  Messages out: { id, result } or { id, error }
  The road network loads once, on the first ask, and stays in this worker.
*/
import { loadGraph } from './routing-graph.js';
import { route } from './router.js';

let graphP = null;
self.onmessage = async ({ data: { id, type, base, ask } }) => {
  if (type !== 'route') return;
  try {
    graphP ||= loadGraph(base).catch(e => { graphP = null; throw e; });
    const g = await graphP;
    const t0 = performance.now();
    const result = route(g, ask);
    result.ms = Math.round(performance.now() - t0);
    for (const r of result.routes) delete r.edges;        // the panel doesn't need them; keeps the message small
    self.postMessage({ id, result });
  } catch (e) {
    self.postMessage({ id, error: String(e && e.message || e) });
  }
};

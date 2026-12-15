/*
  Fiji Ridge 001: a canvas to paint the textures on. In the browser it is a real canvas; in Node (the
  tests build every vehicle) it is a stand-in whose drawing calls do nothing, so the model still builds.
*/
export function makeCanvas() {
  if (typeof document !== 'undefined') return document.createElement('canvas');
  const quiet = new Proxy(function () {}, { get: (_, key) => key === Symbol.toPrimitive ? () => 0 : quiet, apply: () => quiet });
  return { width: 1, height: 1, getContext: () => quiet };
}

/* Seeded random numbers, so the same city comes out every time. rng(seed) returns () => 0..1.
   The seed is scrambled first, so neighbouring seeds (building 1, building 2, ...) give unrelated numbers. */
export function rng(seed = 1) {
  let s = Math.imul((seed >>> 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0;
  s ^= s >>> 13; s = Math.imul(s, 0xc2b2ae35) >>> 0; s ^= s >>> 16;
  s = s || 1;
  const next = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  next(); next();
  return next;
}
export const pick = (r, list) => list[Math.floor(r() * list.length) % list.length];

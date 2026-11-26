/*
  A simple spatial grid: splits the map into square tiles so the city can build detail only near the
  camera and find nearby roads quickly.
*/
export const TILE = 200;   // metres

export const tileKey = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
export const tileOf = (x, z) => [Math.floor(x / TILE), Math.floor(z / TILE)];

export class Grid {
  constructor() { this.cells = new Map(); }
  add(x, z, item) { const k = tileKey(x, z); let c = this.cells.get(k); if (!c) this.cells.set(k, c = []); c.push(item); }
  at(tx, tz) { return this.cells.get(tx + ',' + tz) || []; }
  near(x, z, r) {
    const out = [], [ax, az] = tileOf(x - r, z - r), [bx, bz] = tileOf(x + r, z + r);
    for (let i = ax; i <= bx; i++) for (let k = az; k <= bz; k++) { const c = this.cells.get(i + ',' + k); if (c) out.push(...c); }
    return out;
  }
}

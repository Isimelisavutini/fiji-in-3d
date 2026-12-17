/*
  Playing together: every signed-in player joins one Supabase Realtime channel ("world").
    presence   who is in the game right now (name, car), so we can show "N playing now"
    broadcast  where each player's car is, about 10 times a second, only while they are driving
               in the game (racing). The real location from live location is never sent.
  Other players' cars are drawn with their own chosen model and a name tag, and glide between updates.

  The total number of players comes from player_stats() (supabase/migrations/20261218_player_stats.sql):
  counts only, no names. If that function isn't in the database yet, only "playing now" shows.
*/
import * as THREE from '../shared/three.js';
import { findCar } from '../account/looks.js';

const SEND_EVERY = 0.1;      // seconds between position updates
const GONE_AFTER = 6000;     // ms without an update: the car fades out (they stopped driving)

/* pure helpers, checked in tests/race.js */
export function countOnline(presenceState) {
  return Object.keys(presenceState || {}).length;
}
export function shortPose(p, kmh) {
  const r = v => Math.round(v * 100) / 100;
  return { x: r(p.x), y: r(p.y), z: r(p.z), q: p.quaternion.map(v => Math.round(v * 1000) / 1000), k: Math.round(kmh) };
}

function nameTag(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(15,23,42,.8)'; g.beginPath(); g.roundRect(4, 8, 248, 48, 20); g.fill();
  g.fillStyle = '#fff'; g.font = 'bold 28px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text.slice(0, 16), 128, 33);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  s.scale.set(4, 1, 1); s.position.y = 3; s.renderOrder = 5;
  return s;
}

export function joinWorld(sb, me, city) {
  const others = new Map();     // id -> { root, body, carId, from, to, seen }
  const chip = document.createElement('div');
  chip.id = 'race-online'; chip.setAttribute('role', 'status');
  document.body.appendChild(chip);
  let online = 1, total = null;
  const showCount = () => {
    chip.textContent = `● ${online} playing now` + (total ? ` · ${total.players} players` : '');
    chip.title = total ? `${total.players} have signed up, ${total.active_today} played in the last 24 hours` : '';
  };
  showCount();
  sb.rpc('player_stats').then(({ data, error }) => { if (!error && data) { total = Array.isArray(data) ? data[0] : data; showCount(); } });

  const channel = sb.channel('world', { config: { presence: { key: me.id }, broadcast: { self: false } } });

  async function carFor(id, info) {
    let o = others.get(id);
    if (!o) {
      o = { root: new THREE.Group(), body: null, carId: null, from: null, to: null, seen: 0, t: 1 };
      o.root.name = 'Player ' + (info.name || '');
      o.root.add(nameTag(info.name || 'Player'));
      o.root.visible = false;
      city.scene.add(o.root);
      others.set(id, o);
    }
    if (info.car && info.car !== o.carId) {
      o.carId = info.car;
      const c = findCar(info.car);
      try {
        const body = (await import('../' + c.model)).build({ seed: c.seed || 1 });
        if (o.body) o.root.remove(o.body);
        o.body = body; o.root.add(body);
      } catch (e) { console.warn('car model not loaded', e); }
    }
    return o;
  }

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      online = Math.max(1, countOnline(state));
      showCount();
      for (const [id, o] of others) if (!state[id]) { city.scene.remove(o.root); others.delete(id); }
      for (const [id, metas] of Object.entries(state)) if (id !== me.id && metas[0]) carFor(id, metas[0]);
    })
    .on('broadcast', { event: 'pose' }, async ({ payload }) => {
      if (!payload || payload.id === me.id) return;
      const o = await carFor(payload.id, payload);
      o.from = o.to ? { ...o.to } : payload; o.to = payload; o.t = 0; o.seen = performance.now();
      o.root.visible = true;
    })
    .subscribe(status => {
      if (status === 'SUBSCRIBED') channel.track({ name: me.name, car: me.car, at: new Date().toISOString() });
    });

  // every frame: glide the other cars; every 0.1 s: send ours if we're driving
  let since = 0, last = performance.now(), stopped = false;
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  function frame() {
    if (stopped) return;
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    for (const o of others.values()) {
      if (!o.to) continue;
      if (now - o.seen > GONE_AFTER) { o.root.visible = false; continue; }
      o.t = Math.min(1, o.t + dt / SEND_EVERY);
      const a = o.from, b = o.to, k = o.t;
      o.root.position.set(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k);
      if (o.body && a.q && b.q) { qa.fromArray(a.q); qb.fromArray(b.q); o.body.quaternion.slerpQuaternions(qa, qb, k); }
    }
    since += dt;
    const d = city.drive;
    if (d && d.active && d.pose && since >= SEND_EVERY) {
      since = 0;
      channel.send({ type: 'broadcast', event: 'pose', payload: { id: me.id, name: me.name, car: me.car, ...shortPose(d.pose, d.kmh) } });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  return {
    /* the player changed name or car */
    update(next) { Object.assign(me, next); channel.track({ name: me.name, car: me.car, at: new Date().toISOString() }); },
    leave() {
      stopped = true;
      sb.removeChannel(channel);
      for (const o of others.values()) city.scene.remove(o.root);
      others.clear(); chip.remove();
    },
  };
}

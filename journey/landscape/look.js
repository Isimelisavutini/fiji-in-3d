/*
  Look around: turn the view away from the road to see the buildings and the land.

    drag (mouse, pen or finger)   left/right turns, up/down looks up and down (finger drags only turn,
                                  so an up/down swipe still scrolls the journey); a drag may start on a card
    two-finger sideways swipe     on a trackpad (or Shift + mouse wheel) turns; up/down still scrolls
    Turn left / Turn right        buttons, 30 degrees a press, for keyboards and screen readers
    Face the road                 button, shown while turned; also a double-click
    Tilt to look (phones)         follows the phone as it turns, after the person allows motion access
    moving on along the journey   eases the view back to the road

  The cards, pins and journey line are drawn flat over the scene for the road-facing view, so they
  fade out while the view is turned (body.looking) and come back when it faces the road again.
  The reading panel stays. Pure input handling: landscape.js asks view() for the turn each frame.
*/
const TURN = Math.PI / 6, PITCH_MIN = -0.45, PITCH_MAX = 0.6, SHOWN = 0.05;

export function makeLook(stage, wake) {
  let yaw = 0, pitch = 0, toYaw = 0, toPitch = 0, easing = false;
  let drag = null, moved = false, tilt = null, last = 0;

  const ui = document.createElement('div');
  ui.className = 'look';
  ui.innerHTML =
    '<button type="button" class="lb" data-a="left" aria-label="Turn left">&#8630;</button>' +
    '<button type="button" class="lb" data-a="right" aria-label="Turn right">&#8631;</button>' +
    '<button type="button" class="lk lf" data-a="face" hidden>Face the road</button>' +
    '<button type="button" class="lk lt" data-a="tilt" hidden>Tilt to look</button>' +
    '<span class="lh" aria-hidden="true">Drag to look around</span>';
  stage.appendChild(ui);
  const face = ui.querySelector('[data-a=face]'), tiltBtn = ui.querySelector('[data-a=tilt]'), hint = ui.querySelector('.lh');
  const coarse = matchMedia('(pointer: coarse)').matches;
  hint.textContent = coarse ? 'Swipe sideways to look around' : 'Drag, or swipe sideways with two fingers, to look around';
  if (coarse && 'DeviceOrientationEvent' in window) tiltBtn.hidden = false;

  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  function changed() {
    const turned = Math.abs(wrap(yaw)) > SHOWN || Math.abs(pitch) > SHOWN;
    document.body.classList.toggle('looking', turned);
    face.hidden = !turned;
    if (turned) hint.classList.add('used');
    wake();
  }
  function set(y, p) { yaw = y; pitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, p)); toYaw = yaw; toPitch = pitch; easing = false; changed(); }
  function easeTo(y, p) { if (!easing) last = 0; toYaw = yaw + wrap(y - yaw); toPitch = Math.min(PITCH_MAX, Math.max(PITCH_MIN, p)); easing = true; wake(); }
  function stopTilt() { if (tilt) { removeEventListener('deviceorientation', tilt.fn); tilt = null; tiltBtn.textContent = 'Tilt to look'; tiltBtn.setAttribute('aria-pressed', 'false'); } }
  function faceRoad(instant) { stopTilt(); if (instant) set(0, 0); else easeTo(0, 0); }

  ui.addEventListener('click', async e => {
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'left') easeTo(toYaw + TURN, toPitch);
    if (a === 'right') easeTo(toYaw - TURN, toPitch);
    if (a === 'face') faceRoad(matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (a === 'tilt') {
      if (tilt) { stopTilt(); return; }
      try { if (typeof DeviceOrientationEvent.requestPermission === 'function' && await DeviceOrientationEvent.requestPermission() !== 'granted') return; } catch { return; }
      const base = { yaw, pitch, a: null, b: null };
      const fn = ev => {
        if (ev.alpha == null) return;
        if (base.a == null) { base.a = ev.alpha; base.b = ev.beta; return; }
        set(base.yaw + (ev.alpha - base.a) * Math.PI / 180, base.pitch + (ev.beta - base.b) * Math.PI / 180);
      };
      tilt = { fn }; addEventListener('deviceorientation', fn);
      tiltBtn.textContent = 'Stop tilt'; tiltBtn.setAttribute('aria-pressed', 'true');
    }
  });

  /* dragging on the scene, including on a card (a drag that ends on a card does not open it);
     the controls, the reading panel, the minimap and the photo viewer keep their own clicks */
  const skip = t => t.closest('.panel, .mini, .focus, .look') || (t.closest('button, a, input') && !t.closest('.frames'));
  stage.addEventListener('dragstart', e => e.preventDefault());   // a card's picture must not start the browser's own drag
  /* trackpad: a two-finger sideways swipe turns; an up/down swipe still scrolls the journey */
  stage.addEventListener('wheel', e => {
    if (skip(e.target)) return;
    const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
    if (Math.abs(dx) < 1 || (!e.shiftKey && Math.abs(dx) < Math.abs(e.deltaY))) return;
    e.preventDefault(); stopTilt();
    const px = e.deltaMode === 1 ? dx * 16 : dx;
    set(yaw + px * 1.6 / stage.clientWidth * Math.PI / 2, pitch);
  }, { passive: false });
  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 || skip(e.target)) return;
    if (e.pointerType === 'mouse') e.preventDefault();   // no text selection while dragging
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, touch: e.pointerType === 'touch' }; moved = false;
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!moved) {
      if (Math.hypot(dx, dy) < 6) return;
      if (drag.touch && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }   // a vertical swipe scrolls the journey
      moved = true; stopTilt(); stage.setPointerCapture?.(e.pointerId); stage.classList.add('grabbing');
    }
    const k = 1.6 / stage.clientWidth * Math.PI / 2;
    set(drag.yaw + dx * k, drag.touch ? drag.pitch : drag.pitch + dy * k);
  });
  const end = e => { if (drag && e.pointerId === drag.id) { drag = null; stage.classList.remove('grabbing'); } };
  stage.addEventListener('pointerup', end);
  stage.addEventListener('pointercancel', end);
  // a drag that ends on a card must not also open it
  stage.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  stage.addEventListener('dblclick', e => { if (!skip(e.target)) faceRoad(false); });

  return {
    /* called every frame: returns the turn to apply, easing towards its target */
    view(still) {
      const now = performance.now(), dt = Math.min(0.5, (now - (last || now)) / 1000); last = now;
      if (easing) {
        // eases by time, not by frame, so it takes about half a second however fast the device draws
        const k = still ? 1 : 1 - Math.exp(-dt * 9);
        yaw += (toYaw - yaw) * k; pitch += (toPitch - pitch) * k;
        if (Math.abs(toYaw - yaw) < 0.004 && Math.abs(toPitch - pitch) < 0.004) { yaw = toYaw; pitch = toPitch; easing = false; }
        changed();
      }
      return { yaw, pitch, moving: easing };
    },
    /* the journey moved on: face the road again, unless the person is dragging or using tilt */
    travelled(still) { if (drag || tilt || (!yaw && !pitch)) return; if (easing && Math.abs(wrap(toYaw)) < 1e-6 && !toPitch) return; faceRoad(still); },
    reset(y = 0, p = 0) { set(y, p); },
    state() { return { yaw, pitch, toYaw, toPitch, easing, dragging: !!drag, tilt: !!tilt }; }
  };
}

/*
  Screen 6: three welcome tips for a brand-new player, at the bottom of the screen over the city.
  Shown once, right after Create your player (and live location). Resolves when they finish or skip.
*/
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function tipsFor(live) {
  return [
    live ? ['The blue ring is you', 'Your person or car sits on your real spot and follows you as you move.']
         : ['The blue ring is you', 'Your person or car stands where you are looking. Drag to turn and use WASD or right-drag to move.'],
    ['Walk or drive', 'Switch between your person and your car from your name at the top right. Driving: W to go, A and D to steer, Space to drift, Shift to boost, C for the camera. Other players’ cars show with their names.'],
    ['Go anywhere on Viti Levu', 'Pick a town, street or business from Go to… and the city flies you there.'],
  ];
}

export function showTips(firstName, live) {
  return new Promise(resolve => {
    const tips = tipsFor(live);
    let i = 0;
    const card = document.createElement('div');
    card.id = 'acct-tips';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false'); card.setAttribute('aria-labelledby', 'acct-tips-title');
    const done = () => { card.remove(); resolve(); };
    function draw() {
      const [head, body] = tips[i], last = i === tips.length - 1;
      card.innerHTML = `
        <div class="acct-kicker">Bula, ${esc(firstName)}! · Tip ${i + 1} of ${tips.length}</div>
        <h2 id="acct-tips-title">${esc(head)}</h2>
        <p>${esc(body)}</p>
        <div class="acct-tips-row">
          <button type="button" class="acct-link" data-act="skip">Skip tips</button>
          <button type="button" class="acct-primary" data-act="${last ? 'done' : 'next'}">${last ? 'Let’s go' : 'Next tip'}</button>
        </div>`;
      card.querySelector('.acct-primary').focus({ preventScroll: true });
    }
    card.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'next') { i++; draw(); } else done();
    });
    draw();
    document.body.appendChild(card);
  });
}

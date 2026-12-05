/*
  Phone layout helpers for the top-left panel and the credit line (styles in styles/global.css).
  On a narrow screen the panel can fold down to its title bar so the world is not hidden,
  and the credit line keeps the map and height credits showing while the other links sit behind "⋯".
*/
const NARROW = matchMedia('(max-width: 600px)');
const KEY = 'vc-hud-folded';
const hud = document.getElementById('hud');
const toggle = document.getElementById('hud-toggle');

function read() { try { return localStorage.getItem(KEY); } catch { return null; } }
function save(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* storage may be off */ } }

function setFolded(folded) {
  hud.classList.toggle('folded', folded);
  toggle.setAttribute('aria-expanded', String(!folded));
  toggle.setAttribute('aria-label', folded ? 'Show controls' : 'Hide controls');
}

// Folding only applies on a phone; on a wide screen the panel always stays open.
function apply() { setFolded(NARROW.matches && read() === '1'); }
toggle.addEventListener('click', () => { const f = !hud.classList.contains('folded'); setFolded(f); save(f); });
NARROW.addEventListener('change', apply);
apply();

// Picking a place on a phone folds the panel so the view opens up.
document.getElementById('goto').addEventListener('change', e => { if (NARROW.matches && e.target.value) setFolded(true); });

const credit = document.getElementById('credit');
const creditToggle = document.getElementById('credit-toggle');
creditToggle.addEventListener('click', () => {
  const open = !credit.classList.contains('open');
  credit.classList.toggle('open', open);
  creditToggle.setAttribute('aria-expanded', String(open));
});

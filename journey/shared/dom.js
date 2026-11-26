/* Small helpers used by every part of the page. */
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* height of the sticky top bar; also published as the CSS variable --barH */
export function barH() { const h = $('bar').offsetHeight; document.documentElement.style.setProperty('--barH', h + 'px'); return h; }

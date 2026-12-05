/* The start towns (Suva, then every town in map/data/areas.json), and moving the camera to one through the game's own Go to… list. */
export async function loadTowns() {
  const towns = [{ id: 'suva', name: 'Suva' }];
  try {
    const m = await (await fetch(new URL('../map/data/areas.json', import.meta.url))).json();
    for (const a of m) if (a.kind === 'town') towns.push({ id: a.id, name: a.name });
  } catch (e) { console.warn('town list not loaded, Suva only', e); }
  return towns;
}

/* Suva is where the game starts, so only other towns move the camera. Waits for main.js to fill Go to… */
export function goToTown(id, tries = 60) {
  if (!id || id === 'suva') return;
  const select = document.getElementById('goto');
  const opt = select && [...select.options].find(o => o.value.startsWith('town:' + id + ':'));
  if (!opt) { if (tries > 0) setTimeout(() => goToTown(id, tries - 1), 1000); return; }
  select.value = opt.value;
  select.dispatchEvent(new Event('change'));
}

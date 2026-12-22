/*
  Traffic light: a grey pole with a black three-lamp head (red, amber, green) on a white-edged
  backboard, the kind at Suva's signalised junctions. The head faces +z, towards the traffic it
  controls. `lit` picks which lamp is on, `pole` the pole's colour (yellow ones stand on Stinson Parade).
*/
import { box, cyl, ball, group } from '../shared/parts.js';
import { mat } from '../graphics/materials.js';

export const meta = { id: 'traffic-light', name: 'Traffic light' };

const LAMP = { red: '#ff2a1a', amber: '#ffb000', green: '#2bd34f' }, OFF = { red: '#4a1612', amber: '#4a3a10', green: '#12401c' };

export function build({ lit = 'red', pole } = {}) {
  const g = group(meta.name);
  cyl(g, 0.09, 0.08, 3.4, pole ? mat(pole, 'satin') : mat('#9aa3a8', 'metal'), 0, 0, 0, 10);
  box(g, 0.5, 1.25, 0.04, '#f2f2ee', 0, 2.25, -0.05);                        // white-edged backboard
  box(g, 0.34, 1.05, 0.3, '#16181a', 0, 2.35, 0.1);                         // lamp housing
  ['red', 'amber', 'green'].forEach((c, i) => {
    const y = 3.08 - i * 0.33;
    ball(g, 0.11, lit === c ? mat(LAMP[c], 'emissive') : mat(OFF[c]), 0, y, 0.25, 1, 1, 0.5, 12);
    box(g, 0.28, 0.04, 0.16, '#16181a', 0, y + 0.13, 0.32);                  // visor
  });
  box(g, 0.3, 0.12, 0.3, '#c9c4b8', 0, 0, 0);                               // footing
  return g;
}

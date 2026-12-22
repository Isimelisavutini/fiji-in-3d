/*
  The street frontages round the Fletcher Road roundabout, from the user's street photos (Nov 2022 views):
  the high school's wall, gate and field, the primary school's gatehouse and field, the yellow-roofed house,
  the kindergarten, the brick wall, boards, bus shelter, power lines and trees. Sizes are estimates.
*/
import * as THREE from '../../../../../../../../city/shared/three.js';
import { bx } from '../../../../../../../../city/shared/facade.js';
import { mat } from '../../../../../../../../city/graphics/materials.js';
import { sheet, put, tree } from '../../grounds.js';
import { strip, board, fence, powerLine, arches, facing } from './street-kit.js';

const GRASS = '#7fa24d', CORAL = '#d9604f', NAVY = '#3a4658', TIMBER = '#7a4a2e';

/* the primary school's gatehouse: coral wall and barred gate under a leaning timber face, the roof falling to the back */
function gatehouse(root, x, z, dx, dz) {
  const g = new THREE.Group(), W = 8, D = 8.5, coral = mat(CORAL), grey = mat('#8c9296'), iron = mat('#33383b');
  bx(g, -W / 2, -1.7, 0, 3.1, -0.2, 0, coral); bx(g, 1.7, W / 2, 0, 3.1, -0.2, 0, coral); bx(g, -1.7, 1.7, 2.6, 3.1, -0.2, 0, coral);
  for (const s of [-1, 1]) bx(g, s * W / 2 - 0.1, s * W / 2 + 0.1, 0, 3.1, -D, 0, grey);
  for (let k = -1.6; k <= 1.61; k += 0.2) bx(g, k - 0.02, k + 0.02, 0.05, 2.6, -0.12, -0.08, iron); for (const y of [0.1, 1.3, 2.5]) bx(g, -1.7, 1.7, y, y + 0.06, -0.13, -0.07, iron);
  const side = new THREE.Shape([[0, 3.1], [1.5, 6.1], [-D, 3.9], [-D, 3.1]].map(p => new THREE.Vector2(...p))), body = new THREE.Mesh(new THREE.ExtrudeGeometry(side, { depth: W - 0.4, bevelEnabled: false }), mat(TIMBER));
  body.rotation.y = -Math.PI / 2; body.position.x = W / 2 - 0.2; body.castShadow = true; g.add(body);
  for (let k = 1; k < 12; k++) { const t = k / 12, slat = new THREE.Mesh(new THREE.BoxGeometry(W - 0.4, 0.035, 0.05), mat('#54311e')); slat.position.set(0, 3.1 + 3 * t, 1.5 * t + 0.01); g.add(slat); }
  const L = Math.hypot(D + 2.4, 2.4), top = new THREE.Mesh(new THREE.BoxGeometry(W + 0.8, 0.14, L), mat('#4c5152')); top.position.set(0, 5.08, (1.9 - D) / 2 + 0.1); top.rotation.x = -Math.atan2(2.2, D + 1.5); top.castShadow = true; g.add(top);
  bx(g, -W / 2 - 0.5, W / 2 + 0.5, -0.2, 0.08, 0, 3, mat('#aaa498')); bx(g, W / 2, W / 2 + 1.6, 0, 2.3, -0.2, 0, mat('#ebe8de')); bx(g, W / 2 + 1.6, W / 2 + 2.8, 0, 2.8, -0.3, 0, grey);
  return put(root, g, x, z, facing(dx, dz));
}
/* a long low bus shelter, open to the street */
function shelter(root, x, z, dx, dz) {
  const g = new THREE.Group(), wood = mat('#8a8052');
  bx(g, -4, 4, 2.3, 2.45, -1.2, 1.3, mat('#2f5f9e')); bx(g, -3.8, 3.8, 0, 2.3, -1.1, -1, wood); bx(g, -3.5, 3.5, 0.42, 0.5, -0.95, -0.5, wood);
  for (const k of [-3.7, -1.25, 1.25, 3.7]) bx(g, k - 0.06, k + 0.06, 0, 2.3, 0.95, 1.07, wood);
  return put(root, g, x, z, facing(dx, dz));
}

export function buildFrontages(root, clear, built) {
  const planted = (list, seed) => list.filter(([id, x, z, s], i) => clear(x, z) && tree(root, id, x, z, s, seed + i)).length;
  // the high school: field behind a white wall and hedge, hoardings, then the dark wall and white gate before the painted block
  sheet(root, [[2486, -1738], [2587, -1738], [2592, -1725], [2594, -1712], [2594, -1671], [2486, -1671]], 0.03, GRASS);
  const edge = [[2594.6, -1671], [2594.6, -1712], [2592.6, -1725], [2587.6, -1738]];
  strip(root, edge, { step: 3, h: 0.75, thick: 0.25, colors: ['#e4e2d9', '#cfccc1'] }); strip(root, edge.map(([x, z]) => [x - 1, z]), { step: 1.6, h: 1.25, thick: 1.1, colors: ['#3f5f2c', '#486b31', '#38572a'] }); fence(root, edge.map(([x, z]) => [x - 2.2, z]), { h: 3.4, step: 4, wires: 6 });
  board(root, 2589.6, -1719, 0.94, -0.34, { w: 4, h: 2, up: 2.2, bg: '#d9b437' }); board(root, 2590, -1706, 1, -0.1, { w: 7, h: 2.8, up: 1.9, bg: '#e6e8e8' });
  strip(root, [[2594.6, -1670.6], [2594.6, -1660.5]], { step: 5, h: 2.6, thick: 0.25, colors: [NAVY] }); strip(root, [[2594.6, -1660.4], [2594.6, -1655.6]], { step: 4.8, h: 2.2, thick: 0.14, colors: ['#e9ebea'] }); strip(root, [[2594.6, -1655.5], [2594.6, -1645]], { step: 5, h: 1.7, thick: 0.25, colors: [NAVY] });
  board(root, 2592.4, -1667, 1, -0.25, { w: 4.4, h: 1.7, up: 3, lines: ['MAHATMA GANDHI', 'MEMORIAL HIGH SCHOOL'], bg: '#c98d78', ink: '#4a2320' });
  shelter(root, 2596, -1649.5, 1, 0);
  // the primary school: gatehouse, covered walk, and its field behind a wire fence with boards at the corner
  gatehouse(root, 2616.6, -1660.2, -0.78, -0.62);
  sheet(root, [[2619, -1686], [2622.5, -1691], [2630, -1695], [2641, -1692.8], [2668, -1684], [2686, -1677], [2700, -1669], [2736, -1636], [2722, -1622], [2690, -1621], [2627, -1662], [2617, -1672]], 0.03, GRASS);
  fence(root, [[2615.2, -1668], [2617.6, -1684], [2622, -1691], [2630, -1695.4], [2641, -1693.2], [2654, -1689.2], [2666, -1685], [2686, -1678.6]], { h: 1.4, step: 3 });
  const roof = new THREE.Group(); bx(roof, -1.3, 1.3, 2.7, 2.82, 0, 72, mat('#a88f7c')); for (let k = 1; k < 72; k += 4.4) for (const s of [-1, 1]) bx(roof, s - 0.05, s + 0.05, 0, 2.7, k, k + 0.1, mat('#e8e2d6')); put(root, roof, 2624.5, -1654.2, facing(63, 50));
  board(root, 2627, -1691.5, -0.55, -0.83, { w: 3, h: 1.7, up: 1.5, lines: ['MAHATMA GANDHI', 'MEMORIAL', 'PRIMARY SCHOOL'] }); board(root, 2620, -1683, -0.95, -0.3, { w: 3, h: 1.3, up: 1.6, bg: '#cf5a3f' }); board(root, 2652, -1687, -0.35, -0.94, { w: 3, h: 1.6, up: 1.4, bg: '#2c5a92' });
  // the corner of Mukta Ben Road: grass verge, driveway with yellow posts, the arched house and the kindergarten
  sheet(root, [[2628, -1741.5], [2640, -1731.5], [2654, -1722], [2660.5, -1724.5], [2676, -1743], [2664, -1747], [2651, -1757], [2640, -1757]], 0.03, GRASS); sheet(root, [[2633.4, -1737.4], [2637, -1734.6], [2652, -1752.6], [2647.2, -1755.4]], 0.05, '#aca698');
  for (const [x, z] of [[2632.4, -1738], [2638, -1733.8]]) { const g = new THREE.Group(); bx(g, -0.22, 0.22, 0, 2, -0.22, 0.22, mat('#e8a92c')); put(root, g, x, z, 0.7); }
  fence(root, [[2638.4, -1733.4], [2654.5, -1723.6], [2660.6, -1726], [2674.5, -1742.6]], { h: 1.3, step: 2.6 }); fence(root, [[2632, -1738.2], [2627.5, -1741.8]], { h: 1.3, step: 2.6 });
  strip(root, [[2640.5, -1733.4], [2653.5, -1725.4]], { step: 1.3, h: 0.7, thick: 0.7, colors: ['#4f7a36', '#b4574f', '#5c8a3e', '#47702f'] });
  board(root, 2647.5, -1727.4, -0.52, 0.86, { w: 3, h: 1.2, up: 0.7, lines: ['SILOAM', 'KINDERGARTEN'], ink: '#a13a34' }); board(root, 2630, -1741.6, -0.6, 0.8, { w: 2.8, h: 1.3, up: 2.6, lines: ['ACCOUNTING', '& TAX'], ink: '#33507a' });
  const house = built?.get('yellow-roof-house'), kindy = built?.get('siloam-kindergarten');
  if (house) { arches(root, [2651.4, -1764], [2660.9, -1757.1], house.y + 3.2, 2.8, 4, { roof: '#e2ab35' }); arches(root, [2651.4, -1764], [2660.9, -1757.1], house.y + 0.05, 3, 4, { rail: false }); }
  if (kindy) arches(root, [2664.1, -1747.2], [2670.2, -1742.3], kindy.y + 0.05, 2.9, 3, { rail: false, roof: '#6d5a4c', depth: 2.2 });
  // north side: the brick wall, a white service box and the power line
  strip(root, [[2606.5, -1762.5], [2618.5, -1749]], { step: 3, h: 1.8, thick: 0.25, colors: ['#a9654d', '#b06c53'] }); const box = new THREE.Group(); bx(box, -1, 1, 0, 2.3, -0.7, 0.7, mat('#e4e6e4')); put(root, box, 2622.4, -1746.4, 0.6);
  const poles = powerLine(root, [[2590.5, -1780], [2607.5, -1758.8], [2624.5, -1743.6], [2643, -1729.2], [2673, -1710.6], [2697, -1702.6]]);
  const trees = planted([['coconut-palm', 2592.2, -1688, 1.05], ['breadfruit', 2589, -1676, 1.35], ['coconut-palm', 2587.4, -1680, 0.95], ['mango', 2589, -1742, 1.2], ['rain-tree', 2590, -1633, 0.8], ['coconut-palm', 2586, -1638, 1], ['coconut-palm', 2593, -1627, 1.05],
    ['coconut-palm', 2627, -1752, 1.15], ['mango', 2633, -1755, 0.8], ['breadfruit', 2624, -1757, 0.8], ['coconut-palm', 2612, -1764, 0.7], ['mango', 2643.5, -1764, 1], ['coconut-palm', 2675, -1722, 0.85], ['coconut-palm', 2680, -1717, 0.95], ['mango', 2683, -1711, 0.8], ['mango', 2674, -1728, 0.8], ['rain-tree', 2738, -1682, 0.95], ['mango', 2711, -1652, 1], ['mango', 2721, -1645, 1.1]], 140);
  return { poles, trees };
}

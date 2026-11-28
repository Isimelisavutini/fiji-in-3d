import { box, group, hip, windows } from '../../../../city/shared/parts.js';
import { signBoard } from '../../../../city/shared/sign.js';

export function build() {
  const resort = group('Radisson Blu Resort Fiji Denarau Island');
  const wall = '#e9d9bd';
  const roof = '#685749';
  const glass = '#41616a';

  box(resort, 114, 0.4, 103, '#d9c9a7', 0, 0, 4);
  box(resort, 54, 10.2, 16, wall, 0, 0.4, -29);
  hip(resort, 54, 16, 4, roof, 10.6, 1, 0, -29);
  for (const x of [-36, 36]) {
    const wing = group('Guest wing');
    wing.position.set(x, 0.4, -9);
    wing.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
    box(wing, 42, 10.2, 15, wall);
    hip(wing, 42, 15, 3.6, roof, 10.2, 1);
    windows(wing, { across: 8, rows: 3, w: 2.6, h: 1.9, gapX: 2.1, gapY: 1.45,
      y0: 0.85, at: 7.5, color: glass, frame: '#f6ecda' });
    resort.add(wing);
  }

  box(resort, 26, 0.22, 35, '#f2ebd9', 0, 0.4, 10);
  box(resort, 21, 0.08, 29, '#32aaba', 0, 0.62, 10);
  box(resort, 14, 0.09, 16, '#32aaba', 10, 0.62, 15);
  signBoard(resort, 'RADISSON BLU', 15, 1.4, 0, 6.5, -20.9, 0, '#35444c');
  return resort;
}

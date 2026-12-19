import { BRICKS } from '../config';
import { ellipse, type FloorDrawing, gridStart, rect } from './shapes';

export function paintBricks(d: FloorDrawing, W: number, H: number): void {
  const { stud, colors } = BRICKS;
  const r = stud * 0.3;
  const x0 = gridStart(W, stud) + stud / 2;
  const y0 = gridStart(H, stud) + stud / 2;

  d.fill(colors.plate, [rect(0, 0, W, H)]);

  // Each stud is three layers: its side peeking out below, the round top, and a little shine.
  const layers: [string, number, number, number][] = [
    [colors.studSide, 0, r * 0.35, r],
    [colors.studTop, 0, 0, r],
    [colors.shine, -r * 0.35, -r * 0.35, r * 0.3],
  ];
  for (const [color, dx, dy, size] of layers) {
    const studs = [];
    for (let x = x0; x < W + stud; x += stud) {
      for (let y = y0; y < H + stud; y += stud) studs.push(ellipse(x + dx, y + dy, size, size, 10));
    }
    d.fill(color, studs);
  }
}

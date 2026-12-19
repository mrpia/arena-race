import { TREASURE_MAP } from '../config';
import { blob, ellipse, type FloorDrawing, gridStart, line, noise, rect, type Spot } from './shapes';

export function paintTreasureMap(d: FloorDrawing, W: number, H: number): void {
  const colors = TREASURE_MAP.colors;

  d.fill(colors.table, [rect(0, 0, W, H)]);

  // Torn paper: walk around the edge of the floor, wobbling in and out.
  const margin = 10;
  const step = 20;
  const paper: Spot[] = [];
  let n = 0;
  const wobble = () => (noise(n++, 13) - 0.5) * 12;
  for (let x = margin; x < W - margin; x += step) paper.push({ x, y: margin + wobble() });
  for (let y = margin; y < H - margin; y += step) paper.push({ x: W - margin + wobble(), y });
  for (let x = W - margin; x > margin; x -= step) paper.push({ x, y: H - margin + wobble() });
  for (let y = H - margin; y > margin; y -= step) paper.push({ x: margin + wobble(), y });
  d.fill(colors.paper, [paper]);

  // Everything drawn on the map stays on the paper.
  d.clipTo(paper);

  const grid = [];
  for (let x = gridStart(W, 100); x < W; x += 100) grid.push(line(x, 0, x, H));
  for (let y = gridStart(H, 100); y < H; y += 100) grid.push(line(0, y, W, y));
  d.stroke(colors.lines, 1, grid);

  for (let i = 0; i < 4; i++) {
    d.fill(colors.stains, [blob(noise(i, 14) * W, noise(i, 15) * H, 25 + noise(i, 16) * 40, i + 60)]);
  }

  // Two mountain ranges, one on each half.
  const mountains = [];
  for (const cx of [W * 0.25, W * 0.75]) {
    for (const [dx, s] of [
      [-22, 16],
      [0, 22],
      [22, 14],
    ]) {
      mountains.push([
        { x: cx + dx - s, y: H * 0.22 },
        { x: cx + dx, y: H * 0.22 - s },
        { x: cx + dx + s, y: H * 0.22 },
      ]);
    }
  }
  d.stroke(colors.ink, 2, mountains);

  // Compass rose in the far-right corner: a ring and an 8-pointed star.
  const cx = W - 70;
  const cy = 70;
  const r = 34;
  d.stroke(colors.ink, 2, [ellipse(cx, cy, r * 0.75, r * 0.75)], { closed: true });
  const star: Spot[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const len = i % 4 === 0 ? r : i % 2 === 0 ? r * 0.55 : r * 0.18;
    star.push({ x: cx + Math.cos(a) * len, y: cy + Math.sin(a) * len });
  }
  d.fill(colors.ink, [star]);

  // Dotted trail from both sides to the X in the middle, mirrored so it's the same way for both players.
  const dots = [];
  for (let x = 30; x < W / 2 - 30; x += 16) {
    const y = H / 2 + H * 0.15 * Math.sin((x / (W / 2)) * Math.PI * 2);
    dots.push(ellipse(x, y, 3, 3, 8), ellipse(W - x, y, 3, 3, 8));
  }
  d.fill(colors.trail, dots);

  d.stroke(colors.x, 6, [line(W / 2 - 18, H / 2 - 18, W / 2 + 18, H / 2 + 18), line(W / 2 + 18, H / 2 - 18, W / 2 - 18, H / 2 + 18)], {
    roundEnds: true,
  });

  d.clipTo(null);

  d.stroke(colors.paperEdge, 3, [paper], { closed: true });
}

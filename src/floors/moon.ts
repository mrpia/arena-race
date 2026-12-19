import { MOON } from '../config';
import { blob, ellipse, type FloorDrawing, noise, rect } from './shapes';

export function paintMoon(d: FloorDrawing, W: number, H: number): void {
  const { craters, rocks, colors } = MOON;

  d.fill(colors.dust, [rect(0, 0, W, H)]);

  const speckles = [];
  for (let i = 0; i < (W * H) / 800; i++) speckles.push(rect(noise(i, 1) * W, noise(i, 2) * H, 2, 2));
  d.fill(colors.speckles, speckles);

  // Craters: a light rim, and a dark hollow shifted toward the far-left so the near-right inside looks sunlit.
  for (let i = 0; i < craters; i++) {
    const x = noise(i, 3) * W;
    const y = noise(i, 4) * H;
    const r = 10 + noise(i, 5) ** 2 * 40; // mostly small, a few big ones
    d.fill(colors.craterRim, [ellipse(x, y, r * 1.15, r * 1.15)]);
    d.fill(colors.craterFloor, [ellipse(x - r * 0.15, y - r * 0.15, r, r)]);
  }

  const stones = [];
  for (let i = 0; i < rocks; i++) stones.push(blob(noise(i, 6) * W, noise(i, 7) * H, 3 + noise(i, 8) * 5, i + 40));
  d.fill(colors.rock, stones);
}

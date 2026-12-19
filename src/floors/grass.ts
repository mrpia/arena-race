import { GRASS } from '../config';
import { ellipse, type FloorDrawing, gridStart, noise, rect } from './shapes';

export function paintGrass(d: FloorDrawing, W: number, H: number): void {
  const colors = GRASS.colors;

  d.fill(colors.grass, [rect(0, 0, W, H)]);

  // Mowed stripes, like on a football pitch. One stripe sits in the middle, so both halves match.
  const s = GRASS.stripe;
  const stripes = [];
  for (let x = gridStart(W, 2 * s) - s / 2; x < W; x += 2 * s) stripes.push(rect(x, 0, s, H));
  d.fill(colors.stripes, stripes);

  // Darker tufts dotted around.
  const tufts = [];
  for (let i = 0; i < GRASS.tufts; i++) tufts.push(ellipse(noise(i, 1) * W, noise(i, 2) * H, 7, 4, 8));
  d.fill(colors.tufts, tufts);
}

import { ICE } from '../config';
import { blob, crack, type FloorDrawing, noise, rect, type Spot } from './shapes';

export function paintIce(d: FloorDrawing, W: number, H: number): void {
  const { cracks, scratches, colors } = ICE;

  d.fill(colors.ice, [rect(0, 0, W, H)]);

  // Bluish patches where the ice is thicker.
  const patches = [];
  for (let i = 0; i < 6; i++) patches.push(blob(noise(i, 1) * W, noise(i, 2) * H, 50 + noise(i, 3) * 70, i + 10));
  d.fill(colors.patches, patches);

  // Curvy scratches left by skates: short pieces of big circles.
  const curves = [];
  for (let i = 0; i < scratches; i++) {
    const x = noise(i, 4) * W;
    const y = noise(i, 5) * H;
    const r = 120 + noise(i, 6) * 200;
    const start = noise(i, 7) * Math.PI * 2;
    const curve: Spot[] = [];
    for (let j = 0; j <= 10; j++) {
      const a = start + (j / 10) * 0.7;
      curve.push({ x: x + r * (Math.cos(a) - Math.cos(start)), y: y + r * (Math.sin(a) - Math.sin(start)) });
    }
    curves.push(curve);
  }
  d.stroke(colors.scratches, 1, curves);

  const lines = [];
  for (let i = 0; i < cracks; i++) {
    lines.push(...crack(noise(i, 8) * W, noise(i, 9) * H, noise(i, 10) * Math.PI * 2, 80 + noise(i, 11) * 160, i + 1));
  }
  d.stroke(colors.cracks, 1.2, lines);

  // Snowdrifts piled up along the far and near edges, each with a bluish shadow on its near side.
  const drifts: [number, number, number, number][] = [];
  for (const y of [0, H]) {
    for (let x = 0, i = 0; x < W + 45; x += 45, i++) drifts.push([x, y, 18 + noise(i, y + 12) * 22, i + y]);
  }
  d.fill(
    colors.snowShade,
    drifts.map(([x, y, r, seed]) => blob(x, y + 5, r, seed)),
  );
  d.fill(
    colors.snow,
    drifts.map(([x, y, r, seed]) => blob(x, y, r, seed)),
  );
}

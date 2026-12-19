import { LAVA } from '../config';
import { blob, crack, type FloorDrawing, noise, rect, type Spot } from './shapes';

// The dark rock. The glowing cracks and pools are drawn separately, by paintLavaGlow.
export function paintLava(d: FloorDrawing, W: number, H: number): void {
  const { colors } = LAVA;
  d.fill(colors.rock, [rect(0, 0, W, H)]);

  const patches = [];
  for (let i = 0; i < 8; i++) patches.push(blob(noise(i, 17) * W, noise(i, 18) * H, 40 + noise(i, 19) * 60, i + 80));
  d.fill(colors.rockPatches, patches);
}

// What glows, at full brightness. The scene lays it on top of the rock and makes it throb.
export function paintLavaGlow(d: FloorDrawing, W: number, H: number): void {
  const { cracks, colors } = LAVA;

  // Glowing cracks: a wide orange glow with a thin, hotter middle.
  const lines: Spot[][] = [];
  for (let i = 0; i < cracks; i++) {
    lines.push(...crack(noise(i, 20) * W, noise(i, 21) * H, noise(i, 22) * Math.PI * 2, 100 + noise(i, 23) * 200, i + 300));
  }
  d.glow(colors.glow, 14, lines, { width: 4 });
  d.stroke(colors.glow, 4, lines, { roundEnds: true });
  d.stroke(colors.hot, 1.5, lines, { roundEnds: true });

  // Lava pools, placed as mirror images so it stays fair if they ever start to hurt.
  const pools: [number, number, number][] = [
    [W / 2, H * 0.22, 40],
    [W * 0.32, H * 0.78, 32],
    [W * 0.68, H * 0.78, 32],
  ];
  const outlines = pools.map(([x, y, r]) => blob(x, y, r, 7));
  d.glow(colors.glow, 24, outlines, { closed: true, outside: true });
  d.fill(colors.glow, outlines);
  d.fill(
    colors.hot,
    pools.map(([x, y, r]) => blob(x, y, r * 0.6, 7)),
  );
}

// How bright the glow is right now: it goes slowly between 0.6 and 1, so the lava seems to throb.
export function lavaPulse(seconds: number): number {
  return 0.8 + 0.2 * Math.sin(seconds * LAVA.pulseSpeed);
}

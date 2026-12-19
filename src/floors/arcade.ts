import { ARCADE } from '../config';
import { type FloorDrawing, gridStart, line, noise, rect, type Spot } from './shapes';

export function paintArcade(d: FloorDrawing, W: number, H: number): void {
  const { tile, litTiles, litBrightness, colors } = ARCADE;
  const x0 = gridStart(W, tile);
  const y0 = gridStart(H, tile);

  d.fill(colors.floor, [rect(0, 0, W, H)]);

  const grid = [];
  for (let x = x0; x < W; x += tile) grid.push(line(x, 0, x, H));
  for (let y = y0; y < H; y += tile) grid.push(line(0, y, W, y));
  d.glow(colors.grid, 8, grid, { width: 1.5 });
  d.stroke(colors.grid, 1.5, grid);

  // Some tiles light up. They're numbered from the middle so the same ones stay lit when the window resizes.
  const lit = new Map<string, Spot[][]>(colors.lit.map((c) => [c, []]));
  for (let x = x0; x < W; x += tile) {
    for (let y = y0; y < H; y += tile) {
      const n = noise(Math.round((x - W / 2) / tile), Math.round((y - H / 2) / tile));
      if (n < litTiles) lit.get(colors.lit[Math.floor((n / litTiles) * colors.lit.length)])!.push(rect(x, y, tile, tile));
    }
  }
  // A canvas glow also lies under the shape, as strong as the fill: so the tile is filled twice over.
  for (const [color, tiles] of lit) d.glow(color, 12, tiles, { closed: true, outside: true, alpha: litBrightness });
  for (const [color, tiles] of lit) d.fill(color, tiles, 1 - (1 - litBrightness) ** 2);
  for (const [color, tiles] of lit) d.stroke(color, 2, tiles, { closed: true });

  // The outer half of the border is cut off at the edge of the floor.
  d.glow(colors.border, 16, [rect(0, 0, W, H)], { width: 6, closed: true });
  d.stroke(colors.border, 6, [rect(0, 0, W, H)], { closed: true });
}

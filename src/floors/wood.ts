import { WOOD } from '../config';
import { ellipse, type FloorDrawing, line, noise, rect, type Spot } from './shapes';

export function paintWood(d: FloorDrawing, W: number, H: number): void {
  const { plankWidth, plankLength, knots, colors } = WOOD;
  const rows = Math.ceil(H / plankWidth);
  // Each row starts its planks at a different spot so the joints don't line up.
  const rowStart = (row: number) => -noise(row, 0) * plankLength;

  const planks = new Map<string, Spot[][]>(colors.planks.map((c) => [c, []]));
  const knotShapes = [];
  for (let row = 0; row < rows; row++) {
    const y = row * plankWidth;
    for (let i = 0, x = rowStart(row); x < W; i++, x += plankLength) {
      planks.get(colors.planks[Math.floor(noise(row, i + 1) * colors.planks.length)])!.push(rect(x, y, plankLength, plankWidth));
      if (noise(row, i + 50) < knots) {
        const knotX = x + plankLength * (0.2 + 0.6 * noise(row, i + 99));
        knotShapes.push(ellipse(knotX, y + plankWidth / 2, plankWidth * 0.3, plankWidth * 0.13));
      }
    }
  }
  for (const [color, shapes] of planks) d.fill(color, shapes);
  d.fill(colors.knot, knotShapes);

  // Dark gaps between the rows and where two planks meet.
  const gaps = [];
  for (let row = 0; row < rows; row++) {
    const y = row * plankWidth;
    if (row > 0) gaps.push(line(0, y, W, y));
    for (let x = rowStart(row) + plankLength; x < W; x += plankLength) gaps.push(line(x, y, x, y + plankWidth));
  }
  d.stroke(colors.gaps, 1, gaps);
}

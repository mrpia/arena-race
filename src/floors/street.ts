import { STREET } from '../config';
import { ellipse, type FloorDrawing, gridStart, line, rect } from './shapes';

export function paintStreet(d: FloorDrawing, W: number, H: number): void {
  const S = STREET.sidewalk;
  const colors = STREET.colors;

  // Asphalt everywhere, then sidewalks along the far and near edges.
  d.fill(colors.asphalt, [rect(0, 0, W, H)]);
  d.fill(colors.sidewalk, [rect(0, 0, W, S), rect(0, H - S, W, S)]);

  // Square paving slabs.
  const joints = [];
  for (let x = gridStart(W, S); x < W; x += S) joints.push(line(x, 0, x, S), line(x, H - S, x, H));
  d.stroke(colors.sidewalkLines, 1, joints);

  // Curb stones where the sidewalks meet the road.
  const curb = 6;
  d.fill(colors.curb, [rect(0, S - curb, W, curb), rect(0, H - S, W, curb)]);

  drawRoadMarkings(d, W, S, H - S);
}

// Everything painted on the road between the two sidewalks.
function drawRoadMarkings(d: FloorDrawing, W: number, top: number, bottom: number): void {
  const mid = (top + bottom) / 2;
  const { line: lineWidth, dash, dashGap, crossingWidth, stripe, manholeRadius, colors } = STREET;
  const edgeInset = 8; // gap between the curb and the white edge line
  const crossingMargin = 16; // gap between the curb and the first zebra stripe

  const white = [rect(0, top + edgeInset, W, lineWidth), rect(0, bottom - edgeInset - lineWidth, W, lineWidth)];
  // Zebra crossing: white stripes stacked across the road, centered on the middle.
  const stripes = Math.floor((bottom - top - 2 * crossingMargin + stripe) / (2 * stripe));
  const firstStripe = mid - (stripes * 2 * stripe - stripe) / 2;
  for (let i = 0; i < stripes; i++) {
    white.push(rect(W / 2 - crossingWidth / 2, firstStripe + i * 2 * stripe, crossingWidth, stripe));
  }
  d.fill(colors.roadLines, white);

  // Yellow dashes from the crossing out to both ends, mirrored so both halves match.
  const dashes = [];
  for (let x = W / 2 + crossingWidth / 2 + dashGap; x < W; x += dash + dashGap) {
    const len = Math.min(dash, W - x);
    dashes.push(rect(x, mid - lineWidth / 2, len, lineWidth), rect(W - x - len, mid - lineWidth / 2, len, lineWidth));
  }
  d.fill(colors.centerLine, dashes);

  // One manhole cover on each player's half, in the near lane.
  for (const x of [W * 0.3, W * 0.7]) {
    const y = (mid + bottom) / 2;
    d.fill(colors.manhole, [ellipse(x, y, manholeRadius, manholeRadius)]);
    d.stroke(colors.manholeRim, 2, [ellipse(x, y, manholeRadius, manholeRadius), ellipse(x, y, manholeRadius * 0.55, manholeRadius * 0.55)], {
      closed: true,
    });
  }
}

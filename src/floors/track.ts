// The race track lying on the floor, as flat shapes in world units: kerbs, white edges, asphalt, the
// start/finish line, and the floor under each tire. scene.ts turns them into 3D shapes lying just on
// top of the floor's shapes, so their edges stay sharp however close the camera gets (step 34).
// The tire walls stand on the floor in 3D (scene.ts), and so do ramps and bridges: only the road
// lying on the floor is here. Its shape comes from track.ts.
import { TIRES, TRACK } from '../config';
import { isRaised, type Track, trackDirection, type TrackPoint } from '../track';

// A flat shape with no dents (any two of its corners can be joined by a line inside it).
export interface FlatShape {
  color: string;
  corners: TrackPoint[];
}

// The shapes in layers, bottom first: each layer lies on top of the ones before it.
export function trackLayers(track: Track): FlatShape[][] {
  const { middle, halfWidth, tires } = track;
  const colors = TRACK.colors;
  return [
    [...underTires(tires), ...kerbs(track)],
    // The white layer is a little wider than the asphalt on top of it, so it peeks out as the edge lines.
    band(track, halfWidth, colors.edge),
    band(track, halfWidth - TRACK.edgeLine, colors.asphalt),
    startLine(middle[0], halfWidth),
  ];
}

// The corners of a circle with this many steps round it.
function circle(x: number, y: number, r: number, steps: number): TrackPoint[] {
  return [...Array(steps).keys()].map((i) => {
    const angle = (i / steps) * Math.PI * 2;
    return { x: x + Math.cos(angle) * r, y: y + Math.sin(angle) * r };
  });
}

// Everything up to `r` away from the middle of the track on the floor. Strips between neighboring
// points give clean, straight edges. Circles on every point fill in the inside of tight bends,
// where the strips fold over themselves.
function band(track: Track, r: number, color: string): FlatShape[] {
  const { middle, heights } = track;
  const n = middle.length;
  const shapes: FlatShape[] = [];
  middle.forEach((p, i) => {
    if (heights[i] === 0) shapes.push({ color, corners: circle(p.x, p.y, r, 24) });
  });
  for (let i = 0; i < n; i++) {
    if (isRaised(track, i)) continue;
    const a = middle[i];
    const b = middle[(i + 1) % n];
    const dirA = trackDirection(i);
    const dirB = trackDirection(i + 1);
    shapes.push({ color, corners: [offset(a, dirA, 0, -r), offset(b, dirB, 0, -r), offset(b, dirB, 0, r), offset(a, dirA, 0, r)] });
  }
  return shapes;
}

// The floor under each tire, which you see through the hole in the middle.
function underTires(tires: TrackPoint[]): FlatShape[] {
  const r = TIRES.radius * 0.6;
  return tires.map((t) => ({ color: TIRES.colors.inside, corners: circle(t.x, t.y, r, 10) }));
}

// A point `forward` along the track and `side` to its right, starting from p.
function offset(p: TrackPoint, dir: { dx: number; dy: number }, forward: number, side: number): TrackPoint {
  return { x: p.x + dir.dx * forward - dir.dy * side, y: p.y + dir.dy * forward + dir.dx * side };
}

// Red and white kerbs along both edges, wherever the track bends sharply on the floor.
function kerbs(track: Track): FlatShape[] {
  const { middle, halfWidth } = track;
  const n = middle.length;
  const tightest = TRACK.kerbCorners * 2 * halfWidth; // bends with a radius smaller than this get kerbs
  const inside = halfWidth - TRACK.edgeLine; // tucked under the edge line, so there's no gap
  const outside = halfWidth + TRACK.kerb;
  const shapes: FlatShape[] = [];

  // Which points sit in a sharp bend: compare the direction a little before and a little after.
  const bend = middle.map((a, i) => {
    const before = trackDirection(i - 2);
    const after = trackDirection(i + 2);
    const turn = Math.acos(Math.max(-1, Math.min(1, before.dx * after.dx + before.dy * after.dy)));
    const b = middle[(i + 1) % n];
    const stretch = Math.hypot(b.x - a.x, b.y - a.y) * 4; // the length the turn was measured over
    return turn > 0 && stretch / turn < tightest;
  });
  const isBend = (i: number) => bend[(i + n) % n];

  for (let i = 0; i < n; i++) {
    // Skip a lonely kerb stripe, and fill a one-stripe gap between two kerbs.
    const kerb = (isBend(i) && (isBend(i - 1) || isBend(i + 1))) || (isBend(i - 1) && isBend(i + 1));
    if (!kerb || isRaised(track, i)) continue;

    const a = middle[i];
    const b = middle[(i + 1) % n];
    const dirA = trackDirection(i);
    const dirB = trackDirection(i + 1);
    const color = TRACK.colors.kerb[i % 2];
    shapes.push({ color, corners: [offset(a, dirA, 0, inside), offset(a, dirA, 0, outside), offset(b, dirB, 0, outside), offset(b, dirB, 0, inside)] });
    shapes.push({ color, corners: [offset(b, dirB, 0, -inside), offset(b, dirB, 0, -outside), offset(a, dirA, 0, -outside), offset(a, dirA, 0, -inside)] });
  }
  return shapes;
}

// A checkered band straight across the track, two squares deep.
function startLine(p: TrackPoint, halfWidth: number): FlatShape[] {
  const dir = trackDirection(0);
  const across = 8;
  const size = (2 * halfWidth) / across;
  const shapes: FlatShape[] = [];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < across; col++) {
      const f = (row - 1) * size;
      const s = -halfWidth + col * size;
      shapes.push({
        color: TRACK.colors.checker[(row + col) % 2],
        corners: [offset(p, dir, f, s), offset(p, dir, f + size, s), offset(p, dir, f + size, s + size), offset(p, dir, f, s + size)],
      });
    }
  }
  return shapes;
}

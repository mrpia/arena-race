// The roller coaster track (step 49): a road that runs freely through the air and holds itself up,
// that the cars stick to like magnets. A normal track is a line on the floor with a height at each
// spot (track.ts); this one is a line in 3D, with which way is "up" for the road at each spot. It
// lives in the scene's directions: x along the floor, y up, z along the floor's other side (the
// floor's y).
//
// A car on it doesn't drive across the floor. It drives along the road: how far round the lap it is
// (s), and how far to the right of the middle (side). Where the road climbs, drops or loops,
// a car that doesn't steer simply follows it; only bends to the left or right need steering. So the
// road is described by how much it bends to the right per unit driven (bend), and player.ts drives
// the cars on that unrolled road, then puts them back into the scene with frameAt().
import { COASTER, type CoasterPoints } from './config';

export interface Vec {
  x: number;
  y: number;
  z: number;
}

export interface Coaster {
  points: Vec[]; // spots close together along the middle of the road, in the scene; the last one joins up with the first
  forward: Vec[]; // which way the road runs at each spot, length 1
  up: Vec[]; // which way is up for the road at each spot (the way the cars stand), length 1
  right: Vec[]; // toward the road's right edge, length 1
  along: number[]; // distance driven from the start/finish line to each spot
  turned: number[]; // how far the road has bent to the right since the start/finish line, in radians (below 0 = to the left)
  lap: number;
  halfWidth: number;
}

// A spot on the road and its directions: where `s` along the lap and `side` to the right of the middle is.
export interface Frame {
  at: Vec;
  forward: Vec;
  up: Vec;
  right: Vec;
  turned: number; // as in Coaster.turned, at this spot
  climb: number; // how steeply the road climbs here: the up-and-down part of `forward` (1 = straight up)
}

const FLOOR_GAP = 0.5; // where the road lies on the floor, it's this far above it

// A corner the road runs through. In a loop, the middle of the loop beside it (up for the road
// there points toward it) and the loop's sideways direction (along which the loop moves over).
type Corner = Vec & { middle?: Vec; across?: Vec };

// The coaster from its points, as fractions of the arena (x, y) and heights in world units, like any
// track's points in TRACKS. The road goes smoothly through every point, heights included.
// { loop: r } in the list is a loop of radius r, starting at the point before it (see loopCorners).
export function buildCoaster(spots: CoasterPoints, W: number, H: number, halfWidth: number): Coaster {
  const corners: Corner[] = [];
  for (const p of spots) {
    if ('loop' in p) corners.push(...loopCorners(corners, p.loop, halfWidth));
    else corners.push({ x: p[0] * W, y: Math.max(0, p[2] ?? 0), z: p[1] * H });
  }
  const spacing = halfWidth / 4;
  const points: Vec[] = [];
  const middles: (Vec | null)[] = []; // for each spot in a loop, the middle of the loop beside it
  const acrosses: (Vec | null)[] = []; // and the loop's sideways direction
  const n = corners.length;
  for (let i = 0; i < n; i++) {
    const [p0, p1, p2, p3] = [corners[(i - 1 + n) % n], corners[i], corners[(i + 1) % n], corners[(i + 2) % n]];
    const steps = Math.max(1, Math.ceil(dist(p1, p2) / spacing));
    for (let s = 0; s < steps; s++) {
      const u = s / steps;
      points.push(curvePoint(p0, p1, p2, p3, u));
      // Into a loop corner, and between two of them (the last one is at the bottom, and the road
      // after it is back on the floor).
      const [a, b] = [p1.middle ?? p2.middle, p2.middle];
      middles.push(a && b ? mixVec(a, b, u) : null);
      acrosses.push(p2.across ?? null);
    }
  }
  // The smooth curve can dip a little below a point's height, where the road comes down onto the
  // floor; under the floor it was hidden by the grass (step 50). Keep it just above.
  for (const p of points) p.y = Math.max(FLOOR_GAP, p.y);
  const m = points.length;
  const forward = points.map((_, i) => unit(sub(points[(i + 1) % m], points[(i - 1 + m) % m])));
  // Up for the road: as close to straight up as it can be while standing square on the road. In a
  // loop, toward the middle of the loop instead, so the road turns over with it.
  // Only the part of "toward the middle" that lies in the loop's own plane counts: the sideways
  // part tipped the road to one side where it goes in and comes out, and one edge sank under the
  // floor (step 53).
  const up = forward.map((f, i) => {
    let toward = middles[i] ? sub(middles[i]!, points[i]) : { x: 0, y: 1, z: 0 };
    const across = acrosses[i];
    if (across) toward = sub(toward, scale(across, dot(toward, across)));
    return unit(sub(toward, scale(f, dot(toward, f))));
  });
  const right = forward.map((f, i) => cross(f, up[i]));
  const along = [0];
  for (let i = 1; i < m; i++) along.push(along[i - 1] + dist(points[i - 1], points[i]));
  const lap = along[m - 1] + dist(points[m - 1], points[0]);
  // How much the road bends to the right from each spot to the next, seen from the car.
  const turned = [0];
  for (let i = 1; i < m; i++) {
    const f = forward[i];
    turned.push(turned[i - 1] + Math.atan2(dot(f, right[i - 1]), dot(f, forward[i - 1])));
  }
  return { points, forward, up, right, along, turned, lap, halfWidth };
}

// The corners of a loop of radius r, starting at the last corner so far: the road goes up and round
// over the top, upside down, and comes back down where it started, but COASTER.loopShift road widths
// to the left, so it doesn't run into itself. It starts the way the road came in to that corner.
function loopCorners(before: Corner[], r: number, halfWidth: number): Corner[] {
  const start = before[before.length - 1];
  const came = before[before.length - 2];
  if (!start || !came) return [];
  const flat = unit({ x: start.x - came.x, y: 0, z: start.z - came.z }); // the way in, along the floor
  const left = { x: flat.z, y: 0, z: -flat.x };
  const shift = COASTER.loopShift * 2 * halfWidth;
  const steps = 16;
  const corners: Corner[] = [];
  for (let k = 1; k <= steps; k++) {
    const turn = (k / steps) * 2 * Math.PI;
    const aside = add(start, scale(left, (shift * k) / steps)); // the bottom of the loop, moving over to the left
    const middle = add(aside, { x: 0, y: r, z: 0 });
    corners.push({ ...add(add(aside, scale(flat, r * Math.sin(turn))), { x: 0, y: r * (1 - Math.cos(turn)), z: 0 }), middle, across: left });
  }
  return corners;
}

// Where the road is `s` along the lap (any number: it wraps round), and its directions there.
export function frameAt(c: Coaster, s: number): Frame {
  const { points, along, lap } = c;
  const m = points.length;
  s = wrap(s, lap);
  // The last spot before s.
  let lo = 0;
  let hi = m - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (along[mid] <= s) lo = mid;
    else hi = mid - 1;
  }
  const i = lo;
  const j = (i + 1) % m;
  const length = (j === 0 ? lap : along[j]) - along[i];
  const k = length > 0 ? (s - along[i]) / length : 0;
  const forward = unit(mixVec(c.forward[i], c.forward[j], k));
  const up = unit(mixVec(c.up[i], c.up[j], k));
  const right = cross(forward, up);
  const bend = Math.atan2(dot(c.forward[j], c.right[i]), dot(c.forward[j], c.forward[i]));
  return { at: mixVec(points[i], points[j], k), forward, up, right, turned: c.turned[i] + bend * k, climb: forward.y };
}

// How far the road bends to the right between `from` and `from + ds` along the lap, in radians.
// Going round past the start/finish line counts on from where the lap ended.
export function bendBetween(c: Coaster, from: number, ds: number): number {
  const total = frameAt(c, c.lap - 1e-6).turned; // the bend over a whole lap (about a turn or two, not exactly)
  const a = wrap(from, c.lap);
  const b = a + ds;
  const laps = Math.floor(b / c.lap);
  return frameAt(c, b).turned + laps * total - frameAt(c, a).turned;
}

// A spot on the road: `s` along the lap, `side` to the right of the middle, `lift` above it.
export function spotOnRoad(c: Coaster, s: number, side: number, lift = 0): Vec {
  const f = frameAt(c, s);
  return add(add(f.at, scale(f.right, side)), scale(f.up, lift));
}

export function wrap(s: number, lap: number): number {
  return ((s % lap) + lap) % lap;
}

export function add(a: Vec, b: Vec): Vec {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
export function sub(a: Vec, b: Vec): Vec {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
export function scale(a: Vec, k: number): Vec {
  return { x: a.x * k, y: a.y * k, z: a.z * k };
}
export function dot(a: Vec, b: Vec): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
export function cross(a: Vec, b: Vec): Vec {
  return { x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x };
}
function unit(a: Vec): Vec {
  const l = Math.hypot(a.x, a.y, a.z) || 1;
  return scale(a, 1 / l);
}
function dist(a: Vec, b: Vec): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}
function mixVec(a: Vec, b: Vec, k: number): Vec {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
}

// A point on the smooth curve from p1 to p2 (u from 0 to 1), bent to line up with p0 before and p3
// after: the same "centripetal Catmull-Rom" curve as the tracks on the floor (track.ts), in 3D.
function curvePoint(p0: Vec, p1: Vec, p2: Vec, p3: Vec, u: number): Vec {
  const tiny = 1e-6;
  const t1 = Math.max(tiny, Math.sqrt(dist(p0, p1)));
  const t2 = t1 + Math.max(tiny, Math.sqrt(dist(p1, p2)));
  const t3 = t2 + Math.max(tiny, Math.sqrt(dist(p2, p3)));
  const t = t1 + (t2 - t1) * u;
  const a1 = mixVec(p0, p1, t / t1);
  const a2 = mixVec(p1, p2, (t - t1) / (t2 - t1));
  const a3 = mixVec(p2, p3, (t - t2) / (t3 - t2));
  const b1 = mixVec(a1, a2, t / t2);
  const b2 = mixVec(a2, a3, (t - t1) / (t3 - t1));
  return mixVec(b1, b2, (t - t1) / (t2 - t1));
}

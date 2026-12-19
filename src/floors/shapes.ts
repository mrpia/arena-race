// Shapes lying flat on the floor, shared by the floor painters, and the FloorDrawing they draw them
// into. Positions and sizes are in world units. A drawing is a list of triangles, no picture:
// scene.ts lays them on the floor as flat 3D shapes, so their edges stay sharp however close the
// camera gets (step 35).

export type Spot = { x: number; y: number };

// A piece of a drawing: triangles drawn in order, each later one on top of the earlier ones.
// once: the piece is see-through, and each spot of the floor gets it at most once, so where its
// shapes overlap (two crossing lines, two blobs) it doesn't get darker. Like a canvas path filled
// in one go.
export interface FloorPiece {
  once: boolean;
  xy: number[]; // the corners of the triangles, two numbers (x, y) each
  alpha: number[]; // how solid each corner is, times the solidness of the color itself
  colors: string[]; // one CSS color per triangle
}

// A corner, and how solid it is.
type Corner = { x: number; y: number; a: number };

const MITER_LIMIT = 4; // at a sharp bend, a line's edges meet at most this many half-widths away

// How much a CSS color lets through: 'rgba(0,0,0,0.2)' gives 0.2, '#123456' gives 1.
function solidness(css: string): number {
  const rgba = css.match(/^rgba\([^,]+,[^,]+,[^,]+,([^)]+)\)$/);
  return rgba ? Number(rgba[1]) : 1;
}

// Twice the area of a shape: above 0 when its corners go one way round, below 0 the other way.
function area(points: Spot[]): number {
  let sum = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    sum += p.x * q.y - q.x * p.y;
  });
  return sum;
}

function turn(a: Spot, b: Spot, c: Spot): number {
  return (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x);
}

// The same corners without repeats in a row (and without the first one repeated at the end).
function withoutRepeats(points: Spot[]): Spot[] {
  return points.filter((p, i) => {
    const q = points[(i + 1) % points.length];
    return p.x !== q.x || p.y !== q.y;
  });
}

// Cut a shape that may have dents (a blob, a star, torn paper) into triangles, by cutting off one
// corner after another ("ears"). The shape must not cross itself.
export function triangles(outline: Spot[]): Spot[][] {
  const left = withoutRepeats(outline);
  if (left.length < 3) return [];
  if (area(left) < 0) left.reverse();
  const result: Spot[][] = [];
  let i = 0;
  let misses = 0;
  while (left.length > 3) {
    const n = left.length;
    const [a, b, c] = [left[(i + n - 1) % n], left[i % n], left[(i + 1) % n]];
    const t = turn(a, b, c);
    const isEar =
      t > 0 && left.every((p) => p === a || p === b || p === c || turn(a, b, p) < 0 || turn(b, c, p) < 0 || turn(c, a, p) < 0);
    if (isEar || Math.abs(t) < 1e-9) {
      if (isEar) result.push([a, b, c]);
      left.splice(i % n, 1);
      i %= left.length;
      misses = 0;
    } else {
      i = (i + 1) % n;
      if (++misses > n) break; // nothing left to cut off cleanly (the shape crosses itself)
    }
  }
  for (let k = 1; k + 1 < left.length; k++) result.push([left[0], left[k], left[k + 1]]);
  return result;
}

// What's left of a shape inside a dent-free shape whose corners go round the "above 0" way of
// area(). Solidness is shared out along the cut edges.
function clipCorners(shape: Corner[], to: Spot[]): Corner[] {
  let out = shape;
  for (let i = 0; i < to.length && out.length > 0; i++) {
    const p = to[i];
    const q = to[(i + 1) % to.length];
    const side = (v: Spot) => (q.x - p.x) * (v.y - p.y) - (q.y - p.y) * (v.x - p.x);
    const before = out;
    out = [];
    before.forEach((v, k) => {
      const w = before[(k + 1) % before.length];
      const [sv, sw] = [side(v), side(w)];
      if (sv >= 0) out.push(v);
      if (sv >= 0 !== sw >= 0) {
        const t = sv / (sv - sw);
        out.push({ x: v.x + (w.x - v.x) * t, y: v.y + (w.y - v.y) * t, a: v.a + (w.a - v.a) * t });
      }
    });
  }
  return out;
}

// One dent-free part of the region a drawing stays inside, with its box for a quick check.
interface ClipPart {
  corners: Spot[];
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function clipPart(corners: Spot[]): ClipPart {
  const c = area(corners) < 0 ? [...corners].reverse() : corners;
  const xs = c.map((p) => p.x);
  const ys = c.map((p) => p.y);
  return { corners: c, minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}

// For each corner of a line: which way its edges move out, per unit of distance from the line. At a
// bend the edges meet in a point (a miter), up to MITER_LIMIT.
function offsets(line: Spot[], closed: boolean): Spot[] {
  const n = line.length;
  const normal = (p: Spot, q: Spot) => {
    const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    return { x: -(q.y - p.y) / length, y: (q.x - p.x) / length };
  };
  return line.map((p, i) => {
    const prev = i > 0 ? line[i - 1] : closed ? line[n - 1] : null;
    const next = i < n - 1 ? line[i + 1] : closed ? line[0] : null;
    const n1 = prev && normal(prev, p);
    const n2 = next && normal(p, next);
    if (!n1 || !n2) return (n1 ?? n2)!;
    const sx = n1.x + n2.x;
    const sy = n1.y + n2.y;
    const s2 = sx * sx + sy * sy;
    if (s2 < 1e-9) return n1; // the line turns right back
    const k = Math.min(2 / s2, MITER_LIMIT / Math.sqrt(s2));
    return { x: sx * k, y: sy * k };
  });
}

// A drawing on the floor, W × H world units, made of triangles. Like a canvas, later shapes lie on
// top of earlier ones, and nothing sticks out past the edge of the floor (or the clipTo region).
export class FloorDrawing {
  readonly pieces: FloorPiece[] = [];
  private piece: FloorPiece | null = null;
  private clip: ClipPart[];

  constructor(
    private readonly W: number,
    private readonly H: number,
  ) {
    this.clip = [this.floorPart()];
  }

  private floorPart(): ClipPart {
    return clipPart(rect(0, 0, this.W, this.H));
  }

  // From now on, only what lies inside this outline is drawn (it may have dents). null: the whole floor again.
  clipTo(outline: Spot[] | null): void {
    this.clip = outline ? triangles(outline).map(clipPart) : [this.floorPart()];
  }

  // Fill shapes in one color. Where see-through shapes of one call overlap, they don't get darker.
  fill(color: string, outlines: Spot[][], alpha = 1): void {
    this.begin(solidness(color) * alpha < 1);
    for (const outline of outlines) {
      for (const [a, b, c] of triangles(outline)) this.triangle(color, { ...a, a: alpha }, { ...b, a: alpha }, { ...c, a: alpha });
    }
  }

  // Draw lines `width` wide, in one color. closed: each line goes back to its start.
  // roundEnds: the ends are round instead of cut off straight.
  stroke(color: string, width: number, lines: Spot[][], { closed = false, roundEnds = false } = {}): void {
    this.begin(solidness(color) < 1);
    const h = width / 2;
    for (const raw of lines) {
      const line = closed ? withoutRepeats(raw) : raw.filter((p, i) => i === 0 || p.x !== raw[i - 1].x || p.y !== raw[i - 1].y);
      if (line.length < 2) continue;
      this.band(color, line, closed, -h, 1, h, 1);
      if (roundEnds && !closed) this.ends(color, line, 0, 1, h, 1);
    }
  }

  // A soft glow round lines or shapes, `size` world units wide, fading out (like canvas shadowBlur).
  // width: how wide the lines are; leave it out for the outline of a filled shape. outside: only
  // on the outside of closed outlines (for a filled shape whose inside is drawn after the glow).
  // alpha: how strong the glow is (1 = as strong as canvas shadowBlur).
  // Draw the glow first, then the lines or shapes on top.
  glow(color: string, size: number, lines: Spot[][], { width = Infinity, closed = false, outside = false, alpha = 1 } = {}): void {
    this.begin(false); // overlapping glows add up, as light does
    const sigma = size / 2;
    // A thin line glows less than a wide shape, whose edge is half as bright as the color.
    const strongest = 0.5 * alpha * Math.min(1, width / (1.25 * sigma));
    const h = Number.isFinite(width) ? width / 2 : 0;
    const rings = [0, 0.5, 1, 1.5, 2, 2.5].map((k) => ({ d: k * sigma, a: k === 2.5 ? 0 : strongest * Math.exp((-k * k) / 2) }));
    for (const raw of lines) {
      const line = closed ? withoutRepeats(raw) : raw;
      if (line.length < 2) continue;
      const out = area(line) > 0 ? -1 : 1; // which side of a closed outline is outside
      const sides = closed && outside ? [out] : [-1, 1];
      for (let k = 0; k + 1 < rings.length; k++) {
        const [r0, r1] = [rings[k], rings[k + 1]];
        for (const s of sides) this.band(color, line, closed, s * (h + r0.d), r0.a, s * (h + r1.d), r1.a);
        if (!closed) this.ends(color, line, h + r0.d, r0.a, h + r1.d, r1.a);
      }
      if (!closed && h > 0) this.ends(color, line, 0, strongest, h, strongest);
    }
  }

  // Start a new piece when needed: each see-through call gets its own (see FloorPiece).
  private begin(once: boolean): void {
    if (!once && this.piece && !this.piece.once) return;
    this.piece = { once, xy: [], alpha: [], colors: [] };
    this.pieces.push(this.piece);
  }

  // The strip along a line between distances d0 and d1 from it (negative: on the other side).
  private band(color: string, line: Spot[], closed: boolean, d0: number, a0: number, d1: number, a1: number): void {
    const m = offsets(line, closed);
    const at = (i: number, d: number, a: number): Corner => ({ x: line[i].x + m[i].x * d, y: line[i].y + m[i].y * d, a });
    const n = line.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n;
      this.quad(color, at(i, d0, a0), at(j, d0, a0), at(j, d1, a1), at(i, d1, a1));
    }
  }

  // Half rings round both ends of a line, between distances r0 and r1 from its end points.
  private ends(color: string, line: Spot[], r0: number, a0: number, r1: number, a1: number): void {
    const n = line.length;
    for (const [end, before] of [
      [line[n - 1], line[n - 2]],
      [line[0], line[1]],
    ]) {
      const facing = Math.atan2(end.y - before.y, end.x - before.x);
      const steps = 8;
      const at = (k: number, r: number, a: number): Corner => {
        const angle = facing - Math.PI / 2 + (k / steps) * Math.PI;
        return { x: end.x + Math.cos(angle) * r, y: end.y + Math.sin(angle) * r, a };
      };
      for (let k = 0; k < steps; k++) this.quad(color, at(k, r0, a0), at(k + 1, r0, a0), at(k + 1, r1, a1), at(k, r1, a1));
    }
  }

  private quad(color: string, a: Corner, b: Corner, c: Corner, d: Corner): void {
    this.triangle(color, a, b, c);
    this.triangle(color, a, c, d);
  }

  // Add one triangle, cut to the region the drawing stays inside.
  private triangle(color: string, a: Corner, b: Corner, c: Corner): void {
    const piece = this.piece!;
    const minX = Math.min(a.x, b.x, c.x);
    const maxX = Math.max(a.x, b.x, c.x);
    const minY = Math.min(a.y, b.y, c.y);
    const maxY = Math.max(a.y, b.y, c.y);
    for (const part of this.clip) {
      if (maxX < part.minX || minX > part.maxX || maxY < part.minY || minY > part.maxY) continue;
      const kept = clipCorners([a, b, c], part.corners);
      for (let k = 1; k + 1 < kept.length; k++) {
        for (const p of [kept[0], kept[k], kept[k + 1]]) {
          piece.xy.push(p.x, p.y);
          piece.alpha.push(p.a);
        }
        piece.colors.push(color);
      }
    }
  }
}

// The corners of a rectangle.
export function rect(x: number, y: number, w: number, h: number): Spot[] {
  return [
    { x, y },
    { x: x + w, y },
    { x: x + w, y: y + h },
    { x, y: y + h },
  ];
}

// The corners of an ellipse. Small ones can use fewer steps.
export function ellipse(x: number, y: number, rx: number, ry: number, steps = 24): Spot[] {
  return [...Array(steps).keys()].map((i) => {
    const angle = (i / steps) * Math.PI * 2;
    return { x: x + Math.cos(angle) * rx, y: y + Math.sin(angle) * ry };
  });
}

// A straight line from one spot to another.
export function line(x1: number, y1: number, x2: number, y2: number): Spot[] {
  return [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
}

// The same "random" number between 0 and 1 for the same inputs, so patterns don't flicker.
export function noise(a: number, b: number): number {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Where the first grid line goes so the grid is lined up from the middle and both halves match.
export function gridStart(length: number, cell: number): number {
  return length / 2 - Math.ceil(length / 2 / cell) * cell;
}

// The corners of a lumpy round shape. Same seed, same shape.
export function blob(x: number, y: number, r: number, seed: number): Spot[] {
  const steps = 14;
  return [...Array(steps).keys()].map((i) => {
    const angle = (i / steps) * Math.PI * 2;
    const wobbly = r * (0.8 + 0.4 * noise(seed, i));
    return { x: x + Math.cos(angle) * wobbly, y: y + Math.sin(angle) * wobbly };
  });
}

// A jagged crack: it wanders off in direction `angle` and sometimes branches. Gives one line for
// the crack and one for each branch.
export function crack(x: number, y: number, angle: number, length: number, seed: number): Spot[][] {
  const step = 12;
  const main: Spot[] = [{ x, y }];
  const branches: Spot[][] = [];
  for (let i = 0; i * step < length; i++) {
    angle += (noise(seed, i) - 0.5) * 1.2;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    main.push({ x, y });
    if (length * 0.3 >= step && noise(seed, i + 500) < 0.15) {
      const side = noise(seed, i + 900) < 0.5 ? -1 : 1;
      branches.push(...crack(x, y, angle + side * 0.9, length * 0.3, seed * 7 + i));
    }
  }
  return [main, ...branches];
}

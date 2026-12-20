// The 3D scene: the floor with the track lying on it, the ramps and bridges, the wall around the track, the
// cars, the skid marks, the sun (or moon) that throws the shadows, and the sky. camera.ts says where the scene is seen from, and which part
// of the screen each camera fills.
// A spot (x, y) on the floor is (x, 0, y) in the scene; height above the floor is the scene's y axis.
import {
  BackSide,
  BoxGeometry,
  CircleGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  CustomBlending,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  type MaterialParameters,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NotEqualStencilFunc,
  OneMinusSrcAlphaFactor,
  PCFShadowMap,
  PlaneGeometry,
  Points,
  PointsMaterial,
  ReplaceStencilOp,
  Scene,
  SphereGeometry,
  SrcAlphaFactor,
  Vector3,
  WebGLRenderer,
} from 'three';
import { currentCamera, ridesAlong, screenParts } from './camera';
import { buildCar, placeCar, setHeadlights } from './cars';
import { type Coaster, frameAt, spotOnRoad } from './coaster';
import {
  ARENA,
  BARRIER,
  BRIDGE,
  COASTER,
  COLORS,
  type PlayerConfig,
  SCENE,
  SKID_MARKS,
  TIME_OF_DAY,
  TIMES_OF_DAY,
  type TimeOfDayName,
  TRACK,
  VIEW,
} from './config';
import { cssColor } from './cssColor';
import { currentFloor, drawFloor, drawFloorGlow, floorPulse, floorWall } from './floors';
import type { FloorPiece } from './floors/shapes';
import { trackLayers } from './floors/track';
import type { Player } from './player';
import { skidMarks } from './skidmarks';
import { ceilingAt, edgeSpots, getTrack, overRoad, raisedStretches, type Track } from './track';

const renderer = new WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#scene')!, antialias: true, stencil: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
// The shadows are worked out once per frame, even when the scene is drawn twice (split screen).
renderer.shadowMap.autoUpdate = false;

const scene = new Scene();

// Light from the sky everywhere, plus the sun (at night the moon) from one side. Where the sun can't
// reach (in a shadow, or on a side facing away from it) only the sky's light is left. The sky's light
// comes from above in its own color and from below in the ground's (TIMES_OF_DAY: groundLight).
const sky = new HemisphereLight(0xffffff, 0xffffff);
const sun = new DirectionalLight(0xffffff);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.3;
sun.shadow.camera.layers.enableAll(); // every car's driver and windshield throws a shadow, even when a camera leaves them out
scene.add(sky, sun, sun.target);

// What the riding views see around the arena: a big ball around everything, colored from the
// horizon up to the top of the sky, the sun or the moon as a disc with a soft halo, and stars.
// The overviews don't show it (the page's color is around the arena there).
const skyThings = new Group();
const skyBall = new Mesh(new SphereGeometry(1, 32, 16), new MeshBasicMaterial({ vertexColors: true, side: BackSide, depthWrite: false }));
skyBall.renderOrder = 1; // after the arena, so only what's left of the screen gets sky
const discPaint = new MeshBasicMaterial({ depthWrite: false });
const disc = new Mesh(new CircleGeometry(1, 40), discPaint);
// The halo fades from the middle out to nothing at its edge: white with a see-through amount per corner.
const haloShape = new CircleGeometry(1, 40);
const haloShades = Array.from({ length: haloShape.attributes.position.count }, (_, i) => [1, 1, 1, i === 0 ? 0.5 : 0]);
haloShape.setAttribute('color', new Float32BufferAttribute(haloShades.flat(), 4));
const haloPaint = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
const halo = new Mesh(haloShape, haloPaint);
const starSpots: number[] = [];
while (starSpots.length < SCENE.stars * 3) {
  // Spread evenly over the sky above the horizon.
  const y = 0.03 + Math.random() * 0.97;
  const turn = Math.random() * 2 * Math.PI;
  const r = Math.sqrt(1 - y * y);
  starSpots.push(r * Math.cos(turn), y, r * Math.sin(turn));
}
const starShape = new BufferGeometry();
starShape.setAttribute('position', new Float32BufferAttribute(starSpots, 3));
const starPaint = new PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, depthWrite: false });
const stars = new Points(starShape, starPaint);
[stars, halo, disc].forEach((thing, i) => (thing.renderOrder = 2 + i)); // on the sky, in this order
skyThings.add(skyBall, stars, halo, disc);
for (const thing of skyThings.children) thing.frustumCulled = false;
scene.add(skyThings);

let timeOfDay: TimeOfDayName = TIME_OF_DAY;
let litFor = ''; // the time of day and arena the lights were last set for
export function setTimeOfDay(name: TimeOfDayName): void {
  timeOfDay = name;
}

// The floor: a slab. Its top is drawn as flat shapes (floors/), in the group floorTop. Under them
// lies an invisible plane that only tells the graphics card where the floor is, so that what is
// drawn later (cars, ramps, the slab's sides) is hidden behind it, as with a solid floor.
const floorDepth = new Mesh(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new MeshBasicMaterial({ colorWrite: false }));
floorDepth.renderOrder = -3000;
const floorTop = new Group();
const sidePaint = new MeshBasicMaterial(); // the floor's color in FLOOR_LOOKS, untouched by light (light() darkens it)
// The slab without its top face: that one lies just under the floor, hidden by floorDepth, and far
// away the graphics card can't always tell which of the two is in front (brown stripes, step 39).
const slab = new BoxGeometry(1, 1, 1);
slab.groups = slab.groups.filter((g) => g.materialIndex !== 2); // the faces: +x, -x, +y (top), -y, +z, -z
const floorSides = new Mesh(slab, Array(6).fill(sidePaint)); // a list of paints, or three.js ignores the groups
scene.add(floorDepth, floorTop, floorSides);
// What glows (lava's cracks) is drawn untouched by light, and made to throb with these paints' color.
let glowPaints: MeshBasicMaterial[] = [];

// The low concrete wall around the track (Track.barrier): a straight block for each piece and a round
// post on each spot, which rounds off the ends and the bends. Two shapes, each drawn many times over.
const barrierBlock = new BoxGeometry(1, BARRIER.height, 2 * BARRIER.radius).translate(0.5, BARRIER.height / 2, 0);
const barrierPost = new CylinderGeometry(BARRIER.radius, BARRIER.radius, BARRIER.height, 16).translate(0, BARRIER.height / 2, 0);
const barrierConcrete = new MeshLambertMaterial({ color: BARRIER.colors.concrete });
let barrier: InstancedMesh[] = [];

// Skid marks: a thin strip on the floor for each mark, fading as it gets older.
const MAX_MARKS = SKID_MARKS.max;
const markCorners = new Float32Array(MAX_MARKS * 4 * 3);
const markShades = new Float32Array(MAX_MARKS * 4 * 4); // white, with the mark's see-through amount
const markShape = new BufferGeometry();
markShape.setAttribute('position', new BufferAttribute(markCorners, 3).setUsage(DynamicDrawUsage));
markShape.setAttribute('color', new BufferAttribute(markShades, 4).setUsage(DynamicDrawUsage));
const triangles = new Uint32Array(MAX_MARKS * 6);
for (let i = 0; i < MAX_MARKS; i++) triangles.set([4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3], 6 * i);
markShape.setIndex(new BufferAttribute(triangles, 1));
const markPaint = cssColor(SKID_MARKS.color);
const marks = new Mesh(
  markShape,
  new MeshBasicMaterial({ color: markPaint.color, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }),
);
marks.frustumCulled = false; // they're all over the floor and move every frame
scene.add(marks);

// Ramps and bridges: the parts of the road lifted off the floor (a third number in a track's points).
// The road on top has white edges and red and white railings. Below it, concrete sides go down to the
// floor, except over a road that passes under: there the road is a slab BRIDGE.deck thick, and
// concrete walls stand on both sides of the road underneath. The ones cars bump into are in track.ts.
const bridges = new Group();
scene.add(bridges);
// Drawn a little in front of the floor, so the floor doesn't flicker through where a ramp starts.
const roadPaint = new MeshLambertMaterial({
  vertexColors: true,
  side: DoubleSide,
  polygonOffset: true,
  polygonOffsetFactor: -1,
  polygonOffsetUnits: -4,
});
const railingPaint = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
const concrete = new MeshLambertMaterial({ color: BRIDGE.colors.sides, side: DoubleSide });
const coasterUnderside = new MeshLambertMaterial({ color: COASTER.colors.underside, side: DoubleSide });
const coasterSteel = new MeshLambertMaterial({ color: COASTER.colors.pillars });

// The track on the floor (floors/track.ts), as flat shapes lying exactly on the floor: their
// edges stay sharp however close the camera gets, where a picture would get blurry. Shapes lying in
// the same flat plane flicker through each other wherever the graphics card can't tell which is in
// front, even nudged apart (tried in step 34). So the floor is drawn first (renderOrder from -2000,
// its glow from -1000), then each layer of the track on top of it in turn, without checking what's
// in front. Everything else comes after and is checked against the invisible floorDepth plane.
const trackOnFloor = new Group();
scene.add(trackOnFloor);
const trackPaint = new MeshLambertMaterial({ vertexColors: true, depthTest: false, depthWrite: false });

const cars = new Map<PlayerConfig, Group>();

let builtFor: Track | null = null;
let paintedFloor = '';

// The wall around the track: a block along each piece, turned to point from its first spot to the
// other and stretched to reach it, and a post on every spot.
function buildBarrier(track: Track): void {
  for (const mesh of barrier) {
    scene.remove(mesh);
    mesh.dispose();
  }
  const { spots, pieces } = track.barrier;
  const long = pieces.filter(([a, b]) => a !== b);
  const blocks = new InstancedMesh(barrierBlock, barrierConcrete, long.length);
  const place = new Matrix4();
  const turn = new Matrix4();
  long.forEach(([a, b], i) => {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    turn.makeRotationY(-Math.atan2(b.y - a.y, b.x - a.x)).scale(new Vector3(length, 1, 1));
    blocks.setMatrixAt(i, place.makeTranslation(a.x, 0, a.y).multiply(turn));
  });
  const posts = new InstancedMesh(barrierPost, barrierConcrete, spots.length);
  spots.forEach((p, i) => posts.setMatrixAt(i, place.makeTranslation(p.x, 0, p.y)));
  barrier = [blocks, posts];
  for (const mesh of barrier) {
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
}

// Everything that depends on the arena's size: the floor, the wall around the track, and the sun's reach.
function build(track: Track): void {
  const W = ARENA.width;
  const H = ARENA.height;
  const T = SCENE.floorThickness;
  floorDepth.scale.set(W, 1, H);
  floorDepth.position.set(W / 2, 0, H / 2);
  floorSides.scale.set(W, T, H);
  floorSides.position.set(W / 2, -T / 2 - 0.5, H / 2); // just under the floor's top

  paintedFloor = '';

  buildBarrier(track);
  buildTrackOnFloor(track);
  buildBridges(track);
  if (track.coaster) buildCoasterRoad(track.coaster);

  builtFor = track;
}

// The light and the sky for the time of day (TIMES_OF_DAY). The sun's shadows cover the whole arena.
function light(): void {
  const time = TIMES_OF_DAY[timeOfDay];
  const W = ARENA.width;
  const H = ARENA.height;
  const reach = Math.hypot(W, H);
  const from = (time.from * Math.PI) / 180;
  const up = (time.height * Math.PI) / 180;
  const toSun = new Vector3(Math.cos(from) * Math.cos(up), Math.sin(up), Math.sin(from) * Math.cos(up));
  const middle = new Vector3(W / 2, 0, H / 2);
  sun.target.position.copy(middle);
  sun.position.copy(toSun).multiplyScalar(reach).add(middle);
  const shadows = sun.shadow.camera;
  shadows.left = shadows.bottom = -reach / 2 - 20;
  shadows.right = shadows.top = reach / 2 + 20;
  shadows.near = 1;
  shadows.far = 2 * reach;
  shadows.updateProjectionMatrix();
  sun.shadow.radius = SCENE.shadowSoftness;
  // With the sun at least SCENE.fullSunHeight high, the floor in full sun shows its painted colors
  // times `brightness`; in a shadow, `shadowDarkness` less. A lower sun lights the floor less.
  const all = Math.PI * time.brightness;
  sky.color.set(time.skyLight);
  sky.groundColor.set(time.groundLight);
  sky.intensity = all * (1 - time.shadowDarkness);
  sun.color.set(time.light);
  sun.intensity = (all * time.shadowDarkness) / Math.max(Math.sin(up), Math.sin((SCENE.fullSunHeight * Math.PI) / 180));

  // The sky: a ball around the camera (renderScene moves it there), well inside what the riding
  // cameras can see (camera.ts). Moving with the camera, the sun and moon look endlessly far away.
  const size = 2 * reach;
  skyBall.scale.setScalar(size);
  const zenith = new Color(time.zenith);
  const horizon = new Color(time.horizon);
  const spots = skyBall.geometry.attributes.position;
  const shades: number[] = [];
  const shade = new Color();
  for (let i = 0; i < spots.count; i++) {
    const k = Math.sqrt(Math.max(0, spots.getY(i))); // the color changes fastest just above the horizon
    shade.copy(horizon).lerp(zenith, k);
    shades.push(shade.r, shade.g, shade.b);
  }
  skyBall.geometry.setAttribute('color', new Float32BufferAttribute(shades, 3));
  const away = 0.9 * size; // the sun and moon hang just inside the ball, the stars too
  const radius = away * Math.tan((SCENE.sunSize * Math.PI) / 360);
  disc.position.copy(toSun).multiplyScalar(away);
  disc.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), toSun.clone().negate()); // its face toward the camera
  disc.scale.setScalar(radius);
  halo.position.copy(disc.position).multiplyScalar(1.001);
  halo.quaternion.copy(disc.quaternion);
  halo.scale.setScalar(radius * (time.inSky === 'moon' ? 2.5 : 4));
  discPaint.color.set(time.disc);
  haloPaint.color.set(time.disc);
  stars.scale.setScalar(0.95 * size);
  stars.visible = time.stars > 0;
  starPaint.opacity = time.stars;
  // The floor's front side isn't lit by the lights (sidePaint), so it is darkened here instead.
  sidePaint.color.set(floorWall()).multiplyScalar(time.brightness);
}

type Spot = { x: number; y: number };

function mix(a: Spot, b: Spot, k = 0.5): Spot {
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

// How far along the line from a to b the spot p is: 0 at a, 1 at b.
function fraction(p: Spot, a: Spot, b: Spot): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1);
}

// The spots of a line, plus a pair of spots right where `inside` changes between two of them, so a
// wall made of pieces between the spots starts or stops exactly there.
function withEdges(spots: Spot[], inside: (p: Spot) => boolean): Spot[] {
  const out = [spots[0]];
  for (let s = 1; s < spots.length; s++) {
    const [a, b] = [spots[s - 1], spots[s]];
    if (inside(a) !== inside(b)) {
      let [lo, hi] = [0, 1];
      for (let k = 0; k < 20; k++) {
        const mid = (lo + hi) / 2;
        if (inside(mix(a, b, mid)) === inside(a)) lo = mid;
        else hi = mid;
      }
      out.push(mix(a, b, lo), mix(a, b, hi));
    }
    out.push(b);
  }
  return out;
}

// Corners for a mesh: each quad is two triangles, with a color per corner if `colors` is given.
class Shapes {
  corners: number[] = [];
  colors: number[] = [];
  quad(a: number[], b: number[], c: number[], d: number[], color?: Color): void {
    for (const p of [a, b, c, a, c, d]) {
      this.corners.push(p[0], p[1], p[2]);
      if (color) this.colors.push(color.r, color.g, color.b);
    }
  }
  mesh(paint: MeshLambertMaterial): Mesh {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(this.corners, 3));
    if (this.colors.length > 0) shape.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    shape.computeVertexNormals();
    const mesh = new Mesh(shape, paint);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

function buildTrackOnFloor(track: Track): void {
  for (const old of trackOnFloor.children) (old as Mesh).geometry.dispose();
  trackOnFloor.clear();
  if (track.coaster) return; // its road is all in 3D, even where it lies on the floor (buildCoasterRoad)
  trackLayers(track).forEach((shapes, layer) => {
    const corners: number[] = [];
    const colors: number[] = [];
    for (const { color, corners: spots } of shapes) {
      const c = new Color(color);
      // A fan of triangles from the first corner: fine for shapes without dents. The corners go
      // round in the order that makes the triangles face up, whichever way the shape winds.
      let turn = 0;
      spots.forEach((p, k) => {
        const q = spots[(k + 1) % spots.length];
        turn += p.x * q.y - q.x * p.y;
      });
      for (let k = 1; k + 1 < spots.length; k++) {
        const [p1, p2] = turn > 0 ? [spots[k + 1], spots[k]] : [spots[k], spots[k + 1]];
        for (const p of [spots[0], p1, p2]) {
          corners.push(p.x, 0, p.y);
          colors.push(c.r, c.g, c.b);
        }
      }
    }
    if (corners.length === 0) return;
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(corners, 3));
    shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
    shape.setAttribute('normal', new Float32BufferAttribute(corners.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); // facing up
    const mesh = new Mesh(shape, trackPaint);
    mesh.renderOrder = -9 + layer; // after the floor, and after the layers below it
    mesh.receiveShadow = true; // flat on the floor, so it throws no shadow
    trackOnFloor.add(mesh);
  });
}

function buildBridges(track: Track): void {
  for (const old of bridges.children) (old as Mesh).geometry.dispose();
  bridges.clear();
  if (track.coaster) return;
  const { middle, directions, heights, halfWidth } = track;
  const n = middle.length;
  const edge = new Color(TRACK.colors.edge);
  const asphalt = new Color(TRACK.colors.asphalt);
  const railing = BRIDGE.colors.railing.map((c) => new Color(c));
  const road = new Shapes();
  const rails = new Shapes();
  const sides = new Shapes();
  // (x, y) on the floor at height h, as a corner in the scene.
  const at = (p: { x: number; y: number }, h: number) => [p.x, h, p.y];
  // The spot `side` to the right of middle point i.
  const across = (i: number, side: number) => {
    const m = middle[i % n];
    const d = directions[i % n];
    return { x: m.x - d.dy * side, y: m.y + d.dx * side };
  };
  const passage = halfWidth + BRIDGE.underpass;

  for (const { from, to } of raisedStretches(track)) {
    for (let k = from; k < to; k++) {
      const [i, j] = [k % n, (k + 1) % n];
      const [hi, hj] = [heights[i], heights[j]];
      // The road on top: white edge, asphalt, white edge.
      const lines = [-halfWidth, -halfWidth + TRACK.edgeLine, halfWidth - TRACK.edgeLine, halfWidth];
      for (let l = 0; l < 3; l++) {
        const [s1, s2] = [lines[l], lines[l + 1]];
        road.quad(at(across(i, s1), hi), at(across(j, s1), hj), at(across(j, s2), hj), at(across(i, s2), hi), l === 1 ? asphalt : edge);
      }
      for (const side of [-halfWidth, halfWidth]) {
        // A railing along each edge, red and white in turns.
        const [a, b] = [across(i, side), across(j, side)];
        rails.quad(at(a, hi), at(b, hj), at(b, hj + BRIDGE.railing), at(a, hi + BRIDGE.railing), railing[k % 2]);
        // The side, down to the floor, or down to the underside over a road passing under. Made
        // of short pieces, cut exactly where the opening over that road ends, at its walls.
        const open = (p: Spot) => overRoad(track, p.x, p.y, i, passage);
        const spots = withEdges([...edgeSpots(track, i, side, 2), b], open);
        const h = (p: Spot) => hi + (hj - hi) * fraction(p, a, b);
        for (let s = 0; s + 1 < spots.length; s++) {
          const [p, q] = [spots[s], spots[s + 1]];
          const [hp, hq] = [h(p), h(q)];
          const under = open(mix(p, q)) ? BRIDGE.deck : Infinity; // how far the side reaches down
          sides.quad(at(p, Math.max(0, hp - under)), at(q, Math.max(0, hq - under)), at(q, hq), at(p, hp));
        }
      }
      // The underside, where a road passes under. Elsewhere it's hidden inside the sides.
      if (hi > BRIDGE.deck && hj > BRIDGE.deck) {
        const [a1, a2, b1, b2] = [across(i, -halfWidth), across(i, halfWidth), across(j, -halfWidth), across(j, halfWidth)];
        sides.quad(at(a1, hi - BRIDGE.deck), at(b1, hj - BRIDGE.deck), at(b2, hj - BRIDGE.deck), at(a2, hi - BRIDGE.deck));
      }
    }
  }

  // Walls beside a road where it passes under a bridge, up to the underside of the bridge.
  for (let i = 0; i < n; i++) {
    if (heights[i] > 0 || heights[(i + 1) % n] > 0) continue;
    for (const side of [-passage, passage]) {
      const covered = (p: Spot) => ceilingAt(p.x, p.y) !== null;
      const spots = withEdges([...edgeSpots(track, i, side, 2), across(i + 1, side)], covered);
      for (let s = 0; s + 1 < spots.length; s++) {
        const [p, q] = [spots[s], spots[s + 1]];
        if (!covered(mix(p, q))) continue;
        // Right at the edge of the bridge, the spot just outside takes the height of its neighbor.
        const t1 = ceilingAt(p.x, p.y) ?? ceilingAt(q.x, q.y)!;
        const t2 = ceilingAt(q.x, q.y) ?? t1;
        sides.quad(at(p, 0), at(q, 0), at(q, t2), at(p, t1));
      }
    }
  }

  if (road.corners.length > 0) bridges.add(road.mesh(roadPaint), rails.mesh(railingPaint), sides.mesh(concrete));
}

// The roller coaster (coaster.ts): the road with white edges, red and white railings and the
// checkered start/finish line, a slab COASTER.deck thick under it, and pillars at both edges with a
// beam across under the road. A pillar that would stand on a road below is left out, so roads can
// lie above each other.
function buildCoasterRoad(c: Coaster): void {
  const { points, right, up, halfWidth } = c;
  const m = points.length;
  const edge = new Color(TRACK.colors.edge);
  const asphalt = new Color(TRACK.colors.asphalt);
  const railing = BRIDGE.colors.railing.map((color) => new Color(color));
  const road = new Shapes();
  const rails = new Shapes();
  const under = new Shapes();
  // The spot `side` to the right of point i and `lift` above the road, as a corner in the scene.
  const at = (i: number, side: number, lift = 0) => {
    const [p, r, u] = [points[i % m], right[i % m], up[i % m]];
    return [p.x + r.x * side + u.x * lift, p.y + r.y * side + u.y * lift, p.z + r.z * side + u.z * lift];
  };
  const lines = [-halfWidth, -halfWidth + TRACK.edgeLine, halfWidth - TRACK.edgeLine, halfWidth];
  const deck = -COASTER.deck;
  for (let i = 0; i < m; i++) {
    const j = i + 1;
    for (let l = 0; l < 3; l++) {
      const [s1, s2] = [lines[l], lines[l + 1]];
      road.quad(at(i, s1), at(j, s1), at(j, s2), at(i, s2), l === 1 ? asphalt : edge);
    }
    for (const side of [-halfWidth, halfWidth]) {
      rails.quad(at(i, side), at(j, side), at(j, side, BRIDGE.railing), at(i, side, BRIDGE.railing), railing[i % 2]);
      under.quad(at(i, side, deck), at(j, side, deck), at(j, side), at(i, side));
    }
    under.quad(at(i, -halfWidth, deck), at(j, -halfWidth, deck), at(j, halfWidth, deck), at(i, halfWidth, deck));
  }
  // The start/finish line: a checkered band across the road, two squares deep, just on top of it.
  const across = 8;
  const size = (2 * halfWidth) / across;
  const corner = (s: number, side: number) => {
    const p = spotOnRoad(c, s, side, 0.3);
    return [p.x, p.y, p.z];
  };
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < across; col++) {
      const [f, side] = [(row - 1) * size, -halfWidth + col * size];
      const color = new Color(TRACK.colors.checker[(row + col) % 2]);
      road.quad(corner(f, side), corner(f + size, side), corner(f + size, side + size), corner(f, side + size), color);
    }
  }
  bridges.add(road.mesh(roadPaint), rails.mesh(railingPaint), under.mesh(coasterUnderside));

  // Pillars, from the floor up to a beam under the road, at both edges.
  const { radius, every } = COASTER.pillar;
  const out = halfWidth + radius + 3;
  const beam = 5;
  const posts: { x: number; z: number; height: number }[] = [];
  const beams: Matrix4[] = [];
  // Is there a road lower than `height` within reach of the pillar at (x, z)?
  const onRoadBelow = (x: number, z: number, height: number) =>
    points.some((a, i) => {
      const b = points[(i + 1) % m];
      if (Math.max(a.y, b.y) > height - 1) return false;
      return distToSegment(x, z, a, b) < halfWidth + radius + 2;
    });
  for (let s = every / 2; s < c.lap; s += every) {
    const f = frameAt(c, s);
    const top = f.at.y - COASTER.deck - beam; // the bottom of the beam
    if (top < 8 || f.up.y < 0.5) continue;
    let any = false;
    for (const side of [-out, out]) {
      const x = f.at.x + f.right.x * side;
      const z = f.at.z + f.right.z * side;
      if (onRoadBelow(x, z, top)) continue;
      posts.push({ x, z, height: top + beam });
      any = true;
    }
    if (!any) continue;
    // The beam: a box across the road, turned to lie square under it.
    const look = new Matrix4().lookAt(new Vector3(0, 0, 0), new Vector3(f.right.x, f.right.y, f.right.z), new Vector3(0, 1, 0));
    beams.push(new Matrix4().makeTranslation(f.at.x, top + beam / 2, f.at.z).multiply(look).scale(new Vector3(2 * radius, beam, 2 * out)));
  }
  const pillarShape = new CylinderGeometry(radius, radius, 1, 10).translate(0, 0.5, 0);
  const pillars = new InstancedMesh(pillarShape, coasterSteel, posts.length);
  posts.forEach((p, i) => pillars.setMatrixAt(i, new Matrix4().makeTranslation(p.x, 0, p.z).scale(new Vector3(1, p.height, 1))));
  const beamShape = new BoxGeometry(1, 1, 1);
  const crossBeams = new InstancedMesh(beamShape, coasterSteel, beams.length);
  beams.forEach((b, i) => crossBeams.setMatrixAt(i, b));
  for (const mesh of [pillars, crossBeams]) {
    mesh.castShadow = mesh.receiveShadow = true;
    bridges.add(mesh);
  }
}

// How far (x, z) on the floor is from the line between a and b, seen from above.
function distToSegment(x: number, z: number, a: { x: number; z: number }, b: { x: number; z: number }): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - (a.x + dx * k), z - (a.z + dz * k));
}

// Lay the floor's shapes and its glow on the floor. Only when the floor or the arena changes.
function buildFloor(): void {
  for (const old of floorTop.children as Mesh[]) {
    old.geometry.dispose();
    (old.material as MeshBasicMaterial).dispose();
  }
  floorTop.clear();
  let stencil = 0; // each see-through piece marks the spots it painted with its own number
  const lay = (pieces: FloorPiece[], firstOrder: number, makePaint: (p: MaterialParameters) => Material) =>
    pieces.forEach((piece, i) => {
      if (piece.colors.length === 0) return;
      const once: MaterialParameters = piece.once
        ? { stencilWrite: true, stencilRef: ++stencil, stencilFunc: NotEqualStencilFunc, stencilZPass: ReplaceStencilOp }
        : {};
      const mesh = new Mesh(flatShape(piece), makePaint({ ...floorBlend, ...once }));
      mesh.renderOrder = firstOrder + i;
      mesh.receiveShadow = true;
      floorTop.add(mesh);
    });
  lay(drawFloor(ARENA.width, ARENA.height), -2000, (p) => new MeshLambertMaterial(p));
  glowPaints = [];
  lay(drawFloorGlow(ARENA.width, ARENA.height), -1000, (p) => {
    const paint = new MeshBasicMaterial(p);
    glowPaints.push(paint);
    return paint;
  });
  if (stencil > 255) console.warn(`floor: ${stencil} see-through pieces, only 255 can be told apart`);
}

// How the floor's shapes are painted: on top of what's there, see-through where their colors are,
// without checking what's in front (see trackPaint). Not "transparent" for three.js, which would
// draw them after everything else.
const floorBlend: MaterialParameters = {
  vertexColors: true,
  blending: CustomBlending,
  blendSrc: SrcAlphaFactor,
  blendDst: OneMinusSrcAlphaFactor,
  depthTest: false,
  depthWrite: false,
};

// A piece of a floor drawing as a 3D shape lying on the floor, its triangles facing up.
const colorCache = new Map<string, { color: Color; opacity: number }>();
function flatShape(piece: FloorPiece): BufferGeometry {
  const { xy, alpha, colors } = piece;
  const corners: number[] = [];
  const shades: number[] = [];
  colors.forEach((css, t) => {
    let c = colorCache.get(css);
    if (!c) colorCache.set(css, (c = cssColor(css)));
    const [a, b, d] = [t * 3, t * 3 + 1, t * 3 + 2];
    // Corners going round one way face up in the scene, the other way down.
    const up = (xy[2 * b] - xy[2 * a]) * (xy[2 * d + 1] - xy[2 * a + 1]) - (xy[2 * b + 1] - xy[2 * a + 1]) * (xy[2 * d] - xy[2 * a]) < 0;
    for (const k of up ? [a, b, d] : [a, d, b]) {
      corners.push(xy[2 * k], 0, xy[2 * k + 1]);
      shades.push(c.color.r, c.color.g, c.color.b, c.opacity * alpha[k]);
    }
  });
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(corners, 3));
  shape.setAttribute('color', new Float32BufferAttribute(shades, 4));
  shape.setAttribute('normal', new Float32BufferAttribute(corners.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); // facing up
  return shape;
}

function updateSkidMarks(): void {
  const all = skidMarks();
  const n = Math.min(all.length, MAX_MARKS);
  const half = SKID_MARKS.width / 2;
  const lift = 0.3; // just above the floor, so the floor doesn't flicker through
  for (let i = 0; i < n; i++) {
    const m = all[i];
    const length = Math.hypot(m.x2 - m.x1, m.y2 - m.y1) || 1;
    const sx = (-(m.y2 - m.y1) / length) * half; // half the mark's width, across it
    const sy = ((m.x2 - m.x1) / length) * half;
    const [z1, z2] = [m.z1 + lift, m.z2 + lift]; // on the floor, or on a ramp or a bridge
    markCorners.set(
      [m.x1 - sx, z1, m.y1 - sy, m.x1 + sx, z1, m.y1 + sy, m.x2 + sx, z2, m.y2 + sy, m.x2 - sx, z2, m.y2 - sy],
      i * 12,
    );
    const shade = markPaint.opacity * Math.max(0, 1 - m.age / SKID_MARKS.fadeTime);
    for (let c = 0; c < 4; c++) markShades.set([1, 1, 1, shade], i * 16 + c * 4);
  }
  markShape.setDrawRange(0, n * 6);
  markShape.attributes.position.needsUpdate = true;
  markShape.attributes.color.needsUpdate = true;
}

export function resizeScene(): void {
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.setSize(VIEW.width, VIEW.height);
}

export function renderScene(players: readonly Player[]): void {
  const track = getTrack();
  if (track !== builtFor) build(track);
  const floor = currentFloor();
  if (floor !== paintedFloor) {
    buildFloor();
    paintedFloor = floor;
  }
  const lit = `${timeOfDay} ${floor} ${ARENA.width} ${ARENA.height}`;
  if (lit !== litFor) {
    light();
    litFor = lit;
  }
  const pulse = floorPulse(performance.now() / 1000);
  for (const paint of glowPaints) paint.color.setScalar(pulse);
  updateSkidMarks();

  // Each player keeps the same car from race to race; cars of players not racing are hidden.
  for (const car of cars.values()) car.visible = false;
  for (const p of players) {
    let car = cars.get(p.config);
    if (!car) {
      car = buildCar(p.config);
      cars.set(p.config, car);
      scene.add(car);
    }
    car.visible = true;
    placeCar(car, p);
    setHeadlights(car, TIMES_OF_DAY[timeOfDay].headlights);
  }

  // One camera fills the screen, or with a split screen, two cameras each fill half of it. The
  // line between the halves is the page's color. Riding along with a car, there's sky around the
  // arena; looking at the whole arena, the page's color.
  const parts = screenParts(players.length);
  const split = parts.length > 1;
  renderer.shadowMap.needsUpdate = true;
  renderer.setScissorTest(false);
  if (split) {
    renderer.setClearColor(COLORS.background);
    renderer.clear();
  }
  skyThings.visible = ridesAlong(currentCamera());
  renderer.setClearColor(COLORS.background);
  renderer.setScissorTest(split);
  for (const part of parts) {
    renderer.setViewport(part.x, 0, part.width, VIEW.height);
    renderer.setScissor(part.x, 0, part.width, VIEW.height);
    skyThings.position.copy(part.camera.position).setY(0);
    renderer.render(scene, part.camera);
  }
}

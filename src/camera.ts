// The cameras the 3D scene is seen through: one looking at the whole arena, aimed and zoomed so the
// floor fills the window, or one riding along with each car. Riding along with two cars, the screen
// is split: player 1's car on the left half, player 2's on the right.
// In the scene, a spot (x, y) on the floor is (x, 0, y), and height above the floor is the y axis.
import { type Camera, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three';
import { carLayer } from './cars';
import { ARENA, ARENA_MIN, BRIDGE, CAMERA, CAMERAS, type CameraName, PIXELS_PER_UNIT, SCENE, SPLIT_SCREEN, VIEW } from './config';
import type { Player } from './player';
import { type Coaster, frameAt, spotOnRoad } from './coaster';
import { ceilingAt, getTrack, trackSize } from './track';

type View = (typeof CAMERAS)[CameraName];
type RideAlong = Extract<View, { behind: number }>;

// Where the floor sits on screen.
const FLOOR_TOP = 110; // room for the HUD above
// Room on each side. The buttons that were on the left are gone (step 30), but keep this number:
// a narrower margin would make the arena wider, and records are saved per arena size.
const FLOOR_SIDE = 60;
const FLOOR_BOTTOM = 64; // room for the front of the floor and the debug line below

// The arena's height is worked out as if the floor took up only 80% of its depth on screen,
// like the tilted view before three.js (step 17 in docs/decisions.md). Keep this number:
// records are saved per arena size, so changing it would lose every best time.
const ARENA_SQUASH = 0.8;

let roomW = 1;
let roomH = 1;
let name: CameraName = CAMERA;
const flat = new OrthographicCamera();
const deep = new PerspectiveCamera();
// The overviews see every car's driver and windshield, which cars.ts puts on layers of their own.
flat.layers.enableAll();
deep.layers.enableAll();

// A camera riding along with one car: the car, which way the camera looks (it lags behind the
// car's turns), and how high above the car it rides (lower under a bridge). The first one rides
// with player 1's car, the second with player 2's.
interface Rider {
  camera: PerspectiveCamera;
  car: Player | null;
  heading: number;
  height: number;
}
const riders: Rider[] = [0, 1].map(() => ({ camera: new PerspectiveCamera(), car: null, heading: 0, height: 0 }));

export function setCamera(next: CameraName): void {
  name = next;
  for (const rider of riders) rider.car = null; // the next followCars() starts right behind each car instead of swinging round
  aim();
}

// The current view's settings, for drawing things that look different in each view.
export function currentCamera(): View {
  return CAMERAS[name];
}

// Does this view ride along with a car, rather than look at the whole arena?
export function ridesAlong(view: View): view is RideAlong {
  return 'behind' in view;
}

// A part of the screen and the camera that fills it. x and width are in screen pixels.
export interface ScreenPart {
  camera: Camera;
  x: number;
  width: number;
}

// Where the scene goes on screen, with this many cars in the game. Looking at the whole arena, or
// riding along with one car, one camera fills the screen. Riding along with two cars, each gets
// half, with a line SPLIT_SCREEN.gap pixels wide between them.
export function screenParts(cars: number): ScreenPart[] {
  const view = CAMERAS[name];
  if (!ridesAlong(view)) return [{ camera: view.fov > 0 ? deep : flat, x: 0, width: VIEW.width }];
  if (cars < 2) return [{ camera: riders[0].camera, x: 0, width: VIEW.width }];
  const half = Math.max(1, Math.floor((VIEW.width - SPLIT_SCREEN.gap) / 2));
  return [
    { camera: riders[0].camera, x: 0, width: half },
    { camera: riders[1].camera, x: VIEW.width - half, width: half },
  ];
}

// Once per frame: put each riding-along camera behind its car. dt = seconds since the last frame.
export function followCars(cars: readonly Player[], dt: number): void {
  const view = CAMERAS[name];
  if (!ridesAlong(view)) return;
  screenParts(cars.length).forEach((part, i) => {
    if (cars[i]) follow(riders[i], cars[i], view, part.width / VIEW.height, dt);
  });
}

function follow(rider: Rider, car: Player, view: RideAlong, aspect: number, dt: number): void {
  const camera = rider.camera;
  camera.fov = view.fov;
  camera.aspect = aspect;
  camera.near = 1;
  camera.far = 3 * Math.hypot(ARENA.width, ARENA.height);
  camera.updateProjectionMatrix();
  // Sitting in the car, the camera doesn't see the car's own driver and windshield: they would block the view.
  camera.layers.enableAll();
  if (view.inside) camera.layers.disable(carLayer(car.config));
  const coaster = getTrack().coaster;
  if (coaster) {
    followOnCoaster(rider, car, coaster, view, dt);
    return;
  }
  // A new car (a new race, or a new view) gets the camera straight behind it; after that the
  // camera turns toward where the car's nose points, taking about `swing` seconds to catch up.
  const fresh = car !== rider.car;
  if (fresh || view.swing <= 0) rider.heading = car.angle;
  else {
    const off = Math.atan2(Math.sin(car.angle - rider.heading), Math.cos(car.angle - rider.heading));
    rider.heading += off * (1 - Math.exp(-dt / view.swing));
  }
  rider.car = car;
  const dx = Math.cos(rider.heading);
  const dy = Math.sin(rider.heading);
  // Driving on the floor toward a bridge, under it or away from it, the camera ducks, so it stays
  // under the bridge instead of ending up inside it: BRIDGE.cameraGap below the lowest part of any
  // bridge above the line from the camera to the spot it looks at.
  let height = view.height;
  if (!car.raised) {
    for (let s = 0; s <= 8; s++) {
      const k = -view.behind + (s / 8) * (view.behind + view.lookAhead);
      const ceiling = ceilingAt(car.x + dx * k, car.y + dy * k);
      if (ceiling !== null) height = Math.min(height, Math.max(1, ceiling - BRIDGE.cameraGap));
    }
  }
  rider.height = fresh ? height : rider.height + (height - rider.height) * (1 - Math.exp(-dt / BRIDGE.duckTime));
  // On a ramp or a bridge, the camera rises with the car.
  camera.position.set(car.x - dx * view.behind, car.z + rider.height, car.y - dy * view.behind);
  camera.up.set(0, 1, 0);
  camera.lookAt(car.x + dx * view.lookAhead, car.z, car.y + dy * view.lookAhead);
}

// On a roller coaster the camera rides along the road behind the car, bending with it: up and down
// the slopes, round the spiral, and (later) through a loop, with the road's up as its up. Its
// `heading` here is the angle between the car's nose and the road, which it follows like the
// car's turns on the floor.
function followOnCoaster(rider: Rider, car: Player, coaster: Coaster, view: RideAlong, dt: number): void {
  const off = car.noseToRoad;
  if (car !== rider.car || view.swing <= 0) rider.heading = off;
  else rider.heading += (off - rider.heading) * (1 - Math.exp(-dt / view.swing));
  rider.car = car;
  const cos = Math.cos(rider.heading);
  const sin = Math.sin(rider.heading);
  const eye = spotOnRoad(coaster, car.s - view.behind * cos, car.side - view.behind * sin, view.height);
  // It looks the way the road runs halfway between it and the car, and down at the road as on the
  // floor: on a straight it sees the car and the road ahead as on any track, over the top of a hill
  // it sees the sky until the car tips over the edge, and in a loop it keeps the car in sight.
  const road = frameAt(coaster, car.s - (view.behind * cos) / 2);
  const reach = view.behind + view.lookAhead;
  const look = (k: 'x' | 'y' | 'z') => eye[k] + (road.forward[k] * cos + road.right[k] * sin) * reach - road.up[k] * view.height;
  const target = { x: look('x'), y: look('y'), z: look('z') };
  const up = road.up;
  const camera = rider.camera;
  camera.position.set(eye.x, eye.y, eye.z);
  camera.up.set(up.x, up.y, up.z);
  camera.lookAt(target.x, target.y, target.z);
}

// Fit the screen to a new window size and grow or shrink the arena to fill it. A big track (TRACKS:
// size) makes the arena that many times wider and higher; 2D and 3D then zoom out to show it all.
export function fitToScreen(width: number, height: number): void {
  VIEW.width = width;
  VIEW.height = height;
  roomW = Math.max(1, width - 2 * FLOOR_SIDE);
  roomH = Math.max(1, height - FLOOR_TOP - FLOOR_BOTTOM);
  const size = trackSize();
  ARENA.width = Math.round(size * Math.max(ARENA_MIN.width, Math.floor(roomW / PIXELS_PER_UNIT)));
  ARENA.height = Math.round(size * Math.max(ARENA_MIN.height, Math.floor(roomH / (PIXELS_PER_UNIT * ARENA_SQUASH))));
  aim();
}

// Point the camera at the middle of the floor, then zoom until the floor (with its front side)
// just fits between the HUD and the bottom of the window, and center it there.
function aim(): void {
  const view = CAMERAS[name];
  if (ridesAlong(view)) return; // followCars() aims them, every frame
  const { tilt, fov } = view;
  const W = ARENA.width;
  const H = ARENA.height;
  const T = SCENE.floorThickness;
  const middle = new Vector3(W / 2, 0, H / 2);
  const t = (tilt * Math.PI) / 180;
  const back = new Vector3(0, Math.cos(t), Math.sin(t)); // from the middle of the floor toward the camera
  const up = new Vector3(0, Math.sin(t), -Math.cos(t)); // the camera's "up": toward the far edge
  const mustFit = [
    [0, 0, 0],
    [W, 0, 0],
    [0, 0, H],
    [W, 0, H],
    [0, -T, H],
    [W, -T, H],
  ].map(([x, y, z]) => new Vector3(x, y, z));
  const roomX = VIEW.width / 2;
  const roomY = FLOOR_TOP + roomH / 2;
  const reach = Math.hypot(W, H);

  // Where each point lands, in the camera's own directions (x right, y up, z toward the camera).
  const seen = (camera: Camera, distance: number) => {
    camera.position.copy(middle).addScaledVector(back, distance);
    camera.up.copy(up);
    camera.lookAt(middle);
    camera.updateMatrixWorld();
    return mustFit.map((p) => p.clone().applyMatrix4(camera.matrixWorldInverse));
  };
  const box = (points: { x: number; y: number }[]) => {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return { width: x1 - x0, height: y1 - y0, x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  };

  if (fov <= 0) {
    // No perspective: zoom = screen pixels per world unit.
    const distance = 2 * reach;
    const b = box(seen(flat, distance));
    const zoom = Math.min(roomW / b.width, roomH / b.height);
    flat.left = b.x - roomX / zoom;
    flat.right = flat.left + VIEW.width / zoom;
    flat.top = b.y + roomY / zoom;
    flat.bottom = flat.top - VIEW.height / zoom;
    flat.near = 1;
    flat.far = distance + reach;
    flat.updateProjectionMatrix();
    return;
  }

  // Perspective: move the camera back until the floor fits, then shift the picture to center it.
  deep.fov = fov;
  deep.aspect = VIEW.width / VIEW.height;
  deep.clearViewOffset();
  const focal = VIEW.height / 2 / Math.tan((fov * Math.PI) / 360); // pixels per unit at distance 1
  const onScreen = (distance: number) => box(seen(deep, distance).map((p) => ({ x: (focal * p.x) / -p.z, y: (focal * p.y) / -p.z })));
  let near = reach * 0.1;
  let far = reach * 100;
  for (let i = 0; i < 40; i++) {
    const mid = (near + far) / 2;
    const b = onScreen(mid);
    if (b.width > roomW || b.height > roomH) near = mid;
    else far = mid;
  }
  const b = onScreen(far);
  // Everything to see lies within reach / 2 of the middle (plus the slab and what stands on the
  // floor, far less than reach / 10). The closer near is to that, the finer the depth steps: with
  // near at 1, far away they grew to almost a world unit, and the slab's sides flickered through
  // the floor in stripes.
  deep.near = Math.max(1, far - 0.6 * reach);
  deep.far = far + reach;
  deep.setViewOffset(VIEW.width, VIEW.height, VIEW.width / 2 + b.x - roomX, VIEW.height / 2 - b.y - roomY, VIEW.width, VIEW.height);
  deep.updateProjectionMatrix();
}

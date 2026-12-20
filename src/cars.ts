// The race cars in 3D: a body in the player's color with the same outline as before (square at the
// back, pointy at the front), four wheels, a racing stripe, a windshield, and the driver's helmet.
// Sizes come from CAR in config.ts, in world units.
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  Shape,
  SphereGeometry,
  SpotLight,
  Vector3,
} from 'three';
import { CAR, PLAYERS, type PlayerConfig, TURBO } from './config';
import { cssColor } from './cssColor';
import type { Player } from './player';
import { carsCanDrive } from './race';

const BEVEL = 1.5; // the body's edges are rounded off this much
const HEADLIGHT_LIFT = 30; // the headlights' cone starts this high above the front of the car

// The parts of each car that move on their own, for placeCar().
interface MovingParts {
  frontWheels: Mesh[];
  leaning: Group;
  sparks: Mesh[]; // TURBO.sparks at each back wheel, while the drift charges a turbo
  sparkPaint: MeshBasicMaterial;
  flame: Group; // out of the back of the car during the turbo
  flamePaint: MeshBasicMaterial;
  tailLights: Mesh[];
  tailPaint: MeshBasicMaterial;
  headlight: SpotLight;
  lampPaint: MeshBasicMaterial;
}
const movingParts = new WeakMap<Group, MovingParts>();

// The turbo's colors (TURBO.levels), turned into three.js colors once.
const turboColors = TURBO.levels.map((l) => cssColor(l.color).color);
const tailOff = cssColor(CAR.tailLights.off).color;
const tailOn = cssColor(CAR.tailLights.on).color;
const lampOff = cssColor(CAR.headlights.lampOff).color;
const lampOn = cssColor(CAR.headlights.lampOn).color;

// A car pointing along the scene's x axis, standing on the floor.
export function buildCar(config: PlayerConfig): Group {
  const car = new Group();
  const L = CAR.length / 2;
  const W = CAR.width / 2;
  const top = CAR.rideHeight + CAR.height;
  // Everything but the wheels leans on the springs (placeCar), tipping round the middle of the
  // car on the floor.
  const leaning = new Group();
  car.add(leaning);

  // The body: its outline seen from above, pulled up into a slab. The outline is drawn a bevel
  // smaller all round, because the rounded edges grow it back to full size.
  const l = L - BEVEL;
  const w = W - BEVEL;
  const outline = new Shape();
  outline.moveTo(-l, -w);
  outline.lineTo(l - 10, -w);
  outline.lineTo(l, -w * 0.5);
  outline.lineTo(l, w * 0.5);
  outline.lineTo(l - 10, w);
  outline.lineTo(-l, w);
  outline.closePath();
  const bodyShape = new ExtrudeGeometry(outline, {
    depth: CAR.height - 2 * BEVEL,
    bevelEnabled: true,
    bevelThickness: BEVEL,
    bevelSize: BEVEL,
    bevelSegments: 2,
  });
  bodyShape.rotateX(-Math.PI / 2); // the slab was pulled up along z; stand it on the floor instead
  bodyShape.translate(0, CAR.rideHeight + BEVEL, 0);
  const body = new Mesh(bodyShape, new MeshPhongMaterial({ color: config.color, shininess: 60, specular: 0x333333 }));
  leaning.add(body);

  // Four wheels, poking out a little at the sides. The front ones turn with the steering (placeCar).
  const { radius, width } = CAR.wheel;
  const wheelShape = new CylinderGeometry(radius, radius, width, 18);
  wheelShape.rotateX(Math.PI / 2); // axle across the car
  const rubber = new MeshLambertMaterial({ color: CAR.colors.wheels });
  const frontWheels: Mesh[] = [];
  for (const forward of [-L * CAR.axles.back, L * CAR.axles.front]) {
    for (const side of [-W, W]) {
      const wheel = new Mesh(wheelShape, rubber);
      wheel.position.set(forward, radius, side);
      car.add(wheel);
      if (forward > 0) frontWheels.push(wheel);
    }
  }

  // Racing stripe down the middle, and the windshield in front of the driver.
  const stripePaint = cssColor(CAR.colors.stripe);
  const stripe = new Mesh(
    new BoxGeometry(CAR.length - 4, 0.4, 6),
    new MeshLambertMaterial({ color: stripePaint.color, transparent: stripePaint.opacity < 1, opacity: stripePaint.opacity }),
  );
  stripe.position.set(0, top + 0.2, 0);
  leaning.add(stripe);

  const glass = cssColor(CAR.colors.windshield);
  const windshield = new Mesh(
    new BoxGeometry(8, 5, CAR.width - 8),
    new MeshPhongMaterial({ color: glass.color, transparent: glass.opacity < 1, opacity: glass.opacity, shininess: 90 }),
  );
  windshield.position.set(L * 0.4, top + 2.5, 0);
  leaning.add(windshield);

  // The driver sits a bit behind the middle: a round helmet, half sunk into the car, with a dark
  // visor on the front. The visor is a slice of a slightly bigger ball, from the eyes to the chin
  // and a third of the way round.
  const r = (CAR.width * CAR.helmetSize) / 2;
  const driver = new Group();
  const helmet = new Mesh(
    new SphereGeometry(r, 18, 12),
    new MeshPhongMaterial({ color: CAR.colors.helmet, shininess: 80, specular: 0x444444 }),
  );
  const visor = new Mesh(
    new SphereGeometry(r * 1.04, 18, 4, Math.PI - 1, 2, 1, 0.65), // phi = π faces the car's front
    new MeshPhongMaterial({ color: CAR.colors.visor, shininess: 100, specular: 0x666666 }),
  );
  driver.add(helmet, visor);
  driver.position.set(-L * 0.2, top + r * 0.5, 0);
  leaning.add(driver);

  car.traverse((part) => (part.castShadow = part.receiveShadow = true));

  // Sparks and flame glow by themselves: no shading, no shadows. They're added after the shadows
  // are switched on for the rest of the car, so they throw none.
  const sparkPaint = new MeshBasicMaterial({ color: turboColors[0] });
  const sparkShape = new BoxGeometry(3, 3, 3);
  const sparks: Mesh[] = [];
  for (let i = 0; i < 2 * TURBO.sparks; i++) {
    const spark = new Mesh(sparkShape, sparkPaint);
    spark.visible = false;
    car.add(spark);
    sparks.push(spark);
  }
  const flamePaint = new MeshBasicMaterial({ color: turboColors[0], transparent: true, opacity: 0.85 });
  const { length, width: flameWidth } = TURBO.flame;
  const flameShape = new ConeGeometry(flameWidth, length, 12);
  flameShape.rotateZ(Math.PI / 2); // the tip points backward, along -x
  flameShape.translate(-length / 2, 0, 0); // the wide end at the car's back
  const core = new Mesh(flameShape, new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
  core.scale.set(0.5, 0.5, 0.5); // a white-hot middle
  const flame = new Group();
  flame.add(new Mesh(flameShape, flamePaint), core);
  flame.position.set(-L, CAR.rideHeight + CAR.height / 2, 0);
  flame.visible = false;
  leaning.add(flame);

  // Tail lights: two red boxes poking out of the back of the body, glowing by themselves like the
  // sparks (no shading, no shadows). placeCar() makes them bright while braking.
  const { width: tw, height: th, fromSide } = CAR.tailLights;
  const tailPaint = new MeshBasicMaterial({ color: tailOff });
  const tailShape = new BoxGeometry(4, th, tw); // half inside the body, half poking out of the back
  const tailLights: Mesh[] = [];
  for (const side of [-1, 1]) {
    const light = new Mesh(tailShape, tailPaint);
    light.position.set(-L, CAR.rideHeight + CAR.height / 2 + 1, side * (W - fromSide - tw / 2));
    leaning.add(light);
    tailLights.push(light);
  }

  // Headlights: two lamps on the front, glowing by themselves, and one cone of light for both
  // (half as many lights for the graphics card to work out). The cone starts HEADLIGHT_LIFT above
  // the front, so it meets the road at a steeper angle and lights a pool there instead of a thin
  // line. It throws no shadows. Switched on with setHeadlights().
  const lampPaint = new MeshBasicMaterial({ color: lampOff });
  const lampShape = new BoxGeometry(2, 2.5, 5);
  for (const side of [-1, 1]) {
    const lamp = new Mesh(lampShape, lampPaint);
    lamp.position.set(L - 9, CAR.rideHeight + CAR.height / 2 + 1, side * (W * 0.5 - 1)); // on the slanted nose
    leaning.add(lamp);
  }
  const { color, reach, spread, softEdge } = CAR.headlights;
  const headlight = new SpotLight(color, 0, reach, (spread * Math.PI) / 180, softEdge, 0);
  headlight.position.set(L - 6, HEADLIGHT_LIFT, 0);
  headlight.target.position.set(L + reach / 3, 0, 0);
  headlight.visible = false;
  car.add(headlight, headlight.target);

  // The driver and the windshield go on a layer of their own, so the camera in the driver's seat
  // can leave them out (camera.ts) while every other camera still sees them.
  for (const part of [windshield, helmet, visor]) part.layers.set(carLayer(config));
  movingParts.set(car, { frontWheels, leaning, sparks, sparkPaint, flame, flamePaint, tailLights, tailPaint, headlight, lampPaint });
  // Turn first, then tip the nose up or down, then tip sideways (see placeCar).
  car.rotation.order = 'YZX';
  return car;
}

const standing = new Matrix4(); // how a car on the coaster stands (placeCar)

// The layer of this player's driver and windshield: 1 for player 1, 2 for player 2. Layer 0 has
// everything else.
export function carLayer(config: PlayerConfig): number {
  return 1 + Math.max(0, PLAYERS.indexOf(config));
}

// Move the car to where the player is now, point its front wheels where it steers, and lean its body.
// On a ramp the whole car tips with the road: nose up going uphill, and sideways when the road
// slopes down to one side of the car.
// On a roller coaster the car stands on the road however the road lies (Player.pose).
export function placeCar(car: Group, p: Player): void {
  car.position.set(p.x, p.z, p.y);
  if (p.pose) {
    const { forward: f, up: u, right: r } = p.pose;
    car.quaternion.setFromRotationMatrix(standing.makeBasis(new Vector3(f.x, f.y, f.z), new Vector3(u.x, u.y, u.z), new Vector3(r.x, r.y, r.z)));
  } else {
    car.rotation.y = -p.angle; // turning toward +y on the floor is turning the other way round the scene's up axis
    const cos = Math.cos(p.angle);
    const sin = Math.sin(p.angle);
    car.rotation.z = Math.atan(p.slope.x * cos + p.slope.y * sin); // the road climbs this much toward the nose
    car.rotation.x = -Math.atan(-p.slope.x * sin + p.slope.y * cos); // and this much toward the car's right side
  }
  const parts = movingParts.get(car);
  if (!parts) return;
  const steer = -p.wheelTurn * ((CAR.steer.angle * Math.PI) / 180); // the same way round as the car itself
  for (const wheel of parts.frontWheels) wheel.rotation.y = steer;
  parts.leaning.rotation.x = (p.roll * Math.PI) / 180; // the car's right side (+z) goes down
  parts.leaning.rotation.z = (-p.dip * Math.PI) / 180; // the nose (+x) goes down
  showTurbo(parts, p);
  const braking = carsCanDrive() && p.braking;
  parts.tailPaint.color.copy(braking ? tailOn : tailOff);
  const size = braking ? CAR.tailLights.grow : 1;
  for (const light of parts.tailLights) light.scale.set(1, size, size);
}

// Sparks from the back wheels while the drift charges a turbo, and a flickering flame while it runs,
// in the turbo's color. They hop about at random every frame. Hidden while the cars stand still
// (countdown, pause, race over).
function showTurbo(parts: MovingParts, p: Player): void {
  const driving = carsCanDrive();
  const level = p.driftLevel();
  const sparking = driving && level >= 0;
  if (sparking) parts.sparkPaint.color.copy(turboColors[level]);
  const back = -(CAR.length / 2) * CAR.axles.back;
  parts.sparks.forEach((spark, i) => {
    spark.visible = sparking;
    if (!sparking) return;
    const side = (i % 2 === 0 ? -1 : 1) * (CAR.width / 2);
    spark.position.set(back - CAR.wheel.radius - Math.random() * 14, 1 + Math.random() * 8, side + (Math.random() - 0.5) * 8);
  });
  const firing = driving && p.turbo > 0;
  parts.flame.visible = firing;
  if (!firing) return;
  parts.flamePaint.color.copy(turboColors[p.turboLevel]);
  const fading = Math.min(1, p.turbo / 0.3); // the flame shrinks away in the turbo's last moments
  const flicker = 0.7 + 0.3 * Math.random();
  parts.flame.scale.set(flicker * fading, 0.6 + 0.4 * fading, 0.6 + 0.4 * fading);
}


// Switch the car's headlights on or off (TIMES_OF_DAY: headlights). The middle of the pool of light,
// a third of the way to its reach, gets CAR.headlights.brightness times the light of the sun at noon.
export function setHeadlights(car: Group, on: boolean): void {
  const parts = movingParts.get(car);
  if (!parts) return;
  parts.headlight.visible = on;
  parts.lampPaint.color.copy(on ? lampOn : lampOff);
  if (!on) return;
  const { brightness, reach } = CAR.headlights;
  const ahead = reach / 3;
  const away = Math.hypot(ahead, HEADLIGHT_LIFT);
  // How three.js weakens a light with distance: with decay 0, not at all until it's smoothed away
  // to nothing near `reach`. (With the usual decay the road right in front of the car turned white.)
  const fade = (1 - (away / reach) ** 4) ** 2;
  const facing = HEADLIGHT_LIFT / away; // the light meets the road at a slant
  parts.headlight.intensity = (Math.PI * brightness) / (fade * facing);
}

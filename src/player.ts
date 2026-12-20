import {
  ARENA,
  BARRIER,
  BRAKE_SPEED,
  BRIDGE,
  CAR,
  COASTER,
  type Controls,
  DRIFT,
  OFF_TRACK_SPEED,
  PLAYER_GRIP,
  PLAYER_RADIUS,
  PLAYER_SPEED,
  type PlayerConfig,
  SKID_MARKS,
  STEERING,
  TURBO,
  TURN_SPEED,
  WRONG_WAY,
} from './config';
import { add, bendBetween, type Coaster, cross, frameAt, scale, type Vec, wrap } from './coaster';
import { isDown } from './input';
import { addSkidMark } from './skidmarks';
import { followRoad, getTrack, lapPosition, onTrack, type RoadSpot, startSpot, type Track, WALL_POST } from './track';

type Spot = { x: number; y: number; z: number };
type Spot2D = { x: number; y: number };

export interface PlayerOptions {
  lane?: number; // where across the start line to start, instead of the player's own lane
  controls?: Controls[]; // key sets that steer this car, instead of just the player's own
}

export class Player {
  x = 0;
  y = 0;
  angle: number; // which way the car points, in radians: 0 = right, PI / 2 = down
  vx = 0;
  vy = 0;
  radius = PLAYER_RADIUS;
  bouncing = 0; // seconds left sliding after crashing into a wall, before the car drives again
  // On a ramp or a bridge (a road lifted off the floor), between its railings. Otherwise on the floor,
  // maybe under a bridge.
  raised = false;
  z = 0; // how high the car is above the floor
  slope = { x: 0, y: 0 }; // which way the road under the car climbs, and how steeply (RoadSpot in track.ts)
  // How far the steering wheel is turned: -1 = full lock left, 1 = full lock right. It follows the
  // steering keys, taking STEERING.time from straight to full lock.
  steering = 0;
  // Which way the 3D car's front wheels point (cars.ts), on the same scale. It follows the steering
  // wheel, swinging over in about CAR.steer.time.
  wheelTurn = 0;
  // How far the 3D car's body leans on its springs, in degrees (cars.ts, CAR.lean): `roll` toward
  // the car's right side (out of a left turn), `dip` with the nose down (below 0 = nose up).
  roll = 0;
  dip = 0;
  private rollSpeed = 0; // degrees per second
  private dipSpeed = 0;
  // Stretches of track driven through in order (see race.ts). Cars start just behind the
  // start/finish line, so crossing it for the first time brings this to 0: the first lap begins.
  sectorsPassed = -1;
  // Seconds the car has pointed the wrong way round the track without a break (WRONG_WAY).
  wrongWay = 0;
  // The turbo (TURBO): seconds of real sliding in the drift going on now, and seconds left of the
  // turbo fired at the end of the last one, with which of TURBO.levels it is.
  driftCharge = 0;
  turbo = 0;
  turboLevel = 0;
  private wasDrifting = false;
  private lastWheels: [Spot, Spot] | null = null; // where the back wheels were, while leaving skid marks
  // The car's own road: the middle point of the track it's at, followed step by step (followRoad in
  // track.ts), on the track it was found on. Where a track crosses itself, that keeps a car under
  // the bridge from counting as on it, and the other way round.
  private along = -1;
  private followed: Track | null = null;
  private road: RoadSpot | null = null; // where the car was on it, after its last step
  // Right after driving onto a ramp off-centre: how much further out than usual the railings let
  // the car, shrinking to 0 at BRIDGE.squeeze, so the car slides toward the middle instead of jumping.
  private railSlack = 0;
  readonly controls: Controls[]; // any of these key sets steers the car
  // On a roller coaster (coaster.ts) the car drives along its road instead of across the floor:
  // `s` along the lap from the start/finish line, `side` to the right of the middle. Its angle and
  // speed (angle, vx, vy) are on the road unrolled flat, where the road runs in the direction
  // `roadTurned`: that turns as the road bends left or right, so a car that doesn't steer follows
  // the road. x, y and z then say where the car is in the arena, and `pose` how it stands there.
  s = 0;
  side = 0;
  private roadTurned = 0;
  coasterSpeed = PLAYER_SPEED; // how fast the car goes, with the slopes (COASTER)
  pose: { forward: Vec; up: Vec; right: Vec } | null = null; // in the scene's directions (y up)
  private onCoaster: Coaster | null = null;

  constructor(
    public config: PlayerConfig,
    options: PlayerOptions = {},
  ) {
    this.controls = options.controls ?? [config.controls];
    const coaster = getTrack().coaster;
    if (coaster) {
      // Just behind the start/finish line, like on the other tracks.
      const lane = options.lane ?? config.lane;
      this.s = wrap(-(CAR.length / 2 + 10), coaster.lap);
      this.side = (lane - 0.5) * 2 * coaster.halfWidth;
      this.roadTurned = this.angle = frameAt(coaster, this.s).turned;
      this.raised = true;
      this.placeOnCoaster();
      return;
    }
    const spot = startSpot(options.lane ?? config.lane);
    this.x = spot.x;
    this.y = spot.y;
    this.angle = spot.angle;
    this.findRoad();
  }

  // How far round the track the car is: 0 at the start/finish line, going up to just under 1.
  lapPosition(): number {
    if (this.onCoaster) return this.s / this.onCoaster.lap;
    return this.road ? lapPosition(this.road) : 0;
  }

  // The angle between the car's nose and the coaster's road, to the right (camera.ts).
  get noseToRoad(): number {
    return this.angle - this.roadTurned;
  }

  // Which way the car points, seen from above (like `angle` on a track on the floor).
  get heading(): number {
    return this.pose ? Math.atan2(this.pose.forward.z, this.pose.forward.x) : this.angle;
  }

  // Put the car where it is on the coaster's road: x, y, z and pose. When the arena changed size,
  // the road with it, the car keeps the same share of the way round and its angle to the road.
  placeOnCoaster(): void {
    const coaster = getTrack().coaster;
    if (!coaster) return;
    const old = this.onCoaster;
    if (old && old !== coaster) {
      this.s = (this.s / old.lap) * coaster.lap;
      const turn = frameAt(coaster, this.s).turned - this.roadTurned;
      [this.vx, this.vy] = turnArrow(this.vx, this.vy, turn);
      this.roadTurned += turn;
      this.angle += turn;
    }
    this.onCoaster = coaster;
    const road = frameAt(coaster, this.s);
    const at = add(road.at, scale(road.right, this.side));
    this.x = at.x;
    this.y = at.z;
    this.z = at.y;
    const off = this.angle - this.roadTurned; // the nose's angle to the road, to the right
    const forward = add(scale(road.forward, Math.cos(off)), scale(road.right, Math.sin(off)));
    this.pose = { forward, up: road.up, right: cross(forward, road.up) };
  }

  // Where the car is on its own road. A car on the floor drives onto a ramp at its bottom end; the
  // side walls (Track.walls) keep it from getting on anywhere higher up. A car on a ramp is
  // back on the floor once it's past the bottom end. Sets the car's height and the slope under it.
  private findRoad(): RoadSpot {
    const track = getTrack();
    // The arena changed size, and the track with it: the same share of the way round, on the new
    // track. Looking near there, rather than along the whole track, keeps a car under a bridge
    // from landing on it.
    if (this.followed && track !== this.followed) {
      this.along = Math.round((this.along / this.followed.middle.length) * track.middle.length) % track.middle.length;
    }
    this.followed = track;
    const road = followRoad(this.along, this.x, this.y);
    this.along = road.index;
    if (!road.raised) this.raised = false;
    else if (!this.raised && Math.abs(road.side) <= track.halfWidth) {
      this.raised = true;
      this.railSlack = Math.max(0, Math.abs(road.side) - railingRoom());
    }
    this.z = this.raised ? road.height : 0;
    this.slope = this.raised ? road.slope : { x: 0, y: 0 };
    this.road = road;
    return road;
  }

  // Is this key held in any of the car's key sets?
  private held(key: keyof Controls): boolean {
    return this.controls.some((c) => isDown(c[key]));
  }

  // Is the brake key held? For the brake lights.
  get braking(): boolean {
    return this.held('brake');
  }

  update(dt: number): void {
    const [oldVx, oldVy] = [this.vx, this.vy];
    const drifting = this.held('drift');
    const asphalt = this.raised || onTrack(this.x, this.y);

    // Left and right turn the steering wheel, and the car turns as far as the wheel is turned.
    // While drifting the nose swings round faster.
    const steer = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    const { time } = STEERING;
    const step = time > 0 ? dt / time : Infinity; // how far the wheel can turn in this step
    this.steering += Math.max(-step, Math.min(step, steer - this.steering));
    const turnSpeed = drifting ? DRIFT.turnSpeed : TURN_SPEED;
    this.angle += this.steering * ((turnSpeed * Math.PI) / 180) * dt;
    this.wheelTurn += (this.steering - this.wheelTurn) * (1 - Math.exp(-dt / CAR.steer.time));

    // There's no gas pedal: the car always drives at PLAYER_SPEED, unless it's braking or on the grass.
    // What counts for the grass is the spot under the middle of the car.
    let speed = PLAYER_SPEED;
    if (!asphalt) speed *= OFF_TRACK_SPEED;
    if (this.held('brake')) speed *= BRAKE_SPEED;
    if (this.turbo > 0) speed *= TURBO.speed;
    const coaster = this.onCoaster;
    if (coaster) speed = this.pullOnCoaster(coaster, speed, dt);

    if (this.bouncing > 0) {
      // Just crashed into a wall: the car bounces off and slides on as it was flung, then drives again.
      this.bouncing -= dt;
    } else {
      // Ease velocity toward "full speed where the nose points" instead of snapping to it.
      // With less grip (drifting) it takes longer, so the car slides sideways.
      const grip = drifting ? DRIFT.grip : PLAYER_GRIP;
      const blend = Math.min(1, grip * dt);
      this.vx += (Math.cos(this.angle) * speed - this.vx) * blend;
      this.vy += (Math.sin(this.angle) * speed - this.vy) * blend;
    }

    if (coaster) this.driveOnCoaster(coaster, dt);
    else {
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      const road = this.findRoad();
      if (this.raised) this.bounceOffRailings(road, dt);
      else {
        this.bounceOffBarrier();
        this.bounceOffPosts(getTrack().walls, WALL_POST);
      }
      this.stayInArena();
      this.findRoad();
    }
    this.leaveSkidMarks(drifting && asphalt);
    this.chargeTurbo(drifting, asphalt, dt);
    this.leanBody(oldVx, oldVy, dt);
    this.watchDirection(dt);
  }

  // How fast the car goes on the coaster: the engine pulls it toward `wanted` (the normal speed, or
  // the brake's or the turbo's), and the slope speeds it up or slows it down (COASTER).
  private pullOnCoaster(coaster: Coaster, wanted: number, dt: number): number {
    const road = frameAt(coaster, this.s);
    const climb = road.climb * Math.cos(this.angle - this.roadTurned); // how steeply the car's nose points uphill
    const v = this.coasterSpeed;
    const rate = v < wanted ? COASTER.engine : this.held('brake') ? COASTER.brakes : COASTER.drag;
    const next = v + (wanted - v) * Math.min(1, rate * dt) - COASTER.gravity * climb * dt;
    this.coasterSpeed = Math.max(COASTER.minSpeed * PLAYER_SPEED, Math.min(COASTER.maxSpeed * PLAYER_SPEED, next));
    return this.coasterSpeed;
  }

  // One step along the coaster's road. On the inside of a bend the car covers more of the road per
  // unit driven, on the outside less. The railings on both edges keep it on the road.
  private driveOnCoaster(coaster: Coaster, dt: number): void {
    const [along, across] = turnArrow(this.vx, this.vy, -this.roadTurned); // along the road, and toward its right edge
    const bend = bendBetween(coaster, this.s, 1); // to the right, per unit along the road
    const ds = (along * dt) / Math.max(0.3, 1 - bend * this.side);
    this.roadTurned += bendBetween(coaster, this.s, ds);
    this.s = wrap(this.s + ds, coaster.lap);
    this.side += across * dt;
    const over = Math.abs(this.side) - railingRoom();
    if (over > 0) {
      const out = Math.sign(this.side); // toward the railing the car hit: 1 = the right one
      this.side -= out * over;
      this.hitWall(Math.sin(this.roadTurned) * out, -Math.cos(this.roadTurned) * out, over);
      const left = Math.hypot(this.vx, this.vy); // rubbing along a railing slows the car
      this.coasterSpeed = Math.max(COASTER.minSpeed * PLAYER_SPEED, Math.min(this.coasterSpeed, left));
    }
    this.placeOnCoaster();
  }

  // While the car really slides on the asphalt, the drift charges a turbo; letting go of the drift
  // key fires it. Pressing drift again ends a turbo, and so does crashing into a wall, which also
  // loses the charge. Brushing along a wall doesn't.
  private chargeTurbo(drifting: boolean, asphalt: boolean, dt: number): void {
    if (this.bouncing > 0) this.driftCharge = this.turbo = 0;
    if (drifting) {
      if (!this.wasDrifting) this.turbo = 0;
      if (asphalt && this.slideAngle() >= TURBO.slide) this.driftCharge += dt;
    } else {
      if (this.wasDrifting) {
        const level = this.driftLevel();
        if (level >= 0) [this.turbo, this.turboLevel] = [TURBO.levels[level].time, level];
      }
      this.driftCharge = 0;
      this.turbo = Math.max(0, this.turbo - dt);
    }
    this.wasDrifting = drifting;
  }

  // Which of TURBO.levels the drift going on now has charged, or -1 for none yet.
  driftLevel(): number {
    let level = -1;
    TURBO.levels.forEach((l, i) => {
      if (this.driftCharge >= l.drift) level = i;
    });
    return level;
  }

  // Pointing the wrong way round the track: after WRONG_WAY.grace the sign shows, and if the car
  // still points the wrong way WRONG_WAY.time later, it's turned round. It goes by the nose, not by
  // where the car slides: bouncing back off a wall doesn't count, but standing turned round does.
  private watchDirection(dt: number): void {
    const road = this.road;
    if (!road && !this.onCoaster) return;
    const along = this.onCoaster
      ? Math.cos(this.angle - this.roadTurned)
      : Math.cos(this.angle) * road!.direction.dx + Math.sin(this.angle) * road!.direction.dy;
    const wrong = along < Math.cos((WRONG_WAY.angle * Math.PI) / 180);
    this.wrongWay = wrong ? this.wrongWay + dt : 0;
    if (this.wrongWay >= WRONG_WAY.grace + WRONG_WAY.time) this.turnRound(road);
  }

  // The number on the wrong-way sign (3, 2, 1), or null while there's no sign.
  wrongWayCountdown(): number | null {
    if (this.wrongWay < WRONG_WAY.grace) return null;
    return Math.max(1, Math.ceil(WRONG_WAY.grace + WRONG_WAY.time - this.wrongWay));
  }

  // Put the car in the middle of its own road, right beside where it is, pointing the way the track
  // runs, standing still. Its own road: a car under a bridge stays under it (followRoad).
  // On the coaster: in the middle of the road, pointing along it.
  private turnRound(road: RoadSpot | null): void {
    if (this.onCoaster || !road) {
      this.side = 0;
      this.angle = this.roadTurned;
      this.coasterSpeed = PLAYER_SPEED;
    } else {
      const { middle } = getTrack();
      const a = middle[road.index];
      const b = middle[(road.index + 1) % middle.length];
      this.x = a.x + (b.x - a.x) * road.t;
      this.y = a.y + (b.y - a.y) * road.t;
      this.angle = Math.atan2(road.direction.dy, road.direction.dx);
    }
    this.vx = 0;
    this.vy = 0;
    this.bouncing = 0;
    this.railSlack = 0;
    this.steering = this.wheelTurn = 0;
    this.roll = this.rollSpeed = this.dip = this.dipSpeed = 0;
    this.lastWheels = null; // no skid mark across to the new spot
    this.driftCharge = this.turbo = 0;
    this.wrongWay = 0;
    if (this.onCoaster) this.placeOnCoaster();
    else this.findRoad();
  }

  // The body leans against how the car's speed changed in this step, like a real car on its
  // springs: out of the turn, nose down when slowing down, nose up when speeding up.
  private leanBody(oldVx: number, oldVy: number, dt: number): void {
    const ax = (this.vx - oldVx) / dt;
    const ay = (this.vy - oldVy) / dt;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const forward = ax * cos + ay * sin; // speeding up along the nose (below 0 = slowing down)
    const right = -ax * sin + ay * cos; // pushed toward the car's right side, as in a right turn
    const fullTurn = PLAYER_SPEED * ((TURN_SPEED * Math.PI) / 180); // the push of a full-speed turn at full lock
    [this.roll, this.rollSpeed] = spring(this.roll, this.rollSpeed, (-right / fullTurn) * CAR.lean.side, dt);
    [this.dip, this.dipSpeed] = spring(this.dip, this.dipSpeed, (-forward / fullTurn) * CAR.lean.nose, dt);
  }

  // How far the car is sliding sideways: the angle between where the nose points and where it goes, in degrees.
  slideAngle(): number {
    if (Math.hypot(this.vx, this.vy) < 40) return 0; // too slow to skid
    const diff = Math.atan2(this.vy, this.vx) - this.angle;
    return Math.abs((Math.atan2(Math.sin(diff), Math.cos(diff)) * 180) / Math.PI);
  }

  // The back wheels draw black lines on the asphalt while the car slides.
  // Skid marks are drawn lying flat, so there are none where a coaster's road tips over (a loop).
  private leaveSkidMarks(canSkid: boolean): void {
    const tipped = this.pose !== null && this.pose.up.y < 0.9;
    if (!canSkid || tipped || this.slideAngle() < SKID_MARKS.slide) {
      this.lastWheels = null;
      return;
    }
    const back = (-CAR.length / 2) * CAR.axles.back;
    const side = CAR.width / 2;
    const cos = Math.cos(this.angle);
    const sin = Math.sin(this.angle);
    const pose = this.pose;
    const wheel = (s: number): Spot => {
      if (pose) {
        // On the coaster: from the car's middle along its own directions.
        const at = add(add({ x: this.x, y: this.z, z: this.y }, scale(pose.forward, back)), scale(pose.right, s));
        return { x: at.x, y: at.z, z: at.y };
      }
      const x = this.x + cos * back - sin * s;
      const y = this.y + sin * back + cos * s;
      // On a ramp the back wheels sit a little lower or higher than the middle of the car.
      return { x, y, z: this.z + (x - this.x) * this.slope.x + (y - this.y) * this.slope.y };
    };
    const wheels: [Spot, Spot] = [wheel(-side), wheel(side)];
    if (this.lastWheels) {
      addSkidMark(this.lastWheels[0], wheels[0]);
      addSkidMark(this.lastWheels[1], wheels[1]);
    }
    this.lastWheels = wheels;
  }

  // The wall around the track: straight pieces with round ends (Track.barrier). The car touches it
  // with its round bumper, at the spot on the piece's middle line closest to the car's middle.
  private bounceOffBarrier(): void {
    const closest = this.radius + BARRIER.radius;
    for (const [a, b] of getTrack().barrier.pieces) {
      if (Math.min(a.x, b.x) - closest > this.x || Math.max(a.x, b.x) + closest < this.x) continue;
      if (Math.min(a.y, b.y) - closest > this.y || Math.max(a.y, b.y) + closest < this.y) continue;
      const lx = b.x - a.x;
      const ly = b.y - a.y;
      const k = Math.max(0, Math.min(1, ((this.x - a.x) * lx + (this.y - a.y) * ly) / (lx * lx + ly * ly || 1)));
      this.touch(a.x + lx * k, a.y + ly * k, closest);
    }
  }

  // Drive into a post of the walls along a ramp or under a bridge and you bounce off it.
  private bounceOffPosts(posts: readonly Spot2D[], radius: number): void {
    for (const t of posts) this.touch(t.x, t.y, this.radius + radius);
  }

  // If the car's middle is closer than `closest` to the spot (x, y) on a wall, it touches the wall.
  private touch(x: number, y: number, closest: number): void {
    const dx = this.x - x;
    const dy = this.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= closest || d === 0) return;
    this.hitWall(dx / d, dy / d, closest - d);
  }

  // The car is `over` units into a wall whose face points (nx, ny), away from the wall: push it back
  // out. Of its speed, the part going into the wall bounces back out a little (BARRIER.bounce), and
  // the part along the wall stays, less a little rubbing (BARRIER.rub), so the car slides along it.
  // Only a hard hit is a crash (BARRIER.crash).
  private hitWall(nx: number, ny: number, over: number): void {
    this.x += nx * over;
    this.y += ny * over;
    const into = -(this.vx * nx + this.vy * ny); // above 0 = moving into the wall
    if (into <= 0) return;
    const along = -this.vx * ny + this.vy * nx; // along the wall's face, toward (-ny, nx)
    const rubbed = Math.sign(along) * Math.max(0, Math.abs(along) - BARRIER.rub * (1 + BARRIER.bounce) * into);
    const out = BARRIER.bounce * into;
    this.vx = nx * out - ny * rubbed;
    this.vy = ny * out + nx * rubbed;
    if (into >= BARRIER.crash * PLAYER_SPEED) this.bouncing = BARRIER.bounceTime;
  }

  // On a ramp or a bridge, the railings along both edges keep the car on the road. It bounces off
  // them like off the wall around the track. A railing is a straight wall, so the car touches it with its side
  // (half its width), not with the round bumper it has for the wall around the track and other cars (PLAYER_RADIUS).
  // A car that drove onto the ramp further out is squeezed in over a moment (railSlack).
  private bounceOffRailings(road: RoadSpot, dt: number): void {
    this.railSlack = Math.max(0, this.railSlack - BRIDGE.squeeze * dt);
    const limit = railingRoom() + this.railSlack;
    const over = Math.abs(road.side) - limit;
    if (over <= 0) return;
    const out = Math.sign(road.side); // toward the railing the car hit: 1 = the right one
    this.hitWall(road.direction.dy * out, -road.direction.dx * out, over);
  }

  stayInArena(): void {
    if (this.onCoaster) return; // on the coaster's road, the railings keep the car in
    const r = this.radius;
    this.x = Math.min(Math.max(this.x, r), ARENA.width - r);
    this.y = Math.min(Math.max(this.y, r), ARENA.height - r);
  }
}

// An arrow (x, y) on the floor turned by `angle` radians, toward +y (to the right, seen from above).
function turnArrow(x: number, y: number, angle: number): [number, number] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [x * cos - y * sin, x * sin + y * cos];
}

// How far a car's middle gets from the middle of a ramp or a bridge before it touches a railing.
function railingRoom(): number {
  return Math.max(0, getTrack().halfWidth - CAR.width / 2);
}

// One step of a spring with a damper (CAR.lean): the angle swings toward `target` and settles there.
// It stops dead at the largest angle, like a car's springs pressed all the way in.
function spring(angle: number, speed: number, target: number, dt: number): [number, number] {
  const { max, bounces, damping } = CAR.lean;
  const w = 2 * Math.PI * bounces;
  speed += (w * w * (target - angle) - 2 * damping * w * speed) * dt;
  angle += speed * dt;
  return Math.abs(angle) > max ? [Math.sign(angle) * max, 0] : [angle, speed];
}

// Push two overlapping players apart so they can bump but not overlap. A car on a bridge and a car
// under it pass each other.
export function separate(a: Player, b: Player): void {
  const coaster = getTrack().coaster;
  if (coaster) {
    separateOnCoaster(a, b, coaster);
    return;
  }
  if (Math.abs(a.z - b.z) > CAR.rideHeight + CAR.height) return;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy) || 0.0001;
  const overlap = a.radius + b.radius - dist;
  if (overlap <= 0) return;

  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= (nx * overlap) / 2;
  a.y -= (ny * overlap) / 2;
  b.x += (nx * overlap) / 2;
  b.y += (ny * overlap) / 2;
  a.stayInArena();
  b.stayInArena();
}

// On the coaster, cars bump where they are on the road: along it and across it. Two cars on roads
// above each other are far apart along the road, so they pass.
function separateOnCoaster(a: Player, b: Player, coaster: Coaster): void {
  const half = coaster.lap / 2;
  const along = wrap(b.s - a.s + half, coaster.lap) - half;
  const across = b.side - a.side;
  const dist = Math.hypot(along, across) || 0.0001;
  const overlap = a.radius + b.radius - dist;
  if (overlap <= 0) return;
  const [na, nc] = [along / dist, across / dist];
  a.s = wrap(a.s - (na * overlap) / 2, coaster.lap);
  a.side -= (nc * overlap) / 2;
  b.s = wrap(b.s + (na * overlap) / 2, coaster.lap);
  b.side += (nc * overlap) / 2;
  a.placeOnCoaster();
  b.placeOnCoaster();
}

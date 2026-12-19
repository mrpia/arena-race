// All the floors, which one is picked, and painting it. Each floor is painted by its own file in
// this folder; its sizes and colors live in config.ts. To add a floor: add it to FLOORS in
// config.ts, write its painter in a new file here, and add it to FLOOR_LOOKS below.
// Painters draw in world units into a FloorDrawing (shapes.ts): triangles, no picture, that scene.ts
// lays on the floor as flat 3D shapes. The race track (track.ts in this folder) lies on top of them.
import { ARCADE, BRICKS, CHESS, FLOOR, type FloorName, GRASS, ICE, LAVA, MOON, STREET, TREASURE_MAP, WOOD } from '../config';
import { paintArcade } from './arcade';
import { paintBricks } from './bricks';
import { paintChess } from './chess';
import { paintGrass } from './grass';
import { paintIce } from './ice';
import { lavaPulse, paintLava, paintLavaGlow } from './lava';
import { paintTreasureMap } from './map';
import { paintMoon } from './moon';
import { paintStreet } from './street';
import { FloorDrawing, type FloorPiece } from './shapes';
import { paintWood } from './wood';

// Starts at the config value; the floor picker changes it.
let floor: FloorName = FLOOR;
export function setFloor(name: FloorName): void {
  floor = name;
}
export function currentFloor(): FloorName {
  return floor;
}

type FloorPainter = (d: FloorDrawing, W: number, H: number) => void;

// wall: the color of the floor's sides.
// glow (optional): draws what shines by itself. The scene lays it on top of the floor, where
// shadows can't darken it, and makes it brighter and dimmer with pulse (seconds → 0 to 1) without
// drawing anything again.
interface FloorLook {
  paint: FloorPainter;
  wall: string;
  glow?: { paint: FloorPainter; pulse: (seconds: number) => number };
}

const FLOOR_LOOKS: Record<FloorName, FloorLook> = {
  grass: { paint: paintGrass, wall: GRASS.colors.wall },
  street: { paint: paintStreet, wall: STREET.colors.wall },
  wood: { paint: paintWood, wall: WOOD.colors.wall },
  arcade: { paint: paintArcade, wall: ARCADE.colors.wall },
  chess: { paint: paintChess, wall: CHESS.colors.wall },
  ice: { paint: paintIce, wall: ICE.colors.wall },
  moon: { paint: paintMoon, wall: MOON.colors.wall },
  map: { paint: paintTreasureMap, wall: TREASURE_MAP.colors.wall },
  bricks: { paint: paintBricks, wall: BRICKS.colors.wall },
  lava: { paint: paintLava, wall: LAVA.colors.wall, glow: { paint: paintLavaGlow, pulse: lavaPulse } },
};

export function floorWall(): string {
  return FLOOR_LOOKS[floor].wall;
}

// How bright the floor's glow is at this moment (see FLOOR_LOOKS).
export function floorPulse(seconds: number): number {
  return FLOOR_LOOKS[floor].glow?.pulse(seconds) ?? 1;
}

// Draw the floor, W × H world units. The track lies on top of it (scene.ts).
export function drawFloor(W: number, H: number): FloorPiece[] {
  const d = new FloorDrawing(W, H);
  FLOOR_LOOKS[floor].paint(d, W, H);
  return d.pieces;
}

// Draw what glows (nothing on most floors). The track lies on top of the glow and hides it.
export function drawFloorGlow(W: number, H: number): FloorPiece[] {
  const d = new FloorDrawing(W, H);
  FLOOR_LOOKS[floor].glow?.paint(d, W, H);
  return d.pieces;
}

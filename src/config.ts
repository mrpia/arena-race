// Everything a kid might want to tweak lives here.

export interface Controls {
  up: string; // not used yet: the cars always drive at the same speed unless you brake
  brake: string; // hold to drive at BRAKE_SPEED
  left: string; // left and right steer the car
  right: string;
  drift: string; // hold while steering to slide through the corner (see DRIFT)
}

export interface PlayerConfig {
  name: string;
  emoji: string; // shown before the name, at the top and in "🐱 Player 1 gewinnt!"
  color: string; // the car's paint
  // Where across the start line the car starts: 0 = the track's left edge, 1 = its right edge
  // (as seen from the driver's seat). Cars start just behind the line, pointing along the track.
  lane: number;
  controls: Controls;
}

// Screen size in CSS pixels. Updated to the window size whenever it changes.
export const VIEW = { width: 960, height: 600 };

// The playing field, in world units. (0,0) is the far-left corner.
// It grows and shrinks with the window, so a bigger window = more room to run.
export const ARENA = { width: 800, height: 450 };
// The arena never gets smaller than this; in tiny windows the view zooms out instead.
export const ARENA_MIN = { width: 500, height: 300 };
// Zoom: screen pixels per world unit. The arena is as many world units wide as fit in the window
// at this zoom. Bigger = bigger players, smaller arena.
export const PIXELS_PER_UNIT = 1.2;

// The camera views, in the order the view row under START shows them and J and K go through them.
// fov (all views): how wide the camera sees, in degrees. Wider = stronger perspective.
//
// 2D and 3D look at the whole arena from its near (bottom) side and zoom so the floor fits the window.
//   tilt: 0 = looking straight down, 90 = looking along the floor from its near edge.
//   fov 0 = no perspective at all: far things look as big as near ones.
//
// The others ride along with the car. With two cars the screen is split (SPLIT_SCREEN): player 1's
// car on the left half, player 2's on the right, each with its own camera.
//   behind: how far behind the middle of the car the camera is (below 0 = in front of the middle)
//   height: how high above the floor the camera is
//   lookAhead: the camera looks at the floor this far in front of the car
//   swing: about how many seconds the camera lags behind the car's turns (0 = turns exactly with it)
//   inside: the camera sits in the car, so the car's own driver (the helmet) and windshield are hidden
export const CAMERAS = {
  '2d': { name: '2D', tilt: 0, fov: 0 },
  '3d': { name: '3D', tilt: 30, fov: 40 },
  behind: { name: '🚗', fov: 60, behind: 140, height: 65, lookAhead: 100, swing: 0.25, inside: false },
  driver: { name: '👀', fov: 65, behind: 0, height: 26, lookAhead: 220, swing: 0, inside: true },
};
export type CameraName = keyof typeof CAMERAS;
export const CAMERA: CameraName = '2d'; // the view the game starts in

// Keys that switch the view for everyone, like the view row: back and forward through CAMERAS.
// Racing alone they work at any time. In a two-player race they only work before the start and
// after the finish, so nobody can switch the other player's half in the middle of a race.
export const VIEW_KEYS = { back: 'KeyJ', next: 'KeyK' };

// Two cars riding along: each player gets half the screen, side by side.
export const SPLIT_SCREEN = {
  gap: 4, // the line between the two halves, in screen pixels (it has the page's color, COLORS.background)
};

// In split screen, a small map of the track at the top in the middle, with a dot for each car.
// North is up, as in the 2D view. In small windows it shrinks to stay clear of the winner's line.
// The track row under START shows the same kind of map for every track.
export const TRACK_MAP = {
  width: 200, // in screen pixels; the height follows the arena's shape
  rowWidth: 66, // the maps in the track row, in screen pixels
  top: 58, // from the top of the window to the map's box, just under the GitHub icon
  edge: 1.5, // the white lines along both edges of the track, in screen pixels
  carSize: 5, // how big each car's dot is (its radius), in screen pixels
  colors: {
    background: 'rgba(20,24,34,0.92)', // like the floor row, so the line between the halves hardly shows through
    track: '#6b6f76',
    edge: '#f1f1f1',
    start: '#ffd43b', // the start/finish line
  },
};

// The 3D scene: the sun's shadows, the sky and the floor everything stands on. Where the sun is and
// what color the light has depend on the time of day (TIMES_OF_DAY).
export const SCENE = {
  shadowSoftness: 2, // how blurry the edges of shadows are (0 = sharp)
  floorThickness: 40, // the floor is a slab this thick; its front side shows in the 3D view
  // A sun at least this high (degrees) lights the floor fully. Lower down, its light skims the
  // floor and lights it less, while the sides facing it stay bright (evening light).
  fullSunHeight: 40,
  sunSize: 3, // how big the sun or moon looks in the sky, in degrees across
  stars: 400, // how many stars there are in the night sky
};

// The time of day, picked in the row under the floors: where the sun (or at night the moon) shines
// from, the color of its light and of the sky, and how bright the arena is. In the riding views the
// sky goes from `horizon` to `zenith` (straight up), with the sun or moon in it.
//   from: where the light comes from, in degrees: 0 = right, 90 = near edge, 180 = left, 270 = far edge
//   height: degrees above the floor: 90 = straight overhead (short shadows), lower = longer shadows
//   brightness: 1 = the floor in full sun shows exactly its painted colors; lower = darker
//   shadowDarkness: 0 = no shadows, 1 = black shadows. Sides facing away from the light get this dark too.
//   skyLight: the color of the light that comes from the whole sky, also into the shadows
//   groundLight: the color of the light thrown back up by the ground. Sides get a mix of both, and
//     what faces down gets only this one, so cars and walls look round instead of flat grey.
//   stars: 0 = none, 1 = all of them, fully bright
export interface TimeOfDay {
  name: string;
  emoji: string;
  from: number;
  height: number;
  light: string;
  brightness: number;
  shadowDarkness: number;
  skyLight: string;
  groundLight: string;
  zenith: string;
  horizon: string;
  inSky: 'sun' | 'moon';
  disc: string; // the color of the sun or moon in the sky
  stars: number;
  headlights: boolean; // the cars' headlights shine
}
export const TIMES_OF_DAY = {
  morning: {
    name: 'Morgen', emoji: '🌅', from: 20, height: 20, light: '#fff0d4', brightness: 0.95, shadowDarkness: 0.45,
    skyLight: '#d4e2ff', groundLight: '#a89a86', zenith: '#78b4e6', horizon: '#f7dcc0', inSky: 'sun', disc: '#fff6dc', stars: 0,
    headlights: false,
  },
  noon: {
    name: 'Mittag', emoji: '☀️', from: 225, height: 40, light: '#ffffff', brightness: 1, shadowDarkness: 0.5,
    skyLight: '#ffffff', groundLight: '#a8a08c', zenith: '#6cb4e0', horizon: '#b4def0', inSky: 'sun', disc: '#fffbe8', stars: 0,
    headlights: false,
  },
  evening: {
    name: 'Abendsonne', emoji: '🌇', from: 160, height: 9, light: '#ffb766', brightness: 0.9, shadowDarkness: 0.6,
    skyLight: '#b8a6d8', groundLight: '#a07860', zenith: '#6e8cc8', horizon: '#ffb070', inSky: 'sun', disc: '#ffd27a', stars: 0,
    headlights: false,
  },
  dusk: {
    name: 'Dämmerung', emoji: '🌆', from: 190, height: 3, light: '#ff8a5c', brightness: 0.85, shadowDarkness: 0.3,
    skyLight: '#b4a8dc', groundLight: '#6a5878', zenith: '#27386a', horizon: '#e8806a', inSky: 'sun', disc: '#ff9a6a', stars: 0.35,
    headlights: true,
  },
  night: {
    name: 'Nacht', emoji: '🌙', from: 300, height: 35, light: '#b8ccff', brightness: 0.4, shadowDarkness: 0.55,
    skyLight: '#3a4a80', groundLight: '#1c2238', zenith: '#050918', horizon: '#1a2550', inSky: 'moon', disc: '#f2f0e0', stars: 1,
    headlights: true,
  },
} satisfies Record<string, TimeOfDay>;
export type TimeOfDayName = keyof typeof TIMES_OF_DAY;
export const TIME_OF_DAY: TimeOfDayName = 'noon'; // the time the game starts at

export const PLAYER_RADIUS = 24; // how close two cars get before they bump
export const PLAYER_SPEED = 260; // world units per second. There's no gas pedal: cars always drive this fast.
export const OFF_TRACK_SPEED = 0.45; // off the track (on the grass) cars are slower: 0.5 = half as fast, 1 = no slowdown
export const BRAKE_SPEED = 0.5; // while braking, cars drive this share of their speed: half as fast = twice as tight a turn
export const TURN_SPEED = 180; // degrees per second while steering (360 = a full circle in one second)
export const PLAYER_GRIP = 12; // higher = the car goes where its nose points, lower = it slides like on ice

// Hold the drift key while steering: the tires lose grip and the nose swings round faster,
// so the car slides sideways through the corner. Let go and it shoots off where the nose points.
export const DRIFT = {
  grip: 4, // grip while drifting (PLAYER_GRIP is the normal grip): lower = slides more
  turnSpeed: 250, // degrees per second while drifting (TURN_SPEED is the normal one)
};

// A turbo after a drift: the longer the car really slides (on the asphalt, at least `slide` degrees
// sideways), the bigger the turbo it charges. Sparks fly from the back wheels in the color of the
// turbo charged so far. Let go of the drift key and the turbo fires: a flame out of the back, a sign
// on the screen, and the car drives `speed` times as fast for the turbo's `time`. Pressing drift
// again, or crashing into a wall (BARRIER.crash), ends it. Racing alone, records from before the turbo are kept apart.
export const TURBO = {
  slide: 10, // degrees between where the nose points and where the car goes, for the drift to count
  speed: 1.4, // how much faster the car drives during the turbo: 1.4 = 40% faster
  // Seconds of sliding needed for each turbo, how many seconds it lasts, its color and its sign.
  levels: [
    { drift: 0.13, time: 1, color: '#ffd43b', text: 'Turbo!' },
    { drift: 0.22, time: 1.5, color: '#ff922b', text: 'Super-Turbo!' },
    { drift: 0.35, time: 2, color: '#f03e3e', text: 'Mega-Turbo!' },
  ],
  sparks: 6, // sparks at each back wheel
  flame: { length: 26, width: 6 }, // in world units
};

// Holding left or right turns a steering wheel, and the car turns as far as the wheel is turned:
// TURN_SPEED (or DRIFT.turnSpeed) at full lock, half that at half lock. Short taps make small corrections.
export const STEERING = {
  // Seconds the wheel takes from straight to full lock, and back to straight when you let go.
  // 0 = the car turns at full speed the moment the key goes down and stops the moment it comes up,
  // as every car drove until step 37. Racing alone, every time here keeps its own record.
  time: 0.3,
};

// Black marks the back wheels leave on the asphalt while drifting.
export const SKID_MARKS = {
  slide: 10, // degrees between where the nose points and where the car goes before marks appear
  width: 3, // in world units
  fadeTime: 8, // seconds until a mark is gone
  max: 3000, // the oldest marks disappear early when there are more than this
  color: 'rgba(20,20,20,0.55)',
};

// What the cars look like, in world units. Each car is painted in its player's color.
export const CAR = {
  length: 60,
  width: 32,
  height: 8, // thickness of the body
  rideHeight: 4, // gap between the floor and the bottom of the body
  wheel: { radius: 7, width: 8 },
  helmetSize: 0.45, // the driver's helmet, compared to the car's width
  // Where the wheels sit, measured from the middle as a share of half the car's length.
  axles: { front: 0.55, back: 0.6 },
  // The front wheels turn with the steering wheel (STEERING). Only a look: the turning circle
  // stays TURN_SPEED's.
  steer: {
    angle: 25, // degrees the front wheels turn at full lock
    time: 0.06, // about how many seconds they take to follow the steering wheel (0 = at once)
  },
  // The body leans on its springs, also only a look. It leans out of turns, dips its nose when the
  // car slows down (brake, grass, walls) and lifts it when the car speeds up (after "LOS!").
  lean: {
    side: 6, // degrees the body leans out in a full-speed turn at full lock
    nose: 3, // degrees the nose dips or lifts for the same push forward or back
    max: 8, // it never leans further than this, even crashing into a wall
    bounces: 2.5, // how quickly the springs bounce, in bounces per second
    damping: 0.5, // 0 = the body keeps on wobbling, 1 = it settles without a wobble
  },
  colors: {
    wheels: '#1e1e1e',
    windshield: 'rgba(25,35,55,0.75)',
    stripe: 'rgba(255,255,255,0.85)', // racing stripe down the middle
    helmet: '#f4f4f4',
    visor: '#1e2433', // the dark glass on the front of the helmet
  },
  // Two red lights at the back of the car. They glow dimly all the time and light up bright while
  // the brake key is held (only while the cars can drive).
  tailLights: {
    width: 7, // across the car
    height: 3,
    fromSide: 3, // gap between each light and the side of the car
    off: '#7a1010', // not braking
    on: '#ff3030', // braking
    grow: 1.3, // while braking the lights are this much bigger, so it shows from above too
  },
  // At dusk and at night (TIMES_OF_DAY: headlights) each car lights up the road ahead. One cone of
  // light per car, starting above its front, so it lights a pool on the road and not just a line.
  // The two lamps on the front glow by themselves.
  headlights: {
    color: '#fff3d6',
    brightness: 1, // 1 = the middle of the pool, `reach` / 3 ahead, as bright as full sun at noon
    reach: 330, // world units ahead where the light has faded out
    spread: 28, // degrees from the middle of the cone to its edge
    softEdge: 0.6, // 0 = a sharp edge, 1 = it fades all the way from the middle
    lampOff: '#d9d4c0', // the lamps in daylight
    lampOn: '#fffbe6', // the lamps with the headlights on
  },
};
export const COLORS = {
  background: '#1b1f2a',
  text: '#ffffff',
};

// The race: how many laps you need to win, and the words shown on screen.
export const RACE = {
  laps: 3, // laps you have to drive to win
  lapText: 'Runde', // shown as "Runde 2/3" next to each player's name
  finishedText: '🏁 Ziel!', // next to the name once you've done all the laps
  winText: 'gewinnt!', // "🐱 Player 1 gewinnt!"
  tieText: 'Unentschieden!', // both cars cross the line at the same moment
  startText: 'START', // the button in the middle, before the race and again after it
  // Under it, a row to pick one or two players, shown as the players' emojis (🐱 or 🐱🐶). These texts
  // show when the mouse rests on a choice. With one player, player 1's car races alone against the
  // clock, steered by one player's keys (soloKeys). The cars on the start line follow the choice.
  playerTitles: { one: '1 Spieler', two: '2 Spieler' },
  // Whose keys steer the car when racing alone: 2 = the arrows (drift: Enter), 1 = W A S D (drift:
  // Space). The other player's keys do nothing then.
  soloKeys: 2 as 1 | 2,
  firstPlayers: 2 as 1 | 2, // the choice the page opens with; a reload goes back to it
  // Above the start button on phones and tablets, where nobody can drive. Gone after the first key press.
  keyboardHint: '⌨️ Zum Fahren brauchst du eine Tastatur.',
  recordText: 'Rekord', // best time with one player, shown as "Rekord: 41.3 s"
  newRecordText: '🏆 Neuer Rekord!',
  recordColor: '#ffd43b', // color of the new record text
};

// The GitHub icon at the top in the middle: opens the game's code in a new tab, to read it,
// copy it, or suggest an idea. The title shows when the mouse rests on the icon.
export const GITHUB = {
  url: 'https://github.com/mrpia/arena-race',
  title: 'Der Code des Spiels auf GitHub',
};

// During the countdown and the race, a pause button takes the GitHub icon's place at the top. It
// opens a menu in the middle: go on (after a countdown, so everyone has their hands back on the
// keys) or quit the race (no winner, no record, back to the start button).
export const PAUSE = {
  key: 'Escape', // pauses, and pressed again goes on
  button: '⏸️',
  title: 'Pause', // shows when the mouse rests on the button, with the key: "Pause (Escape)"
  text: 'Pause', // the heading of the menu
  resume: 'Weiter',
  quit: 'Beenden',
};

// Before the race: a start button, then a countdown. The cars wait at the start line until it's done.
export const COUNTDOWN = {
  from: 3, // counts 3, 2, 1
  step: 1, // seconds each number stays up
  go: 'LOS!', // shown when the cars may drive
  goTime: 0.8, // seconds the go sign stays up (the cars are already driving)
  colors: {
    numbers: '#ffd43b',
    go: '#51cf66',
    outline: '#1b1f2a',
  },
};

// Driving the wrong way round the track: a big sign on the player's part of the screen counts down.
// Turn round in time and it goes away; otherwise the car is put back in the middle of the road,
// pointing the right way, standing still.
export const WRONG_WAY = {
  angle: 100, // the nose points more than this many degrees away from the way the track runs
  grace: 0.3, // seconds before the sign shows, so a nose swinging round in a drift doesn't make it flash
  time: 3, // seconds the sign counts down before the car is turned round
  text: '⛔ Falsche Richtung!',
  color: '#ff6b6b',
};

// A track's points: [x, y], or [x, y, height] to lift the road off the floor there (see TRACKS).
export type TrackPoints = ([number, number] | [number, number, number])[];
// A roller coaster's points (TRACKS: coaster) can also hold a loop: { loop: radius } (COASTER).
export type CoasterPoints = (TrackPoints[number] | { loop: number })[];

// The race tracks, for the track row under START, in the order it shows them. The name shows when the
// mouse rests on a track. Each one lies on top of whichever floor is picked; off the track the cars
// are slower.
//
// The middle of a track runs through its points, in fractions of the arena
// (x: 0 = left edge, 1 = right edge; y: 0 = far edge, 1 = near edge).
// It curves smoothly between them; points close together make a tight corner.
// The first point is the start/finish line, and the cars drive from it toward the second.
// A third number lifts the road that many world units off the floor at that point, like the bridge
// on the figure 8. Between points of different heights the road climbs or drops smoothly, as a
// ramp. Where a track crosses itself, lift one of the two roads above the cars (BRIDGE), or the
// cars can jump across.
// size: how big the arena is for this track, compared to the window. 1 = the arena fits the window
// at the normal zoom (PIXELS_PER_UNIT); 2 = twice as wide and twice as high, so the lap is about
// twice as long. Cars and the road keep their size; 2D and 3D zoom out to show the whole arena, so
// everything looks smaller there. The riding views don't change.
// Every track keeps its own record, and moving a point or changing the size starts a new one.
export const TRACKS = {
  f1: {
    name: 'Formel 1',
    size: 1,
    points: [
      [0.5, 0.867], // start/finish line
      [0.7, 0.867],
      [0.82, 0.85], // turn 1: a fast left
      [0.885, 0.767],
      [0.9, 0.633],
      [0.9, 0.367],
      [0.89, 0.2], // the hairpin: all the way round to the left
      [0.82, 0.117],
      [0.75, 0.2],
      [0.74, 0.4],
      [0.73, 0.533], // a right, into the middle
      [0.66, 0.6],
      [0.54, 0.6],
      [0.49, 0.6], // the chicane: right, left, right
      [0.44, 0.517],
      [0.38, 0.5],
      [0.33, 0.433],
      [0.32, 0.3],
      [0.3, 0.167], // a tight left at the top
      [0.24, 0.133],
      [0.16, 0.133],
      [0.09, 0.2],
      [0.08, 0.333],
      [0.08, 0.7],
      [0.1, 0.817],
      [0.18, 0.867],
      [0.3, 0.867],
    ] as TrackPoints,
  },
  eight: {
    name: 'Die Acht mit Brücke',
    size: 1,
    // A figure 8: the left loop turns left, the right loop turns right. The road from the bottom
    // left to the top right climbs onto a bridge over the other road.
    points: [
      [0.15, 0.87], // start/finish line, at the bottom of the left loop
      [0.21, 0.83],
      [0.28, 0.729, 0], // the ramp up starts here
      [0.411, 0.592, 46], // on the bridge
      [0.5, 0.5, 46], // over the crossing
      [0.589, 0.408, 46],
      [0.72, 0.271, 0], // down again
      [0.79, 0.17], // the right loop: right turns
      [0.86, 0.13],
      [0.9, 0.19],
      [0.91, 0.35],
      [0.91, 0.65],
      [0.9, 0.81],
      [0.86, 0.87],
      [0.79, 0.83],
      [0.72, 0.729],
      [0.627, 0.632], // under the bridge
      [0.373, 0.368],
      [0.28, 0.271],
      [0.21, 0.17], // the left loop: left turns
      [0.14, 0.13],
      [0.1, 0.19],
      [0.09, 0.35],
      [0.09, 0.65],
      [0.1, 0.81],
    ] as TrackPoints,
  },
  big: {
    name: 'Die grosse Runde',
    // Twice as big as the window: a long way round with a hairpin finger on the right, S-bends
    // along the top and a pocket in the middle.
    size: 2,
    points: [
      [0.2, 0.9], // start/finish line
      [0.3, 0.9],
      [0.5, 0.9],
      [0.7, 0.9],
      [0.86, 0.89],
      [0.93, 0.8], // up the right side
      [0.93, 0.5],
      [0.93, 0.2],
      [0.9, 0.1],
      [0.83, 0.09],
      [0.79, 0.18], // the finger: down, round the hairpin and up again
      [0.79, 0.6],
      [0.75, 0.7],
      [0.68, 0.7],
      [0.65, 0.6],
      [0.65, 0.25],
      [0.6, 0.12],
      [0.52, 0.1],
      [0.45, 0.15], // S-bends along the top
      [0.4, 0.24],
      [0.33, 0.24],
      [0.28, 0.14],
      [0.2, 0.1],
      [0.11, 0.11],
      [0.07, 0.2], // down the left side
      [0.07, 0.4],
      [0.1, 0.5],
      [0.2, 0.52], // the pocket in the middle
      [0.35, 0.48],
      [0.45, 0.52],
      [0.48, 0.62],
      [0.42, 0.7],
      [0.25, 0.7],
      [0.12, 0.72],
      [0.08, 0.8],
      [0.12, 0.89],
    ] as TrackPoints,
  },
  spaghetti: {
    name: 'Spaghetti-Piste',
    // As big as the big round, and tied in a knot: the road loops round the arena and crosses itself
    // five times, each time at another angle. At every crossing one road climbs onto a bridge and the
    // other passes under it; going round, it's over, under, over, under, so every bridge is crossed
    // once on top and once below. Made from a five-crossing knot drawing, then smoothed into points.
    size: 2,
    points: [
      [0.521, 0.094], // start/finish line, along the top
      [0.608, 0.097],
      [0.7, 0.158, 0], // up onto bridge 1
      [0.743, 0.257, 46],
      [0.736, 0.369, 46],
      [0.7, 0.476, 0], // down again
      [0.722, 0.6], // under bridge 4
      [0.743, 0.739],
      [0.696, 0.846],
      [0.617, 0.9],
      [0.53, 0.908],
      [0.473, 0.891, 0], // up onto bridge 2
      [0.401, 0.839, 46],
      [0.347, 0.757, 46],
      [0.31, 0.652, 0], // down again
      [0.268, 0.599],
      [0.188, 0.544], // under bridge 5
      [0.117, 0.469],
      [0.08, 0.354],
      [0.121, 0.244],
      [0.2, 0.191],
      [0.253, 0.18, 0], // up onto bridge 3
      [0.333, 0.187, 46],
      [0.408, 0.215, 46],
      [0.482, 0.263, 0], // down again
      [0.538, 0.297],
      [0.625, 0.304],
      [0.713, 0.308], // under bridge 1
      [0.799, 0.332],
      [0.878, 0.39],
      [0.92, 0.499],
      [0.857, 0.63, 0], // up onto bridge 4
      [0.783, 0.675, 46],
      [0.706, 0.693, 46],
      [0.626, 0.696, 0], // down again
      [0.538, 0.703],
      [0.458, 0.754],
      [0.375, 0.8], // under bridge 2
      [0.289, 0.82],
      [0.201, 0.809],
      [0.121, 0.757],
      [0.08, 0.645, 0], // up onto bridge 5
      [0.112, 0.539, 46],
      [0.173, 0.468, 46],
      [0.245, 0.417, 0], // down again
      [0.324, 0.306],
      [0.372, 0.198], // under bridge 3
      [0.444, 0.125],
    ] as TrackPoints,
  },
  coaster: {
    name: 'Achterbahn',
    // A roller coaster (COASTER): the road runs through the air on its own and the cars stick to it
    // like magnets. Heights are free here (no ramps or railings rules as on the floor), and the road
    // can lie over itself as often as it likes, as long as each road is far enough above the one
    // below (a car is about 23 high, the camera behind it 65). Only the riding views (🚗, 👀).
    coaster: true,
    size: 1.5,
    points: [
      [0.42, 0.743, 0], // start/finish line, on the floor, right after the loop
      [0.52, 0.75, 0],
      [0.62, 0.8, 0], // under the spiral's first turn
      [0.72, 0.82, 0], // the spiral: two and a quarter turns to the left, climbing all the way
      [0.833, 0.744, 13],
      [0.88, 0.56, 27],
      [0.833, 0.376, 40],
      [0.72, 0.3, 53],
      [0.607, 0.376, 67],
      [0.56, 0.56, 80],
      [0.607, 0.744, 93],
      [0.72, 0.82, 107], // second turn, right above the first
      [0.833, 0.744, 120],
      [0.88, 0.56, 133],
      [0.833, 0.376, 147],
      [0.72, 0.3, 160],
      [0.607, 0.376, 173],
      [0.56, 0.56, 187],
      [0.607, 0.744, 200],
      [0.72, 0.82, 213], // third floor
      [0.833, 0.744, 227],
      [0.88, 0.56, 240], // out of the spiral, over the two turns below
      [0.885, 0.3, 248],
      [0.84, 0.12, 252], // along the top, high up
      [0.7, 0.07, 254],
      [0.5, 0.07, 254],
      [0.32, 0.08, 252],
      [0.2, 0.12, 246],
      [0.13, 0.22, 225], // the big drop
      [0.105, 0.38, 160],
      [0.1, 0.55, 55],
      [0.11, 0.68, 5],
      [0.15, 0.8, 0], // back on the floor, fast
      [0.24, 0.86, 0],
      [0.3, 0.86, 0],
      { loop: 140 }, // the loop: 280 high, it comes out to the left, onto the start/finish line
    ] as CoasterPoints,
  },
};
export type TrackName = keyof typeof TRACKS;
export const FIRST_TRACK: TrackName = 'f1'; // the track the page opens with

// What every track has in common.
export const TRACK = {
  width: 0.16, // compared to the arena's height at size 1 (see TRACKS), so the track keeps its shape in every window size
  edgeLine: 3, // thickness of the white lines along both edges, in world units
  kerb: 9, // width of the red and white kerbs, in world units
  kerbCorners: 2.5, // corners tighter than this many track widths get kerbs (0 = no kerbs)
  colors: {
    asphalt: '#55585e',
    edge: '#f1f1f1',
    kerb: ['#d62828', '#f1f1f1'],
    checker: ['#1e1e1e', '#f1f1f1'], // start/finish line
  },
};

// Roads lifted off the floor (a third number in a track's points): ramps and bridges. On them, cars
// drive between two low railings and bounce off them like off the wall around the track. Cars on the floor can't
// drive into the side of a ramp; they can only drive onto it where it starts. Cars on a bridge and
// cars under it don't bump into each other. Sizes in world units; a car is about 23 high.
export const BRIDGE = {
  deck: 6, // how thick the road is where another road passes under it
  railing: 5, // height of the railings along both edges
  underpass: 16, // under a bridge, the walls on both sides stand this far from the edges of the road
  cameraGap: 6, // riding along under a bridge, the camera stays at least this far below it
  duckTime: 0.15, // about how many seconds that camera takes to duck under a bridge, or to come back up
  // A car that drives onto a ramp further out than the railings allow is pushed toward the middle
  // at this many units per second, instead of all at once (which looked like a jump).
  squeeze: 150,
  colors: {
    sides: '#a8a49b', // concrete: the sides of a ramp, under a bridge, and the walls beside the road under it
    railing: ['#d62828', '#f1f1f1'],
  },
};

// The roller coaster (TRACKS with coaster: true). Cars stick to the road like magnets and can't fall
// off; railings on both edges keep them on it. Going downhill makes them faster and going uphill
// slower (gravity), but never slower than minSpeed. Speeds are compared to PLAYER_SPEED.
// Racing alone, it keeps its own record like every track.
export const COASTER = {
  gravity: 300, // how strongly the slope speeds the car up or slows it down, in world units per second per second
  engine: 1, // below the normal speed, the engine brings the car back toward it: 1 = about a second, more = quicker
  drag: 0.5, // above the normal speed (after a drop), the air slows the car back toward it: less = it keeps its speed longer
  brakes: 3, // holding the brake above the brake speed slows the car this quickly
  minSpeed: 0.4, // the magnet never lets the car get slower than this
  maxSpeed: 2, // nor faster than this
  deck: 8, // how thick the road is
  // A loop ({ loop: radius } in the coaster's points) comes out this many road widths to the left
  // of where it went in, so the road doesn't run into itself.
  loopShift: 1.1,
  colors: {
    underside: '#8d8a83',
  },
};

// A low concrete wall around the whole track, so nobody can take a shortcut across the grass
// (until step 43 it was a wall of old tires). It's placed automatically, so it follows the track when
// you change its points. Drive into it and you bounce off a little and slide along it.
export const BARRIER = {
  runoff: 40, // grass between the edge of the track and the middle of the wall, in world units
  radius: 9, // half the wall's thickness
  height: 9, // as high as the two tires piled up that stood here before
  // How the walls (this one, the walls along ramps and the railings on bridges) push a car back.
  bounce: 0.3, // how much of the speed into the wall bounces back out (0 = none, 1 = all of it)
  rub: 0.3, // how much sliding along the wall slows the car: 0 = not at all, more = more for a harder hit
  // A hit at least this hard (speed into the wall, compared to PLAYER_SPEED) is a crash: the car
  // slides on for bounceTime seconds before it drives again (you can still steer), and loses its turbo.
  // Brushing along the wall is no crash.
  crash: 0.6,
  bounceTime: 0.25,
  colors: {
    concrete: '#a8a49b',
  },
};

// Floors for the floor row under START, in the order it shows them.
// Floors are only paint; the race track is painted on top of every floor. Sizes are in world units.
export const FLOORS = {
  grass: { name: 'Grass', emoji: '🌱' },
  street: { name: 'Street', emoji: '🛣️' },
  wood: { name: 'Wooden floor', emoji: '🪵' },
  arcade: { name: 'Arcade', emoji: '🕹️' },
  chess: { name: 'Chess board', emoji: '♟️' },
  ice: { name: 'Frozen lake', emoji: '🧊' },
  moon: { name: 'Moon', emoji: '🌕' },
  map: { name: 'Treasure map', emoji: '🗺️' },
  bricks: { name: 'Brick baseplate', emoji: '🧱' },
  lava: { name: 'The floor is lava', emoji: '🌋' },
};
export type FloorName = keyof typeof FLOORS;
export const FLOOR: FloorName = 'grass'; // the floor the game starts on

export const GRASS = {
  stripe: 60, // width of each mowed stripe
  tufts: 60,
  colors: {
    grass: '#4c9a3c',
    stripes: 'rgba(255,255,255,0.07)',
    tufts: 'rgba(20,70,20,0.35)',
    wall: '#5b3b1e', // front edge of the floor: earth
  },
};

export const STREET = {
  sidewalk: 50, // depth of the sidewalks along the far and near edges
  line: 3, // thickness of the painted lines
  dash: 40, // length of each yellow dash
  dashGap: 30,
  crossingWidth: 80, // zebra crossing in the middle of the road
  stripe: 14, // thickness of each zebra stripe (the gaps are the same)
  manholeRadius: 20,
  colors: {
    asphalt: '#4f5359',
    sidewalk: '#b4b6b9',
    sidewalkLines: 'rgba(0,0,0,0.2)', // gaps between the paving slabs
    curb: '#d6d8da',
    roadLines: '#f1f1f1', // edge lines and zebra crossing
    centerLine: '#f2c230', // dashed line down the middle
    manhole: '#3a3d42',
    manholeRim: 'rgba(255,255,255,0.2)',
    wall: '#85888c', // front edge of the floor
  },
};

export const WOOD = {
  plankWidth: 30, // front to back
  plankLength: 160,
  knots: 0.25, // share of planks with a knot (0 = none, 1 = all)
  colors: {
    planks: ['#8f5e38', '#835431', '#9a6840'], // each plank picks one of these
    gaps: 'rgba(40,20,5,0.5)',
    knot: 'rgba(60,30,10,0.45)',
    wall: '#5a3a22',
  },
};

export const ARCADE = {
  tile: 50,
  litTiles: 0.15, // share of tiles that glow (0 = none, 1 = all)
  litBrightness: 0.45, // how strongly lit tiles are filled in (0 = only the glowing outline, 1 = solid)
  colors: {
    floor: '#2a1d4f',
    grid: 'rgba(179,107,255,0.6)',
    border: '#ff4fd8',
    lit: ['#ff4fd8', '#4de8ff', '#ffe14d'],
    wall: '#1a1033',
  },
};

export const CHESS = {
  square: 60, // roughly; it stretches a little so the board ends in whole squares
  frame: 18, // wooden frame around the board
  colors: {
    light: '#eeeed2',
    dark: '#769656',
    frame: '#5a3a22',
    frameLine: '#c9a35a', // thin line between the frame and the squares
    wall: '#3f2817',
  },
};

export const ICE = {
  cracks: 7,
  scratches: 12, // curvy lines left by skates
  colors: {
    ice: '#dcecf5',
    patches: 'rgba(150,195,220,0.35)',
    scratches: 'rgba(110,150,175,0.35)',
    cracks: 'rgba(60,110,140,0.6)',
    snow: '#ffffff',
    snowShade: 'rgba(120,160,190,0.45)',
    wall: '#9cc3d6',
  },
};

export const MOON = {
  craters: 14,
  rocks: 14,
  colors: {
    dust: '#bdbdb7',
    speckles: 'rgba(0,0,0,0.12)',
    craterRim: 'rgba(255,255,255,0.4)',
    craterFloor: 'rgba(0,0,0,0.15)',
    rock: '#7d7b75',
    wall: '#7a7a76',
  },
};

export const TREASURE_MAP = {
  colors: {
    table: '#5a3a22', // shows around the torn edges of the map
    paper: '#ecd9a8',
    paperEdge: '#b08850',
    lines: 'rgba(120,80,40,0.18)',
    stains: 'rgba(140,90,40,0.14)',
    ink: '#6b4a2b', // mountains and compass
    trail: '#8b2e1f',
    x: '#c0281e',
    wall: '#3f2817',
  },
};

export const BRICKS = {
  stud: 32, // distance between studs
  colors: {
    plate: '#f4c430',
    studTop: '#ffd75e',
    studSide: 'rgba(140,90,0,0.45)',
    shine: 'rgba(255,255,255,0.6)',
    wall: '#c2931a',
  },
};

export const LAVA = {
  cracks: 10,
  pulseSpeed: 2, // how fast the glow throbs (0 = still)
  colors: {
    rock: '#574a46',
    rockPatches: 'rgba(0,0,0,0.15)',
    glow: '#ff5a00',
    hot: '#ffd23f', // the bright middle of cracks and pools
    wall: '#2a2220',
  },
};

// Key names are KeyboardEvent.code values: they mean the physical key position,
// so WASD works the same on QWERTY, QWERTZ and AZERTY keyboards.
export const PLAYERS: PlayerConfig[] = [
  {
    name: 'Player 1',
    emoji: '🐱',
    color: '#ff6b6b',
    lane: 0.2,
    controls: { up: 'KeyW', brake: 'KeyS', left: 'KeyA', right: 'KeyD', drift: 'Space' },
  },
  {
    name: 'Player 2',
    emoji: '🐶',
    color: '#4dabf7',
    lane: 0.8,
    controls: { up: 'ArrowUp', brake: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', drift: 'Enter' },
  },
];

# Arena Race

A race car game for one or two players on one keyboard: two cars race three laps round a
track, or one races alone against the clock. Five tracks: a Formula 1 track, a figure 8
with a bridge, a big round twice the size of the window, the spaghetti track, tied in a knot
with five bridges, and a roller coaster with a spiral and a big drop. Watch from above, or ride along behind the car or in the driver's seat.

Play it at https://arena-race.mrpia.ch (you need a keyboard).

It grew out of [arena-starter](https://github.com/mrpia/arena-starter), a starting point for
two-player browser games on one keyboard (TypeScript, Canvas 2D and Vite, no game framework).
Since step 17 the game is drawn in 3D with [three.js](https://threejs.org), its only runtime
dependency. How it grew from there, step by step, with what the kids chose and why, is in
[docs/decisions.md](docs/decisions.md).

```bash
npm install
npm run dev        # opens http://localhost:5173
```

| | Steer | Brake | Drift |
|---|---|---|---|
| Player 1 | A D | S | Space |
| Player 2 | ← → | ↓ | Enter |

Under the **START** button in the middle of the screen, pick 🐱 to race alone or 🐱🐶 for two
players; the cars on the start line follow the choice. The rows below pick the view, the track
and the floor. The page opens with two players (`RACE.firstPlayers`). Then click **START**. After the countdown (3, 2, 1, LOS!) the cars drive
off; before that they can't move. `COUNTDOWN` in `config.ts` sets the texts and times. The lap
each player is on shows next to their name. A lap only counts if you drove the whole way round,
not back and forth over the line. Point the wrong way round the track and a big sign shows on
your part of the screen, "⛔ Falsche Richtung!", counting 3, 2, 1. Turn round in time and it goes
away; otherwise your car is put back in the middle of the road, pointing the right way, standing
still (`WRONG_WAY` in `config.ts`). After the race the start button comes back with the same
choices. On phones and tablets a line above it says you need a keyboard (`RACE.keyboardHint`);
it goes away at the first key press.

During the countdown and the race, a pause button (⏸️) sits at the top in the middle, where the
GitHub icon is otherwise; Escape does the same. It stops everything and opens a menu:
**Weiter** goes on after a short countdown, so everyone has their hands back on the keys, and
**Beenden** stops the race with no winner and no record. Racing alone, the pause doesn't count
toward the time. Texts and the key are in `PAUSE` in `config.ts`.

- **🐱🐶, two players:** the first car to drive 3 laps wins (`RACE.laps`).
- **🐱, one player:** player 1's car races alone against the clock, steered with the arrow keys
  (drift: Enter); W A S D and Space do nothing then (`RACE.soloKeys`). The best time is kept in
  the browser. The track grows with the window, so a bigger window means a longer lap: each track, window size and number of laps has its own record, and so does each steering time
  (`STEERING.time`). Records from before the turbo (step 41) are kept apart from the new ones.

The cars always drive at the same speed (`PLAYER_SPEED` in `config.ts`); left and right
turn a steering wheel little by little, 0.3 s from straight to full lock (`STEERING.time`), and
it swings back the same way when you let go. The car turns as far as the wheel is turned, so a
short tap is a small correction; start turning a little before the corner. Hold brake to drive at
half speed (`BRAKE_SPEED`): half as fast makes the turn twice as tight, and the red lights at the back light up (`CAR.tailLights`). Hold drift while steering and the tires lose grip: the car slides sideways
through the corner, about as tight as braking but faster, and leaves skid marks on the
asphalt (`DRIFT`, `SKID_MARKS`). The longer a drift really slides, the bigger the turbo it charges:
sparks fly from the back wheels, yellow, then orange, then red. Let go of drift and the turbo fires
for 1, 1.5 or 2 s at 1.4 times the speed, with a flame out of the back and "Turbo!",
"Super-Turbo!" or "Mega-Turbo!" on the screen. Drifting again or crashing into a wall ends it
(`TURBO`). Up isn't used yet.

The track row under START shows a small map of each track in `TRACKS` in `config.ts`: the
Formula 1 track (`f1`, the one the page opens with, `FIRST_TRACK`), the figure 8 (`eight`), the
big round (`big`), the spaghetti track (`spaghetti`) and the roller coaster (`coaster`). Each track runs through its points, given as fractions of the arena. Move them
to build your own track: points close together make a tight corner. A track's `size` makes its
arena bigger than the window: the big round has `size: 2`, twice as wide and twice as high, so a
lap takes about 30 s instead of 11 (1280×800 window). The road and the cars keep their size; 2D
and 3D zoom out to show the whole arena, so everything looks smaller there. Off the track the cars drive at
`OFF_TRACK_SPEED`. What all tracks share (width, edge lines, kerbs, colors) is in `TRACK`.

A third number in a point lifts the road off the floor there, in world units:
`[0.5, 0.5, 46]` is 46 high (a car is about 23). Between points of different heights the road
climbs or drops smoothly, as a ramp. That's how the figure 8's bridge works: the road from the
bottom left to the top right climbs over the other road. On a ramp or a bridge, cars drive
between red and white railings and bounce off them. Cars on the floor can't drive into the side
of a ramp, only onto it at the bottom, and under the bridge concrete walls keep them on their own
road. A car on the bridge and a car under it don't bump into each other. Seen from above (2D, 3D),
a car under the bridge is hidden for a moment; riding along behind the car, the camera ducks so it
fits under. `BRIDGE` in `config.ts` has the sizes and colors. Any track can get hills or bridges
this way; where a track crosses itself, one of the two roads must be lifted, or the cars can jump
across. The spaghetti track crosses itself five times: at each crossing one road goes over and
the other under, and going round it's over, under, over, under.

The roller coaster (`coaster: true` in `TRACKS`, "Achterbahn") is a road in the air that holds
itself up (no pillars), and the cars stick to it like magnets: they can't fall off, and railings on both edges keep them on
it. It starts on the floor, climbs a spiral of two and a quarter turns (three roads above each
other), runs along the top at 254, comes down a big drop and, still fast, goes round a loop, upside down at
the top, back to the start. `{ loop: 140 }` in its points makes a loop of radius 140 (280 high) starting at the
point before it; it comes out `COASTER.loopShift` road widths to the left. Downhill the cars get
faster and uphill a little slower (`COASTER` in `config.ts`: gravity, how quickly the engine and
the air bring the speed back to normal, the slowest and fastest speed). Its heights are free, and
the road may lie over itself as often as it likes if each road is high enough above the one below.
It can only be watched from the riding views (🚗, 👀): picking it in 2D or 3D switches to 🚗, and
picking another track afterwards goes back. A lap takes about 30 s at 1280×800.

A low concrete wall (`BARRIER` in `config.ts`) runs around the whole track, with a strip of
grass in between. It's placed automatically from the track's shape, also between two
parts of the track that come close, so there's no shortcut across the grass. Brush against
it and you slide along it; drive into it head-on and you bounce off a little (`BARRIER.bounce`).
Only a hard hit (`BARRIER.crash`) takes the wheel away for a moment and ends a turbo. The
railings on bridges and the walls along ramps work the same way. Beside the road under a
bridge the wall keeps back as far as the walls under it, so the way in is as wide as the way under.

Press the key left of `1` (`§` on Swiss keyboards, `` ` `` on US ones) to show which
keys are held. Use it to check that your keyboard registers both players at once
(up to six keys: steer, brake and drift for each): many laptop keyboards drop keys when
several are held. The same line shows how many frames per second the computer draws
(`fps`); 60 means it keeps up with a normal screen.

The GitHub icon at the top in the middle (before and after a race) opens this repo in a new
tab: read the code, copy it, or open an issue with a bug or an idea (`GITHUB` in `config.ts`).

How to test in the browser, the numbers measured so far and the traps we fell into are in
[docs/dev-notes.md](docs/dev-notes.md). Ideas for livelier, more car-like driving are in
[docs/driving-feel.md](docs/driving-feel.md).

Out of ideas? Ideas for this game are in [docs/BACKLOG.md](docs/BACKLOG.md). Themes, twists and
example prompts for two-player games in general are in arena-starter's
[IDEAS.md](https://github.com/mrpia/arena-starter/blob/master/IDEAS.md)
([IDEEN.md](https://github.com/mrpia/arena-starter/blob/master/IDEEN.md) in German).

## Where things are

- `src/config.ts` – players, emojis, colors, speed, keys, camera views, tracks, floors. Start here.
- `src/race.ts` – how far the race has got (start button, countdown, racing, finished), counting laps and picking the winner.
- `src/player.ts` – driving, steering, braking, drifting, driving up ramps, bouncing off the walls and railings, bumping into each other, and driving along the roller coaster with gravity.
- `src/skidmarks.ts` – the skid marks drifting cars leave behind.
- `src/records.ts` – the best one-player time per track and steering time, kept in the browser.
- `src/coaster.ts` – the roller coaster's road in 3D: where it is at each spot along the lap, which way is up for it, and how much it bends left or right.
- `src/track.ts` – the picked track's shape: a smooth loop through its points with a height at every spot, whether a spot is on the asphalt, where each car is on its own road, and where the wall around the track and the walls along ramps and under bridges go.
- `src/scene.ts` – the 3D scene: the floor, the ramps and bridges, the wall around the track, the skid marks, the sun or moon and its shadows, and the sky.
- `src/cars.ts` – what a car looks like in 3D, with a white helmet for the driver, tipped with the road on a ramp.
- `src/camera.ts` – the 2D and 3D cameras, aimed and zoomed so the floor fits the window, the cameras riding along with each car (ducking under bridges), and the split screen.
- `src/hud.ts` – names, laps, keys, stopwatch, countdown, results and the track map in split screen, drawn flat on top of the scene, and the small maps in the track row.
- `src/floors/` – one file per floor, `track.ts` with the shapes of the race track (kerbs, edges, asphalt, start line), and `index.ts` with the list of floors. The floors draw flat shapes (no pictures: `shapes.ts` has the shared ones) that `scene.ts` lays on the floor, and the track lies on top of them, so every edge stays sharp in every view.
- `src/cssColor.ts` – turns colors from `config.ts` into colors three.js understands.
- `src/input.ts` – keyboard state: `isDown()` for holding, `wasPressed()` for single taps.
- `src/main.ts` – canvas setup, the start button with the rows for players, view, track, floor and time of day under it, the GitHub link, the pause button and menu, and the game loop.
- `index.html` – the page: the two canvases, the buttons, the pause menu and all the styles.

Under START, below the players, a row picks the view: looking straight down (2D), a tilted
camera (3D), behind the car (🚗), and the driver's seat (👀). J and K go back and forward through
them (`VIEW_KEYS`). Behind the car, the camera swings round a moment after the car turns. With two
players the last two split the screen: player 1's car on the left half, player 2's on the right
(`SPLIT_SCREEN`), with a small map of the track at the top in the middle showing both cars
(`TRACK_MAP`). The row only shows before and after a race. Racing alone, J and K also work during
the race; in a two-player race they do nothing until the finish, so nobody switches the other
player's half. `CAMERA` in `config.ts` sets the view the game starts in, and `CAMERAS` how each view
looks: tilt and perspective, or how far behind and how high the camera rides, and how
quickly it swings round. `TIMES_OF_DAY` sets where the sun shines from and how dark the shadows are, `SCENE`
how soft they are and how thick the floor is; `CAR` and `BARRIER` how tall cars and the wall around the track are, and `CAR.steer` how far the front
wheels turn when you steer, and `CAR.lean` how far the body leans in turns and when speeding up
or slowing down (both only a look: they don't change how the car drives).

The row under the tracks picks the floor, one of ten: grass, street, wooden floor, arcade, chess
board, frozen lake, moon, treasure map, brick baseplate and lava. A floor is only paint. The track
lies on top of every one, and the cars drive the same on all of them, ice included. `FLOORS` in
`config.ts` lists them and `FLOOR` sets the one the game starts on; each floor has its own values
there too (`GRASS`, `LAVA` and so on).

The last row picks the time of day: 🌅 morning, ☀️ noon (the look from before), 🌇 evening sun,
🌆 dusk and 🌙 night. Each sets where the light comes from and its color, the light from the sky and from the ground
(which makes sides out of the sun look round), how bright the arena is,
and the sky in the riding views, from the horizon up, with the sun or the moon and stars in it.
Night is moonlit: the track stays readable, and records are the same at every time. At dusk and
at night the cars switch on their headlights (`CAR.headlights`).
`TIMES_OF_DAY` in `config.ts` holds the values and `TIME_OF_DAY` the time the game starts at.

The arena fills the window: a bigger window gives the players more room. Change
`PIXELS_PER_UNIT` in `config.ts` to zoom in or out.

`npm run build` type-checks and writes the static site to `dist/`. Its files are linked as
`/assets/…`, so it has to be served from the root of a web server; `npm run preview` does
that locally. To share the game, send the link at the top.

## Putting it online

The game is a static site on Firebase Hosting, at https://arena-race.mrpia.ch (also
https://arena-race.web.app). It has its own Hosting site, `arena-race`, inside the Firebase
project `modern-ally-102412`, which it shares with math-quizz.

```bash
npm i -g firebase-tools          # once per machine
firebase login --no-localhost    # once per machine
npm run ship                     # builds, then deploys dist/ to the arena-race site
```

`firebase.json` deploys to the target `game`, and `.firebaserc` maps that target to the site
`arena-race`. Keep it that way: math-quizz lives on the project's default site, and a config
without a target could end up there.

Files in `assets/` have a content hash in their name and are cached for a year. `index.html`
is sent with `no-cache`, so the browser asks again on every load and a new deploy shows up
at once. Without it, Firebase Hosting lets browsers keep `index.html` for an hour, and an old
copy can point at a bundle that's no longer there.

Records are saved per browser origin, so the online game keeps its own best times, separate
from the ones on `localhost`.

DNS for `mrpia.ch` is at Infomaniak: `arena-race` is a CNAME to `arena-race.web.app`, as the
Firebase console asked (Hosting → `arena-race` → custom domains). The certificate is
managed by Google and renews by itself.

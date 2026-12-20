# Backlog

Ideas and known issues not dealt with yet. Each one has a short slug, so notes, commits and
new sessions can name it ("backlog: i18n"). When one gets done, it becomes a step in
[decisions.md](decisions.md) and its entry here is deleted.

## driving-feel

The cars feel static in the views that ride along with them, and they could drive more like
real cars. Since steps 26 and 27 the front wheels steer and the body leans; since steps 37 and 38 the
steering wheel turns over 0.3 s. Added 2026-11-21 by the adult as a general wish;
nothing chosen yet. The ideas, how driving works today and the side effects are in
[driving-feel.md](driving-feel.md).

## coaster-loop

Step 50, chosen with step 49 (2026-12-20): a loop on the roller coaster. The car runs upside
down at the top; the road's up turns with it (`coaster.ts` builds `up` from straight up today, so
the loop needs its own), and the camera turns with the car. Skid marks are flat strips across the
road and need checking upside down. The pillars skip spots where the road faces down.

## computer-opponent

A car the computer drives, so one player has someone to race. In step 7 the kids chose racing
alone against the clock instead.

## lap-times

The time of each lap in two-player mode. One-player mode already has a stopwatch and a record
(step 7).

## player-names

Players type their own names in the game instead of "Player 1" and "Player 2", and the
browser keeps them in `localStorage`. Widened on 2026-11-13 by the adult (it was a config
edit before).

- For the kids to decide: where the name fields go (next to the START button and its rows?) and what
  shows when a field is empty.
- `input.ts` blocks Space, Enter and the arrows for the whole page, so it has to skip keys
  typed into a name field, or names can't have a space and the cursor can't move.
- Names are kept per browser and origin: the online game and `localhost` keep their own, and
  a shared computer remembers the last players.
- A length limit keeps the HUD readable (see `hud-on-phones`).
- It also replaces the English word "Player" that `i18n` would otherwise translate.

## i18n

Let players pick the game's language: FR, DE, IT or EN. Added 2026-11-12 by the adult.

- Today the texts the kids see are German (in `config.ts`), but some HUD labels are English
  ("Player 1", "steer: …").
- To decide: a language row under START (next to the view and the floor), the browser's
  language, or both. The choice could be kept in `localStorage`.
- Cost: every text exists four times, and the kids edit those texts. A type can make a
  missing translation fail `npm run typecheck`.
- Open: who writes the FR and IT texts.
- Precedent: math-quizz has FR/DE/EN dictionaries plus a `translate()` function, no library
  (its `docs/roadmap.md`, item 7).

## touch-controls

Buttons on the screen, so one player can drive on a phone or tablet. Left open in step 11,
which added the keyboard hint instead.

- One-player mode fits a phone; two players on one phone screen would be cramped.
- In two-player mode, touch against keyboard wouldn't be equally strong (see `CLAUDE.md`).

## game-name

"Arena Race" for now, to match the repo and the domain (step 10). The kids may still pick a
name of their own. Whatever it becomes, keep the `localStorage` prefix `arena-starter.record`
in `records.ts`, or the saved best times are lost.

## fair-start

Known issue: in two-player mode the cat starts on the inside of turn 1 (a left-hander), a
small advantage. The suggestion was to swap start places between races.

## resize-mid-race

Known issue: resizing the window during a race moves the track under the cars. They're only
put back on the start line before the start. Since step 31 each car keeps the same share of the
way round its own road, so a car under the bridge stays under it; after a big resize a car can
still end up far from its road, in the wall, or pulled across by the railings.

## hud-on-phones

Known issue: on a 390 px wide phone the two player names in the HUD overlap. It only matters
once `touch-controls` lets someone play on a phone. The GitHub icon in the middle of the top
line (step 14) runs into the lap counters sooner: below about 643 px with two players and
the default names, earlier with longer names.

## narrow-windows

Known issue, measured in steps 15, 29, 30 and 31:

- Since step 31 START has four rows under it (players, view, track, floor). They fit every window
  measured from 1366×768 down to 800×600, and 420×800 and 390×844. At 320×568 the floor row's
  second line is 53 px off the bottom, and at 568×320 (a phone held sideways) the track and floor
  rows are off the screen.
- On a 390 px phone the floor row wraps onto two lines (7 and 3 floors).
- With the keyboard hint (phones and tablets), START and its rows sit 45 px lower (measured in step
  30, with three rows).

## start-rows-cover-grid

Known issue since steps 30 and 31: in 2D and 3D, the track and floor rows under START lie over the
cars on the F1 track's start line (bottom middle) at 1280×800 and 1024×600. The 🐱/🐱🐶 row still
shows which kind of race is on, and the riding views show the cars. Possible fixes: track and floor
in one row, or the rows beside START instead of under it.

## narrow-bridge

Known issue since step 31: the track is 16% of the arena's height wide, but the cars keep their
size. In windows less than about 654 px tall the railings on the figure 8's bridge are closer than
the start lanes: at 1024×600 a car's middle gets 19 units from the middle of the bridge, and the
lanes are 21 out, so cars in their lanes get squeezed inward where the ramp starts (bouncing if
they keep steering out), and two cars side by side bump on the bridge. Worked out from
`TRACK.width`, `CAR.width` and the start lanes, and seen with a test car at 1024×600.
The spaghetti track (step 40) has five bridges, so it shows more there: at 1024×600 a test car on
autopilot bounced off the railings 52 times a lap in lane 0.2 and 20 times in lane 0.8 (none in the
middle). From 1280×800 up, none. Since step 43 a car brushing a railing slides along it instead
of being thrown back, so it should hurt less; not measured again with the autopilot.

## no-webgl

Known issue since step 17: the game needs WebGL 2 (three.js does). Without it, three.js stops
with "Error creating WebGL context", `main.ts` never runs, and the page shows only empty buttons
(tried by hiding WebGL from a test browser). A German message in `config.ts` saying the browser
can't show 3D would be friendlier.

## follow-camera

A camera for 2D and 3D that follows the cars on a big track (`size` above 1 in `TRACKS`), instead
of zooming out until the whole arena fits. Option 4b when the kids chose a bigger world (step 33);
they started with the zoom. With two players it needs a choice: split screen in 2D too, or a zoom
that keeps both cars on screen. The track map (`TRACK_MAP`) would then be useful in every view.

## big-track-pause

Since step 33 picking the big round freezes the game for a moment. Step 36 took out most of it
(the floor picture): on the adult's card the longest frame went from 0.77 to 0.20 s on grass and
0.65 to 0.20 s on lava (picking the floor on the big round: at most 0.29 s, on bricks). What's
left is mostly building the track and its wall of 1103 spots (about 0.3 s measured in step 33). Small
enough to leave unless the kids notice.

## real-gpu-speed

Measured on the adult's computer (AMD Radeon 780M): in the driver's seat 57 to 60 frames per
second on every floor (step 18; lava since step 19); on grass and lava 60 in 2D and 3D; in split
screen 60 in both riding views on every floor (step 21). Not measured: older
or weaker computers, like school laptops. The debug line (key left of 1) shows frames per
second. If it's slow, things to try (none measured yet): a smaller shadow map (`sun.shadow.mapSize` in `scene.ts`), and
turning off antialiasing in `scene.ts`. `SCENE.shadowSoftness` doesn't change the cost: the
shadow is sampled the same number of times whatever the softness.

## prettier-shadows

Left over from step 48 (2026-12-20), offered to the kids but not chosen yet:

- Softer and sharper shadows: a 4096 shadow picture instead of 2048 (today about 0.6 world units per
  shadow pixel, blocky up close in 👀). Costs memory and time on every frame; measure on the real card.
  `PCFSoftShadowMap` is gone in three.js 0.187 (`dev-notes.md`).
- A dark patch on the road right under each car, so it looks like it sits on the road. Cheap.
- Realistic (PBR) materials: shinier cars, but every floor's colors shift and it costs the most.
- A low sun (evening, dusk) may show shadow artifacts while driving; not checked at full speed.

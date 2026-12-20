# Decision log

What the kids asked for, what was chosen and why, oldest first. Steps 1 to 13 happened on
2026-11-12 and steps 14 to 16 on 2026-11-13; later steps give their date. Steps 1 to 7 were
built on the `team-orange` branch of `mrpia/arena-starter`, which then became this repo
(step 8).

## 1. A top-down car race (commit `12c864a`, together with step 2)

**Asked:** turn the arena game into a top-down car race with laps. Four kids were there.

- Two cars, and the kids take turns. Four cars at once was rejected: the keyboard gets
  crowded, and many laptop keyboards drop keys when lots are held.
- Steering like a real car (left and right turn the car) but at a constant speed, with no gas
  or brake: the kids found that simpler. Known downside: when the car drives down the screen,
  left and right feel swapped.
- The car is drawn from above in the player's color, with the animal emoji as the driver. The
  🏎️ emoji was rejected because it's drawn from the side: turned to face up, it lies on its side.
- The game starts in the 2D view.

## 2. F1-style track, grass slows you down (commit `12c864a`)

**Asked:** grass should slow the cars down. Partway through, the kids added: "like a Formula 1
track, with tight corners".

- The track is a smooth curve (centripetal Catmull-Rom) through `TRACK.points`, given as
  fractions of the arena. Kids can design their own track by moving points; points close
  together make a tight corner. A first version, a ring with rounded corners, was dropped
  because it had no tight corners.
- Layout: start/finish straight at the bottom, driven left to right (so the lap runs
  anticlockwise on screen), a fast turn 1, a hairpin top right, a chicane, tight corners top
  left.
- Width is 16% of the arena height, so the shape stays the same at every window size. At 20%
  the track looked like a blob and the two sides of the hairpin almost touched.
- Off the track the cars drive at 45% speed. What counts is the spot under the car's middle.
- The track is painted on top of every floor, and a new grass floor is the default.
- Asphalt is drawn as strips between neighboring points plus circles on each point: clean
  edges, and no holes where strips fold over in tight bends. Kerbs only appear on sharp bends,
  and single stray kerb stripes are dropped.
- Fixed along the way: the lava and arcade painters left glow and transparency switched on,
  which tinted the track. Each floor painter now gets its own `save()`/`restore()`.

## 3. Start button and countdown (commit `fe7c5d9`)

**Asked:** a countdown "3, 2, 1, los" (go), and a start button to press first.

- A big on-screen button, clicked with the mouse. Space and Enter are game keys, and the game
  swallows them so the page doesn't scroll.
- The cars can't move before LOS!, so pressing early gives no advantage.
- Clicking start puts the cars back on the start line. That also covers a window resized
  before the start.

## 4. Tire walls (commit `778b104`)

**Asked:** walls of old tires that you bounce off, so nobody can take a shortcut across the
grass. The reason the kids gave: fairness.

- Tires are placed automatically from the track's shape, around everything within reach of
  the track (asphalt plus a strip of grass). Where two far-apart parts of the track come
  close, a row goes on the line between them. The two sides of the hairpin had only about
  40 units of grass between them; cutting across there would have skipped about a fifth of
  a lap. Placing tires by hand was rejected: the one gap you forget is the one a kid finds.
- Bouncing reflects the car's speed (factor 0.8), then the car slides back for 0.3 s before
  driving again. A car always drives at full speed, so without the slide it would drive
  straight back into the wall and you'd barely see a bounce.
- Hopping cars bounce too (a hop flew about 150 units, enough to jump the hairpin).
- The grass strip was raised from 28 to 40 units during the build, without being asked. With
  28, a car (radius 24) touched the tires (radius 9) before its middle was on the grass, which
  would have cancelled "grass slows".
- Checked with a leak test (see dev-notes.md): no way past the walls at window sizes
  1024×600, 1280×800, 1366×768 and 1920×1080.

## 5. Three laps and a lap counter (commit `8c3bda8`)

**Asked:** three laps to win (the first plan said four), and show each player's laps.

- Laps are counted through four stretches of track that must be driven in order. Driving
  backwards takes stretches away, so going back and forth over the line, or a lap backwards,
  earns nothing.
- "Runde 2/3" (lap 2 of 3) next to each name, then "🏁 Ziel!" (finish). The race ends when the first car finishes.
  That was a proposal nobody objected to.
- If both cars finish in the same 1/60 s step it's "Unentschieden!" (a draw). Otherwise player 1 would
  win every dead heat just by being first in the list.
- New texts are in German, in `RACE` in `config.ts`.

## 6. Brake and drift (commit `27e2b7c`)

**Asked:** a brake, because some corners are too tight, linked with drifting. Four proposals
were discussed. The kids picked brake on S/↓ and drift on Space/Enter in place of hopping,
with skid marks on the asphalt while drifting.

- Brake: half speed while held. Turning radius is speed divided by turn rate, so half speed
  means a turn twice as tight.
- Drift: while held, grip drops from 12 to 4 and the nose turns at 250°/s instead of 180°/s.
  The car slides about 44° sideways and gets round as tightly as when braking, but about 40%
  faster, and it's harder to control. On purpose: drifting pays off for those who master it.
- Skid marks come from the back wheels, only while drifting on asphalt. They fade after 8 s
  and are cleared for each new race.
- Hopping was removed completely: height, shadow, jumping over the other car.
- Discussed but not chosen: a turbo after a drift, with sparks.
- Up to six keys can now be held at once. Checking the keyboard with the § key first is
  recommended.

## 7. One or two players (commit `9ef4a00`)

**Asked:** two buttons at the start, "Start 1 Spieler" and "Start 2 Spieler" (1 player,
2 players).

- One player races against the clock. The kids picked that over a computer-driven opponent.
  The cat drives alone from the middle of the start line, steered by either side's keys.
- Stopwatch and record on the right of the top bar. At the finish the time is shown big, with
  "🏆 Neuer Rekord!" (new record) when it beats the record.
- The record is kept in `localStorage`, one per window size, number of laps and track shape
  (a hash of `TRACK.points`). The track grows with the window, so a bigger window means a
  longer lap, and records from different sizes can't be compared.
- After every race both start buttons come back. They replace the earlier "Nochmal" (again) button.

## 8. A repository of its own

The `team-orange` branch of `mrpia/arena-starter` was pushed as `master` of
`mrpia/arena-race`, which is public. `arena-starter` keeps its `team-orange` branch.

Later the same day `team-orange` was deleted from `arena-starter`, which now has only
`master`. Nothing was lost: every commit of the race game, including the ones named in this
log, is on `master` here.

## 9. Online at arena-race.mrpia.ch

**Asked (by the adult, not the kids):** build the game and put it online at
https://arena-race.mrpia.ch, the same way math-quizz is at https://math-quizz.mrpia.ch.

- Firebase Hosting, like math-quizz: one login and one console for both. The game is a static
  bundle (about 12 kB gzipped), so no server is needed.
- A second Hosting site, `arena-race`, in math-quizz's Firebase project `modern-ally-102412`,
  rather than a project of its own. The free Hosting quota is per project, so the two share it.
- `firebase.json` deploys to a deploy target, `game`, that `.firebaserc` maps to the site
  `arena-race`. Firebase recommends targets for projects with several sites. Here they also
  keep a deploy away from math-quizz, which is the project's default site.
- Cache headers copied from math-quizz: `assets/**` immutable, `/` and `/index.html`
  `no-cache`. math-quizz's service worker and manifest were not copied: this game isn't a PWA.
  Neither was math-quizz's rewrite of every path to `index.html`: this game has no routes.
- Deploys are manual with `npm run ship`, as for math-quizz. No deploy on push.
- Not done in this step: renaming "Arena Starter" (page title, `package.json`), and a hint
  for visitors on phones or tablets, who can open the page but can't drive.

## 10. Called "Arena Race", for now

**Asked (by the adult):** stop calling the game "Arena Starter".

- "Arena Race", to match the repo and the domain. The kids may still choose a name of their own.
- Changed: the page title (the browser tab, bookmarks and link previews), the README and
  CLAUDE.md headings, and the name in `package.json` and `package-lock.json`.
- Not changed: the `localStorage` prefix `arena-starter.record` in `records.ts`. A new prefix
  would lose every saved best time.

## 11. A keyboard hint on phones and tablets

**Asked (by the adult):** a hint for visitors on phones or tablets, who can open the online
game but can't drive.

- A line above the start buttons: "⌨️ Zum Fahren brauchst du eine Tastatur." (you need a
  keyboard to drive). It's in `RACE.keyboardHint`, so the kids can reword it.
- It shows where the main pointer is a finger (the CSS media feature `pointer: coarse`), so
  computers with a mouse or trackpad never see it. A tablet with a keyboard sees it until the
  first key press; then it's gone until the page is reloaded.
- It sits inside the start buttons' box, so it comes and goes with them.
- The start buttons still work on phones: someone with a Bluetooth keyboard can play.
- Not chosen yet: touch controls that would let one player drive on a phone. That's a game
  feature, for the kids to decide.

## 12. Idea files left to arena-starter

**Asked (by the adult):** remove `IDEAS.md` and `IDEEN.md` here, keep them in arena-starter.

- They described the original arena starter, hopping included, which step 6 removed, so they
  misled more than they helped. They were unchanged since the first commit and are identical
  to the copies on arena-starter's `master`.
- The README now points to `docs/BACKLOG.md` for ideas for this game, and to arena-starter's
  copies for general ones.

## 13. Fewer docs files

**Asked (by the adult):** fewer files in `docs/`; a committed handover file seemed unneeded.

- `handover.md` repeated the README, this log and git, and its "state after step N" line had
  to be edited every step. Dropped. What only it had moved: the measured numbers and the
  Firebase CLI notes to `dev-notes.md`, the known issues to `BACKLOG.md` (`fair-start`,
  `resize-mid-race`, `hud-on-phones`, `game-name`), the DNS setup to the README.
- The rules for working with the kids, git and checking a change moved from
  `working-agreements.md` into `CLAUDE.md`, which every session loads by itself. Before, a
  session only saw them by following a chain of links. The rest of that file (test recipes,
  traps) is now `dev-notes.md`.
- `docs/README.md` only listed the other files; `CLAUDE.md` does that now. Dropped.
- Left in `docs/`: this log, `BACKLOG.md` and `dev-notes.md`.

## 14. A GitHub icon at the top

**Asked (by the adult):** a GitHub icon in the top row that links to the repo, so players
can report bugs, suggest features, or copy the code. The kids might want to look at the code
they helped make.

- The top line is the HUD (names, laps, keys); the buttons are a column on the left. Two
  places were offered: the middle of the top line, or under the floor button. The adult
  picked the top line. The icon leaves the game, so it stays apart from the buttons that
  change it.
- Same white rounded square as the 2D/3D and floor buttons, with the GitHub mark inside. There
  is no GitHub emoji, so the mark is an inline SVG copied from `@primer/octicons` 19.15.1
  (`mark-github-16.svg`, MIT).
- It opens in a new tab, so a race in progress isn't lost. After a click it lets go of
  focus, like the buttons. Enter, player 2's drift key, can't open it anyway: `input.ts`
  blocks the key's default action.
- The URL and the German tooltip ("Der Code des Spiels auf GitHub") are in `GITHUB` in
  `config.ts`.
- Reading and downloading the code needs no account. Opening an issue or forking does, and
  GitHub accounts are for people aged 13 and up (GitHub Terms of Service, "Account Terms"),
  so the kids' issues go through an adult.
- Anyone playing the online game can now reach the repo and open issues.
- Side effect: below about 643 px window width (two players, default names) the icon
  overlaps the lap counters. Noted under `hud-on-phones` in the backlog.

## 15. Every floor can be picked before the race

**Asked (by the adult):** fix a bug found while testing step 14. With the start buttons on
screen, the open floor row ran under "Start 1 Spieler", and in a 1280×800 window the button
caught the clicks meant for five of the ten floors (Frozen lake to Lava). They could only be
picked during a race.

- The left column (`#side-controls`) now has `z-index: 1`, so it and its floor row lie on
  top of the start buttons. Giving the row a `z-index` alone wouldn't work: the column's
  `transform` makes it a layer of its own, and the start buttons, later in the page, cover
  that whole layer.
- While the row is open it covers part of "Start 1 Spieler". It closes after a pick or a
  click anywhere else, as before.
- Not chosen: wrapping the row into two lines or opening it as a column. Both change how the
  picker looks, and two lines would still reach the start button at 1280 px.
- Where the side buttons and the start buttons overlap (narrow windows), the side buttons are
  now on top; before, the start button hid most of them. The overlap itself is still there:
  see `narrow-windows` in the backlog.

## 16. No changelog: this log is the history

**Asked (by the adult):** should the repo get a `CHANGELOG.md`?

- No. This file already has every change with its reason. A changelog would repeat it and
  add one more file to update in every step, the kind of overlap step 13 removed.
- A changelog lists changes by release, and there are none: no git tags, no GitHub releases,
  `package.json` still at `0.1.0`. When to introduce versions and releases is the adult's
  call, so there are no deploy tags either for now.
- Instead the README now links to this file near the top, so visitors who come through the
  GitHub icon (step 14) find the history.
- Known gap: nothing records which commit is online. Deploys stay manual (`npm run ship`).

## 17. Real 3D with three.js, part 1 of 3 (2026-11-21)

**Asked (by the adult; the kids weren't there):** proper 3D rendering, so the game looks better
with shadows and 3D cars, and then a behind-car or in-car camera with split screen.

- Three ways were discussed: fake 3D in the canvas (shadows and box-shaped cars, no new
  dependency, no camera behind the car), a throwaway prototype of the chase camera first, or
  moving to three.js in steps. The adult picked the steps: (1) the same game and views drawn in
  3D with shadows, (2) a chase or in-car camera for one player, (3) split screen. This is part 1;
  the other two are `chase-camera` and `split-screen` in the backlog.
- three.js 0.187.0 is the game's first runtime dependency. Until now `CLAUDE.md` said "no other
  runtime dependencies"; the adult agreed to change that. The built game grew from about 12 kB to
  157 kB gzipped (Vite's count). A bare three.js scene measured beforehand was 123 kB.
- Said before building, still open for part 2: the track was designed to be read from above
  (hairpin and chicane radius about 45 units, the car 60 long), so from behind the car you see a
  corner only once you're in it. The emoji drivers are flat pictures. Split screen hides the
  other car.
- Floors and track: the painters now draw in world units onto a picture that lies on top of a
  slab, instead of every point going through `project()`, which is gone. Lava's glow pulses, so
  lava is painted again for every frame (`moves` in `FLOOR_LOOKS`). Canvas glow (`shadowBlur`)
  ignores scaling, so painters use `glow()` from `floors/shapes.ts`.
- Tires are real rubber rings, stacked two high (`TIRES.stack`), that cast shadows. The floor
  under each one is painted dark (`TIRES.colors.inside`), which shows through the hole.
- Cars: a body with the old outline (square back, pointy front), round wheels, the stripe and
  a windshield. Heights are in `CAR`. The emoji driver is a picture that always faces the
  camera, so it looks as before from above and sits upright in the tilted view.
- Sun and shadows: `SCENE` in `config.ts`. In full sun the floor shows exactly its painted
  colors; in a shadow, and on sides facing away from the sun, it is `shadowDarkness` darker.
  Default: sun from the top left, 40° high, shadows 50% dark. At 55° the shadows hid under the
  cars and could hardly be seen.
- Cameras: `CAMERAS` now has a tilt and a field of view (`fov`). 2D looks straight down with no
  perspective. 3D is tilted 30° with a 40° view: the far edge is 74% as wide as the near edge
  (70% before), close to the old look. Each camera zooms so the floor and its front side just
  fit between the HUD and the bottom of the window. The slab is 40 units thick so its front
  still shows at that tilt.
- The arena is sized from the window exactly as before (1280×800 still gives 966×652), so saved
  records still count. `ARENA_SQUASH` in `camera.ts` keeps the old 3D view's number for that.
- Skid marks fade smoothly instead of in four steps. They're thin strips just above the floor.
- The HUD has its own see-through canvas on top of the scene. `render.ts` became `hud.ts`.
- The debug line (key left of 1) also shows frames per second, so speed can be checked on a
  real computer.
- Tires use 6 × 14 segments (168 triangles each) instead of 8 × 20 (320): at about 18 pixels
  wide they still look round, with half the triangles. In the test browser that only raised the
  speed from 5.0 to 5.7 frames per second.
- Checked: typecheck; both views at 1280×800 and 1024×600; grass, lava and arcade; two players
  driving and drifting (skid marks, cars facing the way they drive); a one-player race to the
  result screen; a resize before the start.
- Not checked: speed on a real graphics card. The test browser draws WebGL in software
  (SwiftShader): there the new version ran at about 5 frames per second and the old one at 56.
  A profile showed JavaScript at about 1% of each frame, the rest waiting for the software
  renderer, and an empty WebGL page ran at 57. So the number says little about real computers,
  but it is unmeasured.
- No fallback for browsers without WebGL 2 (three.js needs it): the game doesn't start. See
  `no-webgl` in the backlog.

## 18. Riding along with the car, part 2 of 3 (2026-11-21)

**Asked (by the adult):** part 2 of the move to 3D (step 17): a camera behind the car or in it.

- Three choices, all decided by the adult. Views: both, behind the car and the driver's seat
  (rather than only one of them). Following: the camera swings round a moment after the car
  turns (rather than locked behind the nose, where the whole world spins at 180°/s, or along
  the direction of travel, which would whip round 180° when the car bounces back off the tires).
  Two players: these views are for racing alone until the split screen of part 3 (rather than
  following the cat in a two-player race too, which would be unfair, or doing part 3 now).
- `CAMERAS` has two more entries, and the camera button goes through all four: 2D, 3D, 🚗 behind
  the car, 👀 driver's seat. The emoji names fit the button, as 2D and 3D do.
- Behind the car: 140 units back, 65 high, looking at the floor 100 ahead, `swing` 0.25 s. The
  camera keeps its distance to the car; only the way it looks lags behind the nose. A first try
  (110 back, 45 high) put the horizon near the middle of the screen and the car filled a quarter
  of its width.
- Driver's seat: 26 above the middle of the car, looking at the floor 220 ahead, turning exactly
  with the nose. The car's own emoji driver and windshield are hidden (`inside`): the emoji sat
  where the camera is, and the dark windshield covered the bottom of the view. You see the nose
  with its stripe and the front wheels.
- Starting a two-player race while riding along switches to 3D, and during that race the button
  skips the riding views. Before the race, with two cars on the grid, they can be tried; they
  follow the cat. A new race or a new view puts the camera straight behind the car instead of
  swinging round to it.
- Behind the arena there's sky (`SCENE.sky`) in the riding views; the overviews keep the dark
  page color. The HUD text got a soft dark edge so it stays readable over the sky.
- Floor sharpness stays at 2 pixels per world unit. 4 was tried: the edge lines got only a little
  crisper close to the car, and on lava the game dropped from 8.6 to 1.3 frames per second.
- Measured on the adult's graphics card (AMD Radeon 780M, reached from WSL; recipe in
  dev-notes.md), in the driver's seat: 57 to 60 frames per second on every floor except lava,
  7.9 on lava. Lava is as slow in 2D and 3D (8.6): it is painted again every frame since
  step 17. The adult saw 7 fps in the driver's seat and offered to drop slow floors; lava is the
  only one, and step 19 fixes it instead.
- Checked: typecheck; all four views; steering left behind the car (the car turns first, the
  camera follows, and is straight behind again 1.5 s after letting go); the two-player switch to
  3D and the button skipping the riding views during that race.
- Not checked: how the swing and the driver's seat feel to the kids, and whether anyone gets
  queasy. `swing`, `behind`, `height`, `lookAhead` and `fov` are the values to play with.

## 19. Lava at full speed again (2026-11-21)

**Asked (by the adult):** the driver's seat ran at 7 fps; drop slow floors if that helps.

- Measured on the adult's graphics card: only lava was slow, at about 8 fps in every view; the
  other nine floors ran at 57 to 60. Since step 17 lava was painted again every frame (about 2.5
  million pixels with canvas glow, then sent to the graphics card) so that its glow could throb.
- Lava stays: it can be fixed without losing it or its throbbing. The rock is painted once into
  the floor picture as before. The cracks and pools are painted once, at full brightness on
  black, into a second picture that the scene adds on top as light of its own (three.js'
  `emissiveMap`). Each frame only that light's strength changes, between 0.6 and 1 at
  `LAVA.pulseSpeed`, as before.
- Floors get an optional `glow` painter in `FLOOR_LOOKS` for this; the `moves` flag is gone. The
  track is cut out of the glow picture, so the glow stays under the track as before.
- Small differences: the halo round the cracks now gets brighter and dimmer instead of wider and
  narrower, and car shadows no longer darken the glow.
- After: lava at 59 to 60 fps in 2D, 3D and the driver's seat on the adult's card. Choosing the
  lava floor (or resizing the window on it) paints both pictures once.
- Checked: typecheck; lava in 2D, 3D and the driver's seat looks as before; the glow doesn't
  shine through the track.

## 20. A helmet instead of the animal driver (2026-11-21)

**Asked (by the adult):** take the emoji drivers out of the 3D cars, they feel weird now.

- The emoji was a flat picture that always turned to face the camera. From above it looked as
  before, but in the tilted and riding views the cat looked at you from every side, even from
  behind the car.
- Two choices, both decided by the adult. Where: only out of the cars (rather than also out of
  the HUD and the result line, or hidden only in the riding views). The HUD still says
  "🐱 Player 1" and the winner's line "🐱 Player 1 gewinnt!". In the seat: a white helmet with a
  dark visor (rather than nothing, or a helmet in a darker shade of the car's color).
- Said before building: the kids chose the animal drivers in step 1 and weren't there for this.
  The README and comments that called the players "the cat" and "the dog" now say player 1 and
  player 2.
- The helmet is a ball half sunk into the car, a bit behind the middle where the emoji sat,
  `CAR.helmetSize` (0.45) of the car's width across. The visor is a slice of a slightly bigger
  ball on its front, so from straight above (2D) the helmet is just a white ball. In the driver's
  seat it's hidden, like the emoji was. `CAR.colors.helmet` and `visor` set the colors.
- Checked: typecheck; all four views; lava; the visor seen from the front (with a test camera in
  the page, recipe in dev-notes.md). On the adult's graphics card 60 fps in every view, the same
  as the step before.
- Not checked: what the kids think of losing their animals in the cars.

## 21. Split screen, part 3 of 3 (2026-11-21)

**Asked (by the adult):** part 3 of the move to 3D (step 17): two players, each with their own
riding-along view, on one screen.

- Two choices, decided by the adult. Layout: side by side, player 1 on the left and player 2 on
  the right (rather than one above the other). It matches where the kids sit and which keys they
  use, and the HUD stays where it was. Views: one camera button for both halves (rather than each
  player switching their own half). The adult also asked for J/K keys to switch views outside a
  race, and the four views as buttons next to the start buttons: that is step 22.
- In 🚗 and 👀 with two cars in the game, each half has its own camera following its own car and
  swinging round on its own. A line `SPLIT_SCREEN.gap` (4) pixels wide, in the page's color,
  separates the halves; at 1280×800 each half is 638×800. Racing alone, the riding views fill the
  screen as before. 2D and 3D stay one view of the whole arena.
- The rule from step 18 is gone: a two-player race no longer switches 🚗 and 👀 to 3D, and the
  camera button goes through all four views at any time.
- Each half keeps the view's `fov`, which is measured top to bottom: the car looks as big as
  before, but a half shows less to the sides than the whole screen did.
- The scene is drawn twice per frame, once per half. The shadows are worked out once, before the
  first half (`shadowMap.autoUpdate` off). In the driver's seat each half leaves out only its own
  car's helmet and windshield: they sit on a layer of their own (1 for player 1, 2 for player 2),
  and that driver's-seat camera doesn't look at that layer. Hiding them (`visible`) would also have
  taken their shadows out of the shared shadow picture, so the other half would have missed them.
- Countdown, winner's line and start buttons stay in the middle, over the line between the halves.
- Said before building: each player sees only their own half, so not the whole track, and the
  other car only when it's close. Only the lap counters tell who leads. A map of the track would
  be its own step (`track-map` in the backlog).
- Known: the camera and floor buttons on the left lie over player 1's half; player 2's half has
  nothing on it (`split-buttons` in the backlog).
- Measured on the adult's graphics card with both halves riding along: 60 fps in 🚗 and 👀 on
  every floor, and in 👀 on lava also at 1.5 and 2 times the pixel density (HiDPI screens).
- Checked: typecheck; all four views with two cars on the grid; a two-player race in 🚗
  (countdown, each half following its car through opposite turns, the result); racing alone in 🚗
  fills the screen; lava in 👀.
- Not checked: how the narrow halves feel when the kids race, and whether corners come into view
  too late. A bigger `fov` in `CAMERAS` shows more.

## 22. Picking the view before the race (2026-11-21)

**Asked (by the adult, with step 21):** one view for both halves, but also a way to pick it before
starting the race, and the keys J and K to switch views, one each way.

- Two follow-up questions, decided by the adult. J and K work only outside a race, before the
  start and after the finish (rather than at any time): during a race either kid could switch
  both halves, and J and K sit nearer player 2's hand. "Pick before starting" means the four views
  as buttons next to the start buttons (rather than only keeping the view picked before the start,
  which step 21 already does).
- J goes one view back, K one forward, round and round through 2D, 3D, 🚗 and 👀, like the camera
  button (`VIEW_KEYS` in `config.ts`). The camera button on the left still works at any time.
- Under the start buttons a dark row shows the four views between the key caps "J" and "K". The
  view you're in has the yellow outline the floor row uses. The row hangs below the start buttons
  instead of joining their group: one more row in the group would have pushed the buttons up into
  the winner's line.
- The test-car recipe in dev-notes.md used J and K, which now switch the view; it suggests other
  keys.
- Checked: typecheck; J and K forward, back, and round from 2D to 👀; clicking a view in the row;
  J and K doing nothing during the countdown and the race, and working again after the finish;
  the row and the winner's line at 1280×800; the row at 1024×600 and 420×800 (start buttons
  stacked).
- Not checked: speed (nothing in the 3D scene changed), and whether the kids notice the key caps.

## 23. A small map of the track in split screen (2026-11-21)

**Asked (by the adult):** a small map of the track for split screen (`track-map` in the backlog).

- One choice, decided by the adult: one map at the top in the middle, over the line between the
  halves and just under the GitHub icon (rather than at the bottom in the middle, or one in each
  half). In the riding views that part of the screen is sky, so the map hides nothing of the road,
  and it covers both halves equally.
- Defaults, said before building: only in split screen (two cars in 🚗 or 👀), not in 2D, 3D or
  racing alone; north up as in 2D, not turning with the car; the track with white edges, the
  start/finish line in yellow, and a dot in each car's color with a point showing which way it
  drives. `TRACK_MAP` in `config.ts`: 200 pixels wide, the height follows the arena.
- Said before building: the dots show where the cars are, not who's ahead. A car a lap behind can
  sit on the same spot; only the lap counters tell.
- In small windows the map shrinks: at most a quarter of the window's width, and always above the
  winner's line. Below 40 pixels wide it's left out, so a `TRACK_MAP.width` under 40 turns it off.
- Speed: the map (with its dark box) and each car's dot are painted once into small pictures and
  only copied each frame. A first version drew the box and the dots as shapes every frame. In one
  of the two test-browser setups on the adult's card (with Chrome's Vulkan feature, as
  `fps-per-view.cjs` starts it) that dropped split screen from 60 to about 45 fps; copying pictures
  costs nothing measurable there. After: 60 fps in both riding views, on grass and lava, in both
  setups.
- Checked: typecheck; the dots on the grid and in a race against the cars' real positions in the
  scene (blue within 2 pixels; red off by the distance it drove before the screenshot); the dots
  pointing the right way; the map at 1280×800 and 1024×600, clear of the countdown and the
  winner's line; no map in 2D or racing alone.
- Not checked: whether the kids look at it while racing.

## 24. Pause and quit, and no GitHub icon while racing (2026-11-21)

**Asked (by the adult):** hide the GitHub icon while playing, and put a pause/quit button at the
top in its place.

- Three choices, decided by the adult. One ⏸️ button that pauses and opens a menu with "Weiter"
  (go on) and "Beenden" (quit), rather than two buttons on top, where one wrong click would end the
  race. Going on starts with a countdown, rather than straight away, so the player who used the
  mouse has their hands back on the keys. Escape also pauses and goes on (rather than P, or the
  button only).
- During the countdown and the race the ⏸️ button sits where the GitHub icon was; before and
  after a race the GitHub icon is back.
- While paused, the cars, the countdown, the stopwatch and the fading of the skid marks stand
  still. The race clock also waits through the countdown after the pause, so racing alone the
  pause doesn't count toward the time or the record. Paused during the start countdown, that
  countdown begins again from 3.
- "Beenden" stops the race with no winner and no record: the cars go back on the grid, and the
  start buttons, the view row and the GitHub icon come back.
- The camera and floor buttons still work while paused; J and K don't (they only work outside a
  race).
- Texts and the key are in `PAUSE` in `config.ts`.
- Checked: typecheck; GitHub icon and pause button before, during and after a race; Escape pausing
  (cars and race clock unchanged 1.5 s later) and going on (a countdown, the clock waiting until
  "LOS!"); the button with "Weiter" and "Beenden" (cars back on the grid, clock at 0); pausing
  during the start countdown; the pause button above the map in split screen.
- Not checked: speed (the 3D scene didn't change; the button and the menu are page elements).

## 25. The camera button opens a row of views (2026-11-21)

**Asked (by the adult):** let the views button on the left open all its choices, like the floor
button.

- A click on the camera button opens a row of the four views (2D, 3D, 🚗, 👀) to its right, with
  the current one outlined; picking one switches to it and closes the row. Before, each click went
  on to the next view.
- Defaults, said before building: switching now takes two clicks, but goes straight to any view.
  Only one row is open at a time: opening one closes the other. Clicking elsewhere, clicking the
  button again or pressing Escape closes it. The button still works during a race, as before; an
  open row lies over player 1's half until you pick (`split-buttons` in the backlog). Escape during
  a race closes an open row and also pauses, as it already did for the floor row since step 24.
- Both buttons share the same code now (`sidePicker()` in `main.ts`) and the same look (`.picker`
  in `index.html`). J, K and the row under the start buttons stay in step with the button.
- The frame-rate scripts in the handover folder clicked the camera button to step through the
  views; they press K now.
- Checked: typecheck; opening the row and picking a view; one row at a time; closing with Escape,
  a click elsewhere and a second click; J/K and the start row showing the same view; the fps
  script stepping 2D, 3D, 🚗, 👀 with K.
- Not checked: speed. Nothing that is drawn changed, and while testing, another session's test
  browser was drawing in software and pulled every view down alike (see dev-notes.md).

## 26. The front wheels steer (2026-11-21)

**Asked (by the adult):** the car felt static in the riding views, and you didn't see the front
wheels turn (`driving-feel` in the backlog, ideas in `driving-feel.md`). Built in a worktree, for a
pull request.

- Defaults, not choices: "turning" read as steering, not rolling (rolling wheels stay in
  `driving-feel.md`). The front wheels follow the steering keys at one fixed angle, 25°
  (`CAR.steer.angle`), rather than an angle worked out from the turning circle (about 23° for a
  normal turn, 40° braking or drifting). They turn the same way while drifting, with no
  countersteering, so they always match the key that's held.
- Steering is on or off, so the wheels would snap. They swing over in about 0.06 s instead
  (`CAR.steer.time`).
- Only a look: the turning circle, the balance between the players and the records stay the same.
  How far the wheels are turned lives on the player (`wheelTurn`, updated with the physics), so it
  stands still while paused and starts straight in each race; `cars.ts` turns the wheels.
- Checked: typecheck; the wheels' angles read from the 3D scene (25° right, straight again, 25°
  left; back wheels never) and a close-up from above; all four views while steering. In the
  driver's seat you see both front wheels turn in the bottom corners of a full window. In split
  screen they're out of sight (each half is too narrow): only the nose shows. Behind the car they
  show, but the turn is hard to make out while the camera swings round.
- Not checked: how it feels to the kids, and whether 25° is enough to notice behind the car.

## 27. The body leans on its springs (2026-11-21)

**Asked (by the adult):** together with step 26, so the car feels less static in the riding views.

- Defaults, not choices: the body leans against how the car's speed really changes, not against
  the keys. So it leans out of turns (and drifts), dips its nose when the car slows down (brake,
  grass, tires) and lifts it when the car speeds up (after "LOS!", after letting go of the brake).
  A crash into the tires dives the nose all the way. Leaning against the keys would be simpler,
  but would miss the grass and the tires.
- Springs, so the body settles back with a small wobble (2.5 bounces per second, `damping` 0.5).
  4° out of a full-speed turn at full lock, 2° of nose for the same push, never more than 6°
  (`CAR.lean`). The crash into the tires lasts one physics step; the spring gets the whole jolt and
  stops dead at 6°, like springs pressed all the way in. Stopping the jolt itself at 6° instead
  left the spring hardly moving, and the nose only lifted (tried in a simulation first).
- Everything but the wheels leans: body, stripe, windshield and helmet, tipping round the middle
  of the car on the floor. The driver's-seat camera is placed from the player, not from the
  body, so it stays level while the nose tilts in front of it.
- Only a look, like step 26. The lean is on the player (`roll`, `dip`), updated with the physics:
  it stands still while paused and starts level in each race.
- In a drift the nose lifts about 1.4°: the car points into the corner, so part of the pull toward
  the corner goes along the nose. Left as it is.
- Checked, with those first values: typecheck; a test car with walls and grass off (start: nose up 3.9°; full-lock right
  turn: 4° toward the left, out of the turn, then 3.8°; let go: level again within 0.5 s; brake:
  nose down 1.9°, and up 1.9° on letting go; drift left: 3.4° toward the right), and straight into
  a tire (nose down 6°, then up 4.4° driving off). The direction checked in a picture from behind,
  with the lean made 15° for the test. The riding views on lava, the driver's seat, and two players
  in split screen.
- Not checked: how it feels in motion (the test browser draws about 5 frames per second), whether
  4° is enough to notice, and whether anyone gets queasy in the driver's seat. Speed: two angles
  per car per frame, not measured.
- Made stronger before merging, asked by the adult: `side` 6, `nose` 3, `max` 8 (were 4, 2, 6).
  Measured again with the test car: nose up 5.8° at the start, 6° out of a full-lock turn (5.7°
  once steady), nose down 2.9° braking. Simulated: 6.3° drifting, 8° into a tire. Only that crash
  reaches 8°, and then the nose dips about 0.2 units into the floor for a moment: the car is 60
  long and sits 4 above the floor, so a tilt past 7.7° touches it. Too little to see.
- Every view shows the lean, because it's part of the car: `renderScene()` places each car once
  per frame, before any camera draws, so both halves of the split screen show it too. From straight
  above (2D) a tilt hardly shows: 6° moves the helmet about 2 units sideways, about 3 pixels at
  1280×800 (worked out, not measured). It shows best behind the car and in the driver's seat.

## 28. J and K during a race when racing alone (2026-11-21)

**Asked (by the adult):** let the players switch views with J and K during the race, not only
before and after it (step 22).

- One question, decided by the adult: during a two-player race J and K stay off, as step 22 decided
  (either kid could switch both halves, and the keys sit nearer player 2's hand). Rather than J and
  K switching both halves in every race, or each player switching only their own half with their
  own key.
- Racing alone, J and K now work at any time: during the countdown, the race and the pause. The
  camera button on the left still works in every race, as before.
- The row with the J and K key caps still only shows before and after a race; nothing on screen
  says the keys work during a solo race.
- Checked: typecheck; racing alone, K and J during the countdown, the race and the pause, and again
  after quitting; in a two-player race, J and K changing nothing during the countdown, the race and
  the pause, and working again after quitting; switching to 🚗 and 👀 in the middle of a solo race.
- Not checked: speed (nothing that is drawn changed).

## 29. One start button, with the number of players next to the view (2026-11-21)

**Asked (by the adult):** pick the number of players (1 or 2) and the view before the race, then
press one START button, instead of the two buttons "Start 1 Spieler" and "Start 2 Spieler" the
kids asked for in step 7.

- Three questions, decided by the adult. The players get a row of their own under START, 🐱 (alone)
  or 🐱🐶 (together), above the view row from step 22. The other options were both choices in one
  row, which would have had to wrap on a 390 px phone anyway, or the words "1 Spieler" and
  "2 Spieler". The page opens with 2 players, as before, and a reload goes back to that, rather than
  remembering the last choice in `localStorage` or opening with 1 player. The view isn't remembered
  either. The cars on the start line follow the choice, rather than staying two until START.
- With only one START button it's easy to start the wrong kind of race, so the grid shows which one
  is on. With 🐱, one car waits in the middle, the riding views show it full screen, and the top
  bar shows the stopwatch and the record before the start. With 🐱🐶, two cars and a split screen.
- The button says "START", the adult's word, which is German too. "LOS!" stays the countdown's go
  word.
- The choice stays from race to race, after the finish and after "Beenden" (quit). Picking the other
  number after a race takes the result (the time, or who won) off the screen and puts the new cars
  on the start line, since that result belongs to the other kind of race. Picking the same one again
  changes nothing.
- The emojis come from `PLAYERS`, so they follow the players' emojis. In `RACE`: `startText`,
  `playerTitles` (shown when the mouse rests on a choice) and `firstPlayers`.
- Both rows hang below START, outside its group, like the view row in step 22: START sits where the
  two buttons were, clear of the winner's line.
- START alone is about 200 px wide, so the overlaps with the left column measured in step 15 are
  gone (`narrow-windows`). On a phone, with the keyboard hint, START now sits lower than the two
  stacked buttons did, and the 2D button lies over the left corner of the hint's box.
- Checked: typecheck; 🐱 and 🐱🐶 on the grid in all four views (one car full screen, or split
  screen with the map); Space after clicking a choice doing nothing; a solo and a two-player race
  finished at once, with the result clear of START at 1280×800 and the choice still set afterwards;
  the same choice after a finish keeping the result, the other one clearing it; "Beenden" keeping 🐱
  and the view; J and K after the finish; START, the rows and the left column at eleven window sizes
  from 1280×800 down to 320×568 (no overlap, nothing off screen); the phone layout with the keyboard
  hint at 390×844.
- Not checked: speed (only page elements changed, nothing in the 3D scene), and whether the kids
  miss their two buttons.

## 30. The floor row under START, and no more buttons on the left (2026-11-22)

**Asked (by the adult):** move the floor choice to the middle of the screen and remove the controls
on the left, together with a track choice in the middle (step 31).

- Defaults, said before building: the floors get a row of their own under START, below the players
  and the view, with the current one outlined like in the other rows. The camera button on the left
  is gone too; the view row under START (step 22) and J and K do the same.
- Side effects, said before building: in a two-player race nobody can switch the view any more (J
  and K stay off then, step 28), and the floor can only be changed before or after a race. Racing
  alone, J and K still work during the race. Nothing lies over player 1's half in split screen any
  more, so `split-buttons` is gone from the backlog.
- The 60 px margin the buttons needed stays on both sides (`FLOOR_SIDE` in `camera.ts`): a narrower
  one would make the arena wider, and records are saved per arena size.
- A row too long for the window wraps: on a 390 px phone the floors take two lines, and all ten
  show (before, the last two were off the screen).
- Checked: typecheck; picking lava in the row (outlined, focus let go); START hiding the rows,
  "Beenden" bringing them back with the same floor; START and the three rows at 1280×800, 1366×768,
  1024×600, 800×600, 420×800, 390×844 and 320×568 (all on screen), and 390×844 with the keyboard
  hint (45 px lower, still on screen). At 568×320 (a phone held sideways) the floor row is off the
  bottom, as the view row already was by 3 px (`narrow-windows`).
- Not checked: speed (only page elements changed), and whether the kids miss switching the view in
  the middle of a two-player race.

## 31. A figure 8 with a bridge, and a track row (2026-11-22)

**Asked (by the adult):** another race track, a figure 8 with a ramp and a bridge so the cars don't
cross each other, and a way to pick the track in the middle of the start screen (with step 30).

- Three choices, made for the kids. A low bridge (underside 40 units, just over the cars, short
  ramps), rather than a high one (80, ramps twice as long and very steep in small windows); riding
  along behind the car, the camera ducks so it fits under. Seen from above (2D, 3D), a car under
  the bridge is hidden for a moment, rather than the bridge turning see-through. The track row shows
  a small map of each track, drawn from its points, rather than an emoji per track.
- Said before building: the game was flat, and at a crossing "the nearest track point" can be on
  the other road. So heights went into the track, each car follows its own road step by step
  (laps are counted from it too), and the walls know who is on the floor and who is on a ramp.
- A point in `TRACKS` can have a third number, its height. Between points of different heights the
  road climbs in an S, flat at both ends. Any track can get hills or bridges that way. The figure
  8's road from the bottom left to the top right climbs to 46 over the other road.
- On a ramp or the bridge, cars drive between red and white railings and bounce off them like off
  the tires. A railing is a straight wall, so a car touches it with its side (half its width), not
  with the round bumper it has for tires and other cars; with the bumper, cars in their start lanes
  hit the railing where the ramp starts. A car that drives onto a ramp further out than the
  railings allow is pushed toward the middle at 150 units per second (`BRIDGE.squeeze`); pushed all
  at once, it jumped up to 16 units sideways in one step.
- Cars on the floor bump into posts along the sides of a ramp wherever it's higher than a car's
  ride height, and into concrete walls on both sides of the road under the bridge
  (`BRIDGE.underpass`, 16 units beside the asphalt). Without them a car could leave the road before
  the ramp, drive along its side and join the road below, skipping half the lap. At the very bottom
  of a ramp a car can drive onto it from the side.
- Cars only bump into each other when they're at about the same height, so a car on the bridge and
  one under it pass.
- The tire rows between the roads met at the corners of the crossing, right at the edge of the road
  under the bridge: a car in its lane hit them. Tires beside that road now keep back as far as the
  walls under the bridge, so the way in is as wide as the way under.
- The figure 8 has a left loop and a right loop, so the inside lane of a corner (the `fair-start`
  question) favors each player once per lap. Cars keep their speed up and down the ramps.
- Defaults, said before building: the page opens on the F1 track (`FIRST_TRACK`) and doesn't
  remember the choice, like the players and the view. Picking another track after a race takes the
  result off the screen and puts the cars on the new start line, like picking the other number of
  players. Each track keeps its own record; the F1 track's key is the same as before, so its
  records stay.
- The 3D parts: the road on top with white edges, concrete sides down to the floor, and over the
  road below a slab 6 thick (`BRIDGE.deck`) with walls beside that road. Only the road on the floor
  is painted on the floor picture. Cars tip with the slope; skid marks lie on the ramp; the riding
  cameras rise with the car, and duck only where a road passes under a bridge
  (`BRIDGE.cameraGap`, `BRIDGE.duckTime`); the split-screen map draws the bridge on top of the
  road it crosses.
- Laps still count from the nearest middle point, as before, so F1 records stay comparable (a
  first version counted from the start of the stretch, which would have made every F1 time about
  20 ms slower).
- An independent review (a second Claude session reading the code) found three of the problems
  above before the commit: the riding camera dived to the floor in front of every ramp (it took
  ramps for bridges), the sideways jump onto a ramp, and the 20 ms. All three are fixed and
  measured again.
- The rows under START are now players, view, track, floor (`narrow-windows`,
  `start-rows-cover-grid`).
- Checked: typecheck; test cars on autopilot for laps in the middle and both start lanes at four
  window sizes (laps counted through the crossing, no bounces at 1280×800, 1366×768 and 1920×1080);
  a car on the bridge and one under it at the same spot (14 units apart, 46 high and on the floor,
  never pushed); the riding camera's height through a whole lap (lower only under the bridge,
  never less than 34); driving onto the ramp 25 to 50 units off the middle (at most 2.8 units
  sideways per step); F1 laps counted exactly as before (1440 steps in both lanes); steering into the railings (held at 36 from the middle, stays up); cars on the
  grass driving at both sides of both ramps (never got on); turning under the bridge (held at 44
  by the walls); a leak test with bridges at 1280×800, 1024×600, 1366×768 and 1920×1080, and with
  twice the grass (no shortcut on either track; with the crossing made flat, it finds them); the
  F1 track unchanged (348 tires, no walls, same lap, same record key); separate records per track;
  switching tracks after a race; all four views, split screen in the driver's seat (one car on the
  bridge, one under it), the camera ducking, lava; the start rows at eight window sizes; 60 fps in
  every view on the adult's card, on grass and lava, two players.
- Not checked: how the bridge feels to the kids at full speed (the test browser draws about 5
  frames per second), whether the ducking camera bothers anyone, and windows less than about 654
  px tall, where the bridge is narrower than the start lanes (`narrow-bridge`).

## 32. Racing alone: only the arrow keys (2026-12-19)

**Asked:** in one-player mode, only the arrow keys work; W A S D and Space do nothing.

- Since step 7 both sides' keys steered the solo car. Now only player 2's keys do: arrows to
  steer and brake, Enter to drift. The car is still the cat (player 1's car), steered with the
  dog's keys. W is switched off too, along with A, S, D and Space.
- `RACE.soloKeys` in `config.ts` says whose keys steer: 2 (the arrows) or 1 (W A S D).
- Records stay comparable: the car and the track did not change, only which keys steer it.
- Checked: typecheck; in the browser, a solo race in 2D shows "steer: Left Right, brake: Down,
  drift: Enter" in the top bar; holding A and Space for 2 s left the car going straight, holding
  Left turned it.
- Not checked: the other views (nothing view-specific changed), and the two-player race (its code
  path is unchanged).

## 33. A bigger world: the big round (2026-12-19)

**Asked:** longer tracks. Of four options (more laps, a twistier track in the same arena, a track
crossing itself on bridges, a world bigger than the screen), the kids picked the bigger world, and
for 2D and 3D the zoom out before a camera that follows the cars. Keep the two old tracks as they
are.

- Each track in `TRACKS` has a `size`. The arena is `size` times as wide and high as the window
  gives (`fitToScreen` in `camera.ts`); the road stays as wide as on a size-1 track (`buildShape`
  in `track.ts`), and so do the cars. 2D and 3D already zoom until the floor fits, so they show
  the whole big arena with smaller cars; the riding views don't change.
- The F1 track and the figure 8 have `size: 1` and stay exactly as they were: same arena, lap,
  tires and record key.
- A new track, `big`, "Die grosse Runde", with `size: 2`: up the right side, a hairpin finger, S
  bends along the top, down the left side and a pocket in the middle. Its start line sits left of
  the floor row under START, so the cars on it can be seen (`start-rows-cover-grid`). A lap is
  about 30 s at 1280×800, so three laps take about a minute and a half.
- Picking a track now fits the arena again (`chooseTrack` in `main.ts` calls `resize()`).
- `SCENE.floorPixels` (6 million) caps the floor picture's pixels: without it, picking the big
  round froze the game for 1 to 3 s while four times the pixels were painted. Size-1 tracks keep
  full sharpness in windows up to 1920×1080. In the riding views the big round's floor is a
  little blurrier.
- Side effect: the lap grows with the window as on every track, but twice as much: about 23 s at
  1024×600 and 46 s at 1920×1080.
- Checked: typecheck; all four views at 1280×800, 2D and the driver's seat at 1024×600, the
  driver's seat at 1920×1080 on the chess board; F1 and figure 8 unchanged (966×652, laps 2816 and
  2751, 348 and 295 tires); a test car on autopilot for a lap in both lanes and the middle at
  1280×800 and in both lanes at 1024×600 (no bounces, never off the asphalt); 60 fps in all views
  on the adult's card on grass, lava and arcade.
- Not checked: a leak test of the big round's tire walls (they look closed in 2D, and the autopilot
  never touched them), how small the cars feel in 2D to the kids, and two players racing on it.
- Open: a camera that follows the cars in 2D and 3D (`follow-camera`), and the pause when picking
  the big round (`big-track-pause`).

## 34. The track as shapes, sharp up close (2026-12-19)

**Asked (the adult):** the floor looks blurry, especially riding along with the car. Is it shapes
or a picture? Make it sharper, and faster if possible.

- Until now the floor and the track were one picture, 2 pixels per world unit, laid on two
  triangles. Seen from the driver's seat, one world unit of floor near the car covers about 17
  screen pixels, so the picture was stretched about 8 times: blurry edges. A sharper picture can't
  fix that (the graphics card can't hold one that big), and step 18 found 4 pixels per unit
  only a little crisper.
- The track on the floor (kerbs, white edges, asphalt, start line, the floor inside each tire) is
  now flat 3D shapes, built once per track like the bridges. Their edges stay sharp in every
  view. The floors themselves (grass, lava, ...) are still a picture and still blurry up close.
- Faster: no. The floor was already cheap (two triangles and one picture). The track adds about
  15 000 triangles on the F1 track at 1280×720; the tire walls have about 109 000. 60 fps before,
  60 fps after.
- The shapes and the floor lie in the same plane, which made them flicker through each other
  (stripes all over the road). They are now drawn in a fixed order instead (see dev-notes.md).
- Colors, sizes and shapes are the same as before (`TRACK` and `TIRES` in `config.ts`).
- On the big round (step 33), where `SCENE.floorPixels` makes the floor picture blurrier, the
  track now stays as sharp as on the other tracks; only the floor around it is blurrier.
- Checked: typecheck; in the test browser 2D on grass, the figure 8 on lava in 3D (the road under
  the bridge hidden, lava's glow hidden under the road, the bridge's shadow on the road), 🚗 at
  the ramp and 👀 in split screen (sharp edges, no flicker). On the adult's card 60 fps in all
  four views, one and two players, F1 on grass and lava, the figure 8 on lava; after rebasing
  onto step 33, also the big round on grass and lava (one reading of 55, the rest 59 to 60).
- Not checked: other floors (the track shapes don't depend on the floor), and older computers
  (school laptops: the adult says they're fairly modern).

## 35. Wrong way: a sign, then turned round (2026-12-19)

**Asked:** stop a car driving the wrong way round the track: a warning sign, and after 3 seconds
the car is put back in the middle of the track, pointing the right way. Built in a worktree, as
two other sessions were working on other things.

- The kids picked a big sign on the player's own part of the screen (over a small one next to the
  name, or one floating above the car, which you can't see from the driver's seat), and a car
  that keeps driving during the 3 seconds (over one stopped on the spot): turn round yourself
  and the sign goes away, so driving the wrong way only costs time.
- Defaults, not choices: "the wrong way" goes by the nose, not by where the car slides. It's wrong
  when the nose points more than 100° away from the way its own road runs (`WRONG_WAY.angle`).
  Sliding back off the tires doesn't count; standing turned round after a crash does. The sign
  waits 0.3 s (`WRONG_WAY.grace`) so a nose swinging round in a drift doesn't make it flash, then
  counts 3, 2, 1 (`WRONG_WAY.time`). The car is put on the middle line right beside where it is,
  standing still, so it neither gains nor loses ground; it speeds up again as at the start.
  It's its own road (`followRoad`), so a car under the bridge stays under it and one on the
  bridge stays on it. No skid mark is drawn across to the new spot.
- Where the sign goes: in split screen the middle of the player's half; looking at the whole
  arena with two cars, the player's side (player 1 left, like the names); racing alone, the
  middle. It only shows while the cars can drive, so not during a pause, the countdown after one,
  or the result. `drawBigText` in `hud.ts` now takes where to center and how much room there is.
- Records stay comparable: a car driving the right way never gets the sign.
- Checked: typecheck; a test car on autopilot for 60 s on each track (F1, figure 8, big round),
  looking 3, 6 and 12 points ahead: 3 to 5 laps each, the sign never came up. A car turned round on
  the F1 straight: sign at 0.3 s, 3, 2, 1, put back at 3.3 s in the middle (0 off the middle line,
  0° off the track), standing still. On the figure 8, turned round under the bridge and on top of it
  just before the reset: put back at height 0 under it and 46 on it, and still on that road 2 s
  later. In the browser: the sign with two players in 2D (one car), 3D (the other car), 🚗 and 👀
  (both, split screen), and racing alone in 👀.
- Not checked: a floor with glow (only the HUD changed), real drifting by the kids through the
  hairpins (the autopilot doesn't drift), and how it feels on the real graphics card.


## 36. The floor as shapes, no pictures (2026-12-19)

**Asked (by the adult):** no more pictures in the 3D scene: the floor as shapes too, like the
track since step 34.

- Until now each floor was painted once into a picture (2 pixels per world unit, at most 6 million
  pixels), plus a second picture for lava's glow. Now each painter draws into a `FloorDrawing`
  (`floors/shapes.ts`): filled shapes, lines and soft glows, turned into triangles. `scene.ts` lays
  them on the floor as flat 3D shapes, in order, below the track. The HUD, the track map and the
  small track pictures under START stay drawn with Canvas 2D, as the adult asked: they are on the
  screen, not on the floor.
- One choice, decided by the adult: a canvas glow (`shadowBlur`) has no shapes to copy. Of a glow
  that fades out in steps, no glow at all, or a smooth fade, the adult took the smooth fade:
  bands round each glowing line or shape whose corners fade from the color to nothing, about as
  wide and strong as the old glow. Lava still throbs.
- Said before building, and how it came out:
  - Gained: the floor is sharp up close in 🚗 and 👀. Choosing a floor on F1 takes 20 to 90 ms
    instead of 110 to 230 ms; picking the big round 0.20 s instead of 0.65 to 0.77 s
    (`big-track-pause` in the backlog). `SCENE.floorSharpness` and `floorPixels` are gone.
  - Lines 1 world unit thin (wood joints, ice scratches, the map's grid) have no blurrier
    far-away versions as a picture had, so far away in the riding views they may flicker while
    driving.
  - Shapes sticking out over the edge of the floor (snowdrifts, planks, studs, arcade's border, lava
    cracks) are cut off at the edge, as the canvas did, and everything on the treasure map at the
    torn edge of the paper.
  - See-through shapes overlapping in one go (crossing lines, overlapping blobs) don't get darker
    where they overlap, as on a canvas (the stencil buffer, see dev-notes.md).
- Small differences: lava's glow is a little stronger and more orange, and its cracks have round
  ends. Arcade's lit tiles were matched to the old ones by measuring the pixels (the old glow also
  lay under the tile, which made it brighter than `litBrightness` alone).
- Measured on the adult's graphics card (AMD Radeon 780M, recipe in dev-notes.md), 1280×800, two
  cars: 60 fps on all ten floors in all four views on F1, and on every floor in the two views
  measured on the big round. The longest building moment is bricks on the big round, 0.29 s (about 3,000 studs).
- Checked: typecheck; screenshots of all ten floors next to the previous version in 2D (they look
  the same, apart from what's above); all four views on F1, the figure 8 with its bridge, and the big
  round; lava and arcade (glow) in every view.
- Not checked: flickering of thin lines while driving (only still screenshots), weaker computers,
  and what the kids think of the new glow.


## 37. Smooth steering (2026-12-19)

**Asked (by the adult):** steering that builds up gradually and feels more like a real car,
especially in the views that ride along with the car; it should be the default, and the old
steering should stay selectable. The problem: the car swings round at full speed the moment the
key goes down.

- Said before building: "realistic" was taken to mean a steering wheel that turns over time, not
  a turning speed that depends on the car's speed (that would take away the brake's job, see
  `driving-feel.md`). Steering that changes with the view would change how the car drives when
  J or K is pressed in the middle of a solo race, and records would mix both ways of steering.
- Of three options (smooth steering in the riding views only, a separate steering row for every
  view, or only a smoother camera), the kids picked the separate row: 🌊 sanft and ⚡ direkt,
  beside the player row, with sanft as the default (`STEERING`). It counts in every view and
  for both players alike.
- Defaults, not choices: the wheel takes 0.2 s from straight to full lock and the same back
  (`STEERING_MODES.smooth.time`), at a steady pace; the car turns as far as the wheel is turned.
  The drift turns faster through the same wheel. Direct steering (`time` 0) drives exactly as
  before. The front wheels of the 3D car now follow the steering wheel.
- Records: every way of steering keeps its own. Direct steering keeps the old keys, so old
  records stay; smooth starts new ones. Like the player row, picking another way after a race
  takes the result off the screen.
- The row sits beside the player row, not under the floors: as a fifth row it went off the
  bottom of a 900×600 window.
- Checked: typecheck; a test car holding right then letting go in both ways (numbers in
  dev-notes.md); an autopilot for 60 s on each track in three lanes and both ways: every track
  drivable, about a second slower per F1 lap with smooth steering, a few fewer tire hits; the row
  at 1280×800 and 900×600; a solo race in 🚗 and 👀 with smooth steering (front wheels turned,
  record saved under its own key).
- Not checked: how it feels on the real graphics card (the test browser draws a few frames per
  second), the 2D and 3D views during a race (nothing drawn changed), a floor with glow (no
  drawing changed), and whether 0.2 s feels right to the kids.


## 38. Only smooth steering, slower: 0.3 s (2026-12-19)

**Asked (by the adult):** the steering wheel takes 0.3 s instead of 0.2, and direct steering
goes away completely.

- The steering row under START is gone, and with it `STEERING_MODES`; `STEERING.time` in
  `config.ts` is the one number left. Setting it to 0 still gives the old direct steering, as a
  tweak, not as a choice in the game.
- Records: the key now holds the steering time (`.steer0.3`) instead of the mode, so changing
  the time starts new records by itself. Records made with 0.2 s in step 37
  are no longer shown; old records from before step 37 stay saved under their keys, shown only
  if the time goes back to 0.
- Measured before committing: at 0.3 s the car takes 0.15 s longer to turn in. An autopilot that
  keeps pressing until the nose points the right way weaves from side to side and loses a lot (F1
  laps 14 to 16.5 s instead of 11.6, figure 8 hits doubled). One that steers by the wheel drives
  almost as well as with 0.2 s (F1 12.3 s). Numbers in dev-notes.md.
- Checked: typecheck; the rows under START, read from the page (players, view, track, floor); the test car and both
  autopilots on all three tracks.
- Not checked: how 0.3 s feels to the kids on the real graphics card, and a race in the browser
  (only `player.ts` driving and the record key changed, no drawing).

## 39. Fix: brown stripes over the floor in 3D (2026-12-19)

**Asked (by the adult):** in the 3D view the whole floor was covered in brown horizontal stripes,
the road looked brown, 2D was fine.

- Cause: the slab under the floor has its top face 0.5 below the floor, hidden behind the invisible
  `floorDepth` plane. The 3D camera's `near` was meant to sit just in front of the arena
  (`distance - reach`), but the camera is closer than `reach`, so it fell to 1. With near at 1 the
  depth steps far away grow to almost a world unit (about 0.7 at 3500 units), so the graphics card
  couldn't tell the slab's top from the floor and drew it on top in stripes. Worst on the big
  track (bigger arena, farther away).
- `camera.ts`: near is now `distance - 0.6 × reach` (everything lies within half of reach from the
  middle): about 700 instead of 1 on the big track.
- `scene.ts`: the slab is drawn without its top face, so nothing lies just under the floor any
  more. That also covers the riding views, whose near has to stay at 1.
- Checked: typecheck; screenshots on the big track in 2D, 3D (grass and lava), 🚗 and 👀: the faint
  stripes that the test browser showed at the far edge in 3D before the fix are gone.
- Not checked: on the adult's graphics card, where the stripes covered the whole floor.

## 40. The spaghetti track: a knot with five bridges (2026-12-20)

**Asked:** a spaghetti track with lots of bridges, longer and funnier. Of three kinds of bridges
(many small ones, each up, over and down; a few long viaducts; bridges on bridges), the kids picked
many small ones, at `size: 2` to start with.

- Said before building: every crossing needs a bridge, or the cars could jump across; a bridge over
  a bridge doesn't exist yet (`overRoad` in `track.ts` only counts roads on the floor); ramps need
  room on both sides of a crossing, and roads that pass close need grass and tires between them.
- First try: the road snaked up and down the arena six times and came back straight across the
  middle, under all six legs (38 s a lap at 1280×800). The adult found it monotonous: six times the
  same piece. Of four ways to vary it (different legs, a winding road back, taking turns at going
  over, a free knot), the kids picked the free knot.
- `spaghetti` in `TRACKS`, "Spaghetti-Piste": the road loops round the arena and crosses itself
  five times, at angles from 61° to 90°. Going round it's over, under, over, under, so each of the
  five bridges is driven once on top and once below. Made from a five-crossing knot drawing
  (`dev-notes.md`), smoothed into 48 points; the comments mark where each bridge starts and where
  the road passes under it. The start line is along the top, where the rows under START don't
  cover it.
- Side effect: a lap is about 30 s at 1280×800, as long as the big round, not longer. A tighter
  knot packed the roads too close. `size: 2.5` would make it about 37 s (and start a new record).
- Checked: typecheck; all four views at 1280×800 (a car on a bridge and one under it, on lava);
  the five crossings each with one road at 46 and the other on the floor; a test car on autopilot
  for laps in lanes 0.2, 0.5 and 0.8 at 1280×800 and 1920×1080 (no bounces, never on the grass,
  never turned round), at 1366×768 (one touch of a railing per lap in lane 0.2), at 1024×600 (none
  in the middle, many on the railings in the outer lanes: `narrow-bridge`); a leak test of the tire
  walls at 1024×600, 1280×800, 1366×768 and 1920×1080 (no shortcut; with the crossings flat it
  finds them). One point moved after testing (under bridge 4), where lane 0.2 touched the wall
  under the bridge.
- Not checked: fps on the adult's card, two players racing, and how it feels to the kids at full
  speed.


## 41. A turbo after a drift, in three sizes (2026-12-20)

**Asked:** a short turbo after a drift, 1 to 2 seconds. In backlog as `turbo` since step 6.

- Said before building: a drift that doesn't really slide must not count, or tapping drift on a
  straight gives a free turbo; faster means a wider turning circle (113 instead of 81), so a turbo
  fired just before the next corner can end in the tires; solo records stop being comparable;
  braking through a corner loses a bit more against drifting.
- Of three ways to earn it (always the same; longer drift, longer turbo; three visible sizes), the
  kids picked three sizes. Of three strengths, medium (1.4 times the speed). Of three ways to show
  it, a flame behind the car plus a sign on the screen. Records start again.
- `TURBO` in `config.ts`. A drift charges while the car slides at least 10° sideways on the asphalt
  (`player.ts`, `chargeTurbo`). 0.3 s of sliding: "Turbo!" for 1 s, yellow; 0.6 s: "Super-Turbo!"
  for 1.5 s, orange; 1 s: "Mega-Turbo!" for 2 s, red. About a 90° corner, a hairpin, and a
  drift of 270° or more. First tried with 1.2 s for the biggest one: a 270° drift only made 1.07 s,
  so it was out of reach.
- Sparks (small boxes) hop behind the back wheels in the color charged so far; the flame is two
  cones out of the back, flickering and shrinking at the end (`cars.ts`). The sign is at the bottom
  of the player's part of the screen (`hud.ts`): halfway up, it covered the car in the chase view.
  The driver's seat sees no flame, only the sign. Both are hidden while the cars can't drive.
- Defaults, not asked: pressing drift again ends a running turbo; hitting the tires ends it and
  loses the charge; on the grass the grass still slows the car; braking still halves the speed.
- Records end in `.turbo` (`records.ts`), so every track starts a new record.
- Checked: typecheck; a test car in open space (charge per corner size, turbo length and speed,
  turning circle, no charge without sliding, a new drift and the tires ending the turbo); sparks,
  flame and signs in 2D, 3D, 🚗 and 👀 with two players on lava, and the chase view racing alone
  (record shows "–").
- Not checked: how it feels on the track at full speed, fps on the adult's card (12 extra sparks and
  2 cones per car, drawn without shadows).

## 42. Turbos charge twice as fast (2026-12-20)

**Asked (by the adult):** the drifts needed for the turbos are too long; halve them.

- `TURBO.levels`: 0.15, 0.3 and 0.5 s of sliding instead of 0.3, 0.6 and 1. Now a 45° corner gives
  "Turbo!", 90° "Super-Turbo!" and 135° "Mega-Turbo!" (before: 90°, 180°, 270°).
- Side effect: easier to farm. A short wiggle still gives nothing (a 0.15 s tap that turns the car
  19° charges 0.12 s), but a 45° flick on a straight now earns a 1 s turbo.
- Records were not reset: they are less than a day old, and the turbo's length and strength are the
  same.
- Checked: typecheck; charge per corner size with a test car (`dev-notes.md`).
- Not checked: in the browser by eye (only numbers changed), and how it feels to the kids.

## 43. A concrete wall instead of the tires, and cars slide along it (2026-12-20)

**Asked (by the adult):** replace the tires with a plain low wall or crash barrier as high as the
tires, which doesn't throw the car backwards but lets it slide and bounce off naturally.
**Chosen by the kids:** a grey concrete wall (not red and white stripes, not a thin metal barrier),
and the railings on bridges and the walls along ramps slide the same way.

- The wall stands on the spots where the tires stood (`Track.barrier`, `BARRIER` in `config.ts`,
  was `TIRES`): each spot is joined to its nearest neighbor and to the nearest one on its other
  side, if closer than 36 units, by a straight block, with a round post on every spot. Same width
  (18) and height (9) as the tires. Cars bump into the same pieces they see, so the wall is solid
  wherever the tires were, and more: joined spots are much closer than a car could pass between.
- Hitting a wall: of the car's speed, the part going into the wall bounces back at 30%
  (`BARRIER.bounce`); the part along the wall stays, less some rubbing that grows with the hit
  (`BARRIER.rub`). Before, 80% bounced back and the car then slid back for 0.3 s, even after a graze.
- Only a hit with 60% of full speed or more into the wall is a crash (`BARRIER.crash`, about 37° at
  full speed): the car slides on for 0.25 s as it was flung, without driving, and loses its turbo.
  Brushing along the wall keeps the turbo. The slowing-down during those 0.25 s is gone: with it, a
  30° hit cost two thirds of the speed, which still felt like being thrown back.
- Not a new shortcut: a car touching the wall already has its middle 7 units onto the grass, so it
  drives at grass speed.
- Head-on there's still no reverse gear: the car bounces off about 17 units, then drives back into
  the wall until you steer.
- Records were kept: a clean lap touches no wall.
- Checked: typecheck; all four tracks from above, the 3D view, both riding views and lava (in split
  screen at the start); a test car into the arena's edge at 10° to 90° and into the figure 8's
  railing at 10°, 20° and 45° (numbers in `dev-notes.md`); that the wall never comes closer to a
  road on the floor than its spots did.
- Not checked: the leak test again (the wall covers every spot the tires did, so it can't leak
  more), speed on the real graphics card (the wall has about a quarter of the tires' triangles),
  the autopilot's railing count on narrow bridges (`narrow-bridge`), and how it feels to the kids.

## 44. Turbos charge sooner again (2026-12-20)

**Asked (by the adult):** cut the drift needed for a turbo again. **Chosen by the kids:** of three
options (halve again; shorter but no turbo for a quick wiggle; only Super and Mega sooner), the
middle one.

- `TURBO.levels`: 0.13, 0.22 and 0.35 s of sliding instead of 0.15, 0.3 and 0.5. "Turbo!" from
  about a 38° corner, "Super-Turbo!" from just over 60°, "Mega-Turbo!" from about 90° (before: 45°,
  90°, 135°).
- Said before: halving again would have given a turbo for a quick wiggle of the wheel on a
  straight (a 0.15 s tap charged 0.12 s in step 42). 0.13 keeps that out.
- Records were not reset, as in step 42, though turbos now come more often.
- Checked: typecheck; charge per corner size with a test car (`dev-notes.md`), and that a 0.15 s
  tap gives no turbo.
- Not checked: in the browser by eye (only numbers changed), and how it feels to the kids.

## 45. Tail lights that light up when braking (2026-12-20)

**Asked (by the adult):** make the game prettier: a time of day, the sun or the moon and stars in
the sky, headlights, better shadows and shading, and tail and brake lights. Split into four steps,
one feature each; this is the first, as it works at any time of day. **Chosen by the kids** for the
later steps: around the arena in 2D and 3D stays the page color; night is moonlit (the track stays
readable, records shared with daytime); the time is picked in a row and stays for the race; light
from the sky (blue from above, a warm bounce from below) rather than new materials.

- Two red boxes at the back of each car (`CAR.tailLights`), glowing by themselves like the sparks:
  no shading, no shadows. Dim red all the time, bright red and 30% bigger while the brake key is
  held and the cars can drive.
- Side effect: in split screen each player sees when the other brakes. The same for both, so fair.
- From above (2D, 3D) they're a thin red line at the back of the car; they show best in 🚗.
- Checked: typecheck; 🚗 in split screen with player 1 braking (bright) and player 2 not (dim).
- Not checked: 👀 (the driver can't see their own car's back), fps on the real card (two small
  boxes per car), and how it feels to the kids.

## 46. The time of day: morning, noon, evening sun, dusk and night (2026-12-20)

**Asked (by the adult):** a time-of-day control with the sun, or the moon and stars, in the sky.
**Chosen by the kids** (step 45): around the arena in 2D and 3D stays the page color; night is
moonlit; the time is picked in a row and stays for the race.

- A row under the floors: 🌅 Morgen, ☀️ Mittag, 🌇 Abendsonne, 🌆 Dämmerung, 🌙 Nacht
  (`TIMES_OF_DAY`, `TIME_OF_DAY` in `config.ts`). Not kept between visits, like the floor.
- Each time sets where the light comes from and how high, its color, the color of the light from
  the sky (which fills the shadows), how bright the floor is and how dark the shadows are. At night
  the moon throws the shadows. Mittag has the same light as before.
- Step 18's rule (the floor in full sun shows exactly its painted colors) now holds only at
  `brightness` 1 and a sun at least `SCENE.fullSunHeight` (40°) high. Below that the floor gets
  less sun, so sides facing a low sun don't come out up to six times brighter than the floor.
- The riding views get a sky: a big ball with colors from the horizon up (`horizon`, `zenith`),
  the sun or moon as a disc with a halo that fades out, and 400 stars (some at dusk). The sky
  moves with each camera, so the sun is as far away as it looks and both halves of a split screen
  see it in the same direction. Mittag's sky now goes from pale to a deeper blue instead of one flat color.
- The floor's front side isn't lit by the lights, so it is darkened by `brightness` by hand.
- What glows by itself stays bright at night: lava's cracks, the sparks, the turbo flame and the
  tail lights.
- Side effects: the shadows of a low sun reach far (the wall's shadow is about 57 units long in
  the evening); the sun often stands where the camera can't see it, which is right for its height.
- Checked: typecheck; all five times in 🚗 on grass, with the sun and moon turned to face the
  camera for the test; evening in 3D on grass; night in 2D and 👀 on lava, 3D on arcade, in split screen.
- Not checked: fps on the real graphics card (one ball, two discs and 400 dots, plus the light
  set once when the time changes); every floor at every time; shadow artifacts while driving at a low sun.

## 47. Headlights at dusk and at night (2026-12-20)

**Asked (by the adult):** headlights at dusk and at night.

- Each car gets two lamps on its slanted nose, glowing by themselves (pale in daylight, bright at
  dusk and night), and one cone of light for both (`CAR.headlights`). One cone per car instead of
  one per lamp: half the lights for the graphics card, and from a car's height two cones would
  overlap into one pool anyway.
- The cone starts 30 units above the front of the car (`HEADLIGHT_LIFT` in `cars.ts`), not at the
  lamps. From lamp height the light would hit the road almost flat and leave only a faint line.
  The cone throws no shadows (each would cost one more shadow picture per frame).
- `brightness` 1: the middle of the pool, a third of `reach` ahead, is as bright as the road at noon.
  The light doesn't weaken with distance (`decay` 0) until it fades out near `reach` (330); with
  three.js' usual weakening the road right in front of the car came out white.
- `TIMES_OF_DAY`: `headlights` is on for dusk and night.
- Side effect: switching the time of day or the number of players changes how many lights the
  scene has, and three.js then rebuilds its shaders once: a short stutter in the menu, not in a race.
- Checked: typecheck; night in 🚗, 👀 and 3D and dusk in 🚗, two players, on grass.
- Not checked: fps on the real graphics card (two spot lights without shadows), other floors, and
  how the pool feels at full speed.

## 48. Light from the sky and from the ground (2026-12-20)

**Asked (by the adult):** better shading overall. **Chosen by the kids** (step 45): light from the
sky, blue-ish from above and a warm bounce from below, keeping the materials. Not chosen for now:
softer and sharper shadows, a dark patch under each car, realistic (PBR) materials.

- The flat light that came equally from everywhere is now a sky-and-ground light (three.js'
  `HemisphereLight`): `skyLight` from above, `groundLight` from below, per time of day.
- What faces up (the floor, the track, car roofs) gets the same light as before, so the floors
  keep their colors. Sides get a mix and what faces down only the ground's color, so cars and walls
  look rounder: at noon a side out of the sun is a little darker and warmer than before.
- Ground colors: a sandy grey by day, brown-orange in the evening, violet at dusk, dark blue at night.
- Checked: typecheck; 🚗 at noon, evening and night and 3D at noon, two players on grass.
- Not checked: fps on the real card (it costs about the same as the old light), other floors.

## 49. A roller coaster: spiral, roads on roads, a big drop (2026-12-20)

**Asked:** a roller coaster track, only for the views behind and inside the car, with a spiral
climb (two turns on top of each other), bridges on bridges, a big drop and even a loop, and the
car sticks to the road like a magnet so it can't fall. Split in two steps, the loop is step 50.
**Chosen by the kids:** gravity (faster downhill, slower uphill, never stopping), steering freely
between the railings (drift and turbo work), the start on the floor.

- Said before building: a track was a line on the floor with heights, so a loop (upside down, going
  backward seen from above) didn't fit; a bridge over a bridge didn't exist; every car drove at the
  same speed, so a drop wouldn't be felt; only 🚗 and 👀; 👀 upside down may make you a bit dizzy.
- `coaster` in `TRACKS`, "Achterbahn", `size: 1.5`, with `coaster: true`. Its points are read as
  a line in 3D (`coaster.ts`): the road knows at each spot which way is up for it and how much it
  bends left or right. The cars don't drive across the floor there but along the road (`s` along
  the lap, `side` across it), on the road unrolled flat: a car that doesn't steer follows the
  road up and down, and only left and right bends need steering. Step 50's loop builds on that.
- The layout: start on the floor, a spiral of 2¼ turns to the left climbing to 240 (three roads
  above each other on the east side, 107 apart), along the top at 254, the drop on the left side
  from 246 down to the floor over about 470 units, back to the start.
- Gravity (`COASTER`): the slope speeds the car up or slows it down; below the normal speed the
  engine pulls it back up, above it the air slows it down; never under 0.4 or over 2 times
  `PLAYER_SPEED`. Measured with a test car: about 239 in the spiral (normal 260), 410 at the
  bottom of the drop.
- In 3D: the road with white edges, red and white railings and a slab under it; pillars at both
  edges with a beam across, left out where they'd stand on a road below. No wall around the track
  and no grass: the railings keep the cars on the road. Skid marks work on it.
- The cameras ride along the road behind the car, bending with it, with the road's up as theirs,
  and look along the road under the car: over the top you see sky, then the drop.
- The view row: 2D and 3D are greyed out on the coaster; picking it in 2D or 3D switches to 🚗,
  and picking another track goes back to the view from before. J and K skip 2D and 3D there.
- Cars bump where they are on the road (along and across it), so cars on roads above each other
  pass. The record key also includes `COASTER`'s speeds, so changing them starts a new record.
- Checked: typecheck; a test car on autopilot for a lap each in lanes 0.2, 0.5, 0.8 at 1280×800
  (25.5 to 27.3 s; the autopilot itself wobbles in some lanes, which then gives laps of 40 s with
  many railing touches); 🚗 and 👀 in the spiral, at the top and on the drop, on grass and lava at
  dusk; a two-player race start; the finish and a saved record; a resize to 1024×600 mid-race;
  the figure 8 still drives.
- Not checked: fps on the real card (pillars and the long road are new), the feel at full speed,
  windows smaller than 1024×600 (the road gets narrow, like `narrow-bridge`), dizziness in 👀.

## 50. The coaster without pillars, and its road above the grass (2026-12-20)

**Asked (by the adult):** simpler: no pillars, the road holds itself up. And a side effect seen
after step 49: on the floor the coaster's road lay under the grass.

- The pillars and the beams under the road are gone (`COASTER.pillar` too). The slab under the
  road stays. Roads can now lie above each other anywhere without a rule for pillars.
- Under the grass: the smooth curve through the points dipped up to about 1 unit below the floor
  where the road comes down onto it (measured: -0.76 at 700 along the lap), and the grass hid it.
  The road now stays at least 0.5 above the floor (`coaster.ts`).
- Checked: typecheck; 🚗 on the floor stretch before the spiral (road under the grass before,
  visible after) and in the spiral, on grass at 1280×800.
- Not checked: other floors (the fix doesn't depend on them), fps on the real card.

## 51. A loop on the roller coaster (2026-12-20)

**Asked:** the loop, chosen with step 49 (it was to be step 50; the adult asked for step 50 first).

- `{ loop: 90 }` in the coaster's points (`CoasterPoints` in `config.ts`): a loop of radius 90,
  180 high, starting at the point before it, the way the road came in. `coaster.ts` makes 16
  points round it, and on them up for the road points toward the middle of the loop, so the road
  turns over and the cars drive upside down at the top. It comes out `COASTER.loopShift` (1.1) road
  widths to the left, so the road doesn't run into itself.
- Where: after the big drop, on the floor at the bottom left, so the cars come in fast. The
  start/finish line moved to right after the loop (new record). Measured with a test car: about
  330 to 350 going in, 165 to 180 at the top (gravity), so the magnet's slowest speed (104) isn't
  needed. A lap is now about 28 s at 1280×800.
- The camera behind the car looks the way the road runs halfway between it and the car. On flat
  road nothing changes; in the loop, where the road behind bends round, it kept the car at the
  bottom edge of the screen before, and now in the middle.
- No skid marks where the road tips over (they are drawn lying flat).
- Checked: typecheck; a test car on autopilot for a lap in lanes 0.2, 0.5, 0.8 (27.7 and 29.5 s in
  0.2 and 0.5; lane 0.8 44 s, the autopilot wobbling again); no NaN, never turned round; 🚗 and 👀
  going in, at the top and coming out; 🚗 on the floor and at the top of the drop; a two-player
  start.
- Not checked: how it feels at full speed (dizziness in 👀), fps on the real card.

## 52. A bigger loop (2026-12-20)

**Asked (by the adult):** the loop is too small.

- `{ loop: 140 }` instead of 90: 280 high, the highest point of the coaster (the top straight is at
  254). New record (the points changed).
- Side effect: gravity takes more speed going up. Measured with a test car: about 150 at the top
  (165 to 180 before), and on the way up the car slows to the magnet's slowest speed (104, 0.4 ×
  `PLAYER_SPEED`) for a moment. Smaller radius or a lower `COASTER.gravity` keeps it faster.
- A lap is now about 30 s at 1280×800 (29.5 and 31.4 s for the test car in lanes 0.2 and 0.5).
- Checked: typecheck; the test car in two lanes; 🚗 going in and at the top, 👀 in the loop.
- Not checked: the feel at full speed, fps on the real card.

## 53. Fix: the road on the floor under the grass, round the loop (2026-12-20)

**Asked (by the adult, with a screenshot):** on the real card, the road on the floor at the start
line was covered by grass in jagged patches.

- Cause, measured on the road's edges: where the road goes into the loop and comes out of it, it
  was tipped to one side, so one edge sank up to 2.2 under the floor (11 spots, at 6281 to 6304
  and 7236 to 7342 along the lap). Up for the road in a loop points toward the middle of the loop,
  which moves over sideways as the loop does; that sideways part tipped the road. On the stretch
  out of the loop to the start line the middle of the loop was still used, and the road there
  already bends toward the spiral, which tipped it too.
- Fix (`coaster.ts`): only the part toward the middle that lies in the loop's own plane counts, and
  the road after the loop's last point is ordinary road again.
- Checked: no spot where an edge is under the floor (all at least 0.3 above it), the road still
  turns over in the loop (upside down at the top), neighbouring spots never turn more than 5.3°;
  🚗 at the start line as in the screenshot; a test car lap in the middle lane (31.4 s, one
  railing touch).
- Not checked: on the adult's card (the test browser draws in software, which didn't show the
  patches before either).


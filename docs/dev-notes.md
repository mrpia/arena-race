# Dev notes

How to test a change in the browser, numbers measured in earlier steps, and traps we already
fell into. The rules for working on the game are in [CLAUDE.md](../CLAUDE.md).

## Browser test recipes (Playwright MCP)

- Screenshots can only be saved inside the project folder; the tool puts them in
  `.playwright-mcp/`, which git ignores. Delete it afterwards anyway.
- To use game modules from inside the page, import the exact URL the game loaded. After an
  edit, Vite serves changed modules with a `?t=` timestamp, so `import('/src/config.ts')` can
  return a second, fresh copy with default values:

  ```js
  const urls = performance.getEntriesByType('resource').map((e) => e.name);
  const find = (f) => urls.filter((u) => u.includes('/src/' + f)).pop();
  const race = await import(find('race.ts'));
  ```

- To end a race at once, set `RACE.laps = 0` on the loaded config module: the next step
  finishes the race (both cars at once gives a dead heat). Set it back before the next race.
  Records are stored per number of laps, so read the record while `laps` is still 0.
- To wait until the race reaches a phase, poll `racePhase()` with `page.evaluate` in a loop in the
  test script. In step 29, `page.waitForFunction` with an async check (one that imports
  `race.ts`) once came back while the race was still counting down.
- To drive a test car, hold keys with `page.keyboard.down(...)`, then call
  `player.update(1 / 60)` in a loop inside `page.evaluate`. Give the test car its own keys
  (for example KeyH, KeyL, KeyU, KeyI; not J and K, which switch the view) and
  don't start a race, so the game's own cars stay put.
- To measure steering without grass or walls, set `halfWidth = 1e4` and `barrier.pieces.length = 0`
  on the cached object from `getTrack()`, then reload the page afterwards. The 3D wall stays
  visible (the scene only rebuilds when the arena changes size); only the bouncing is gone.
- The test browser has no graphics card: WebGL runs in software (SwiftShader, check with
  `WEBGL_debug_renderer_info`). The game draws about 5 frames per second there, the old canvas
  version 56, an empty WebGL page 57. Physics runs in fixed steps, so driving tests still work,
  just slowly. Don't judge speed from it; use the fps on the debug line in a normal browser.
- To measure on the real graphics card from WSL, start Chromium yourself with Playwright
  (`playwright-core`) instead of the MCP browser: headless, with
  `--use-angle=gl-egl --enable-gpu --ignore-gpu-blocklist`, and the environment
  `GALLIUM_DRIVER=d3d12 LD_LIBRARY_PATH=/usr/lib/wsl/lib`. Check `WEBGL_debug_renderer_info`:
  it must name the card ("D3D12 (AMD Radeon(TM) 780M)"); "llvmpipe" means software again, which
  is what you get without `GALLIUM_DRIVER`. Count `requestAnimationFrame` calls over 3 s per view
  and per floor, after waiting a few seconds (choosing a floor paints its pictures once). Numbers:
  57 to 60 fps in the driver's seat on every floor (step 18; lava 7.9 until step 19, 59 after);
  60 in 2D and 3D on grass and lava. Split screen (step 21; the page starts with two cars on the
  grid, so the riding views are split): 60 in both riding views on every floor, and at
  `deviceScaleFactor` 1.5 and 2. The first measurement after starting the browser sometimes
  comes out around 50, even on grass.
- The two ways of starting Chromium on the real card don't always agree. `fps-per-view.cjs` also
  passes `--enable-features=Vulkan`; the other scripts don't. With it, shapes drawn on the HUD
  canvas every frame (a filled box and two small dots: the first track map, step 23) cost about
  15 fps in split screen; without it they cost nothing. Copying a prepainted picture with
  `drawImage` costs nothing in either. So measure HUD changes with both, and draw extras from
  pictures painted once. Why remains open: headless Chromium doesn't open `chrome://gpu`.
- Close the Playwright MCP browser before measuring on the real card. With it open (drawing in
  software, plus a test render loop), every view on the real card measured 30 fps; closed, 60
  (step 20). The same goes for any other browser drawing in software, like another session's
  test browser: in step 25 one ran at 740% CPU and every view measured 40 to 44. If all views drop
  alike, look at `ps` before blaming the change.
- The fps scripts step through the views with K, the next-view key (it works before a race). Until
  step 25 they clicked the camera button, which now opens a row instead. `fps-per-view.cjs` in
  the handover folder hides `#start-buttons`, which has been `#start-area` since step 29; step 31
  measured with a copy that hides `#start-area` and clicks the track and floor rows.
- To look at the scene from any angle (a car from the front, say), catch three.js' renderer and
  scene before the page loads: `page.addInitScript` that sets `window.__THREE_DEVTOOLS__` to an
  `EventTarget` and keeps the `detail` of each `observe` event (the renderer, then the scene).
  Then import three.js from the URL the page loaded, make a `PerspectiveCamera`, and call
  `renderer.render(scene, camera)` in a `requestAnimationFrame` loop started from
  `page.evaluate`: it runs after the game's own frame, so the screenshot shows your camera. Cars
  are the scene's `Group` children. Turn on all layers on your camera (`layers.enableAll()`), or
  it misses the drivers and windshields (layers 1 and 2, step 21).
- To find what a frame spends its time on, take a CPU profile through a CDP session
  (`Profiler.start`, wait, `Profiler.stop`) and add up self time per function. In step 17,
  JavaScript was about 1% and "(program)" the rest: waiting for the software renderer.
- Leak test for the tire walls (since step 43 the wall around the track, which stands on the same spots and covers more): on a 4-unit grid, mark every spot a car's middle can reach
  (inside the arena, at least car radius plus tire radius from every tire; for the wall, from every piece). Cut the track at
  16 places with short lines across it. For every pair of cuts, flood-fill from between them.
  If the fill reaches the stretch on the other side, there's a way around, which means a
  shortcut. Two traps from the first attempt: cutting by "nearest track point" leaves holes
  in corners tighter than half the track width, so cut with real lines; and when the far
  stretch is short, shrink the safety margin, or the range flips round and covers almost the
  whole track.
- The leak test with bridges (step 31) floods only the floor. A spot also has to be clear of
  the wall posts (`Track.walls`, car radius plus `WALL_POST`), and it's not reachable inside a
  raised road's outline, except beside a road passing under it (`halfWidth + BRIDGE.underpass`
  from that road's middle). Put cuts only on the floor, away from crossings, so a bridge always
  lies inside one of the two ranges and needs no modeling. Count a leak only if it skips more
  than `2 × (halfWidth + BARRIER.runoff)` along the track: the tire walls allow cutting across
  less than that on the grass inside a tight corner, and in step 31 a short range between two
  cuts in one corner of the figure 8 was reported as a leak until this rule went in. Check the
  test isn't blind: treat the crossing as flat (no walls, no raised outlines) and it must leak.
- Step 40 ran the leak test another way, which also works for tracks with many bridges, where
  few cuts fit on the floor: with the cuts as before, flood-fill the reachable floor once and
  label every spot near the middle of the road (closer than half the road's width) with how far
  along the track its nearest floor point is. A part of the floor that is fine covers one stretch
  of track; if its labels have two gaps longer than `2 × (halfWidth + BARRIER.runoff)`, it joins
  two stretches: a shortcut. Label by the nearest point on the floor only, or the road under a
  bridge gets the bridge's labels. Same blind check: crossings made flat must leak (they did).
  The big round passed it too, at 1280×800.
- To design a knotted track, start from a knot drawing: a torus knot projection
  `((R + cos 5t) cos 2t, (R + cos 5t) sin 2t)` with R = 3 gave the spaghetti track's 5 crossings
  (R = 2 and below, or more lobes, packed the roads too tight). Sample the curve by length, put
  points at ±75 (height 46) and ±230 (height 0) around every second crossing passage along the
  lap, and plain points every 170 units elsewhere, keeping them away from the ramp points: two
  points almost on top of each other make a kink.
- To look at the game's own cars in a given spot (on the bridge, under it), catch them before
  clicking START: wrap `Player.prototype.findRoad` so it adds `this` to a set on `window`, since
  the constructor calls it. Start, pause with Escape (the scene keeps drawing, hide
  `#pause-menu`), then move a car: set `x`, `y`, `angle`, `along` (its middle point),
  `followed` (`getTrack()`) and `raised`, and call `findRoad()`. Setting `along` first keeps a
  car moved to the road under the bridge from being taken for one on it. In a two-player race J
  and K don't switch the view; call `setCamera()` from `camera.ts`.
- On the roller coaster (step 49) a car is placed by `s` and `side` (`placeOnCoaster()`), not by
  x and y. To look at a game car at a spot, wrap `Player.prototype.placeOnCoaster` before picking
  the track so it adds `this` to a set on `window`, then set `s` and `side` and call it. An
  autopilot that steers from `side` and `noseToRoad` works; a jumpy one (big gains, steering at
  once) swings from railing to railing and gives 40 s laps instead of 26.
- To test like a phone (the keyboard hint), turn on touch emulation through a CDP session
  (`Emulation.setTouchEmulationEnabled`), then reload: `pointer: coarse` matches after that.
  Emulation left on by one run was still on in the next, so close the browser afterwards.
- Clear `localStorage` in the test browser after record tests.
- To test the GitHub link without leaving for github.com, stub it with
  `page.context().route('https://github.com/**', (r) => r.fulfill({ body: 'stub' }))`, then
  read the URL of the tab the click opens (`page.waitForEvent('popup')`).

## Numbers worth knowing

Measured in a 1280×800 browser window (arena 966×652 world units). They scale with the
window: the arena grows with it, the track is given in fractions of the arena, but car speed
is in world units.

- Turning circle at full lock: normal radius 81 at speed 253; braking 40 at 127; drifting 41
  at 179 with the car 44° sideways; drifting and braking 21 at 89; during a turbo 113 at 364.
- Turbo charge (`TURBO.slide` 10°): a full-lock drift from straight ahead charges 0.05 s of
  sliding in a 20° turn, 0.10 s in 30°, 0.17 s in 45°, 0.22 s in 60°, 0.35 s in 90°, 0.52 s in
  135°, 0.70 s in 180°, 1.07 s in 270°. With the thresholds of step 42 (0.15, 0.3, 0.5): Turbo from
  about 45°, Super-Turbo from about 90°, Mega-Turbo from about 135°. With those of step 44 (0.13,
  0.22, 0.35): Turbo from about 38°, Super-Turbo from just over 60°, Mega-Turbo from about 90°
  (measured again: 0.12 s at 35°, 0.15 at 40°, 0.22 at 60°, 0.27 at 70°, 0.35 at 90°). The angle
  is how far the car has turned when drift is let go; it turns another 20 to 30° while the
  steering wheel comes back. A short tap (drift and steer
  for 0.15 s, the car turns 19°) charges 0.12 s: no turbo. Holding drift without steering charges
  nothing. Braking while drifting charges about the same.
- To look at the turbo in the browser: catch the game's cars (`findRoad` recipe above), wrap
  `Player.prototype.update` to put `x` and `y` back after each step (the software renderer is so
  slow that the cars reach the tires before the screenshot), hold the drift keys, set
  `driftCharge`, let go, and keep `turbo` topped up while taking the screenshot.
- Steering wheel (`STEERING.time`, step 38: 0.3 s): holding right turns the car 3.5° after 0.1 s,
  13° after 0.2 s, 28.5° after 0.3 s (time 0, the old steering: 18°, 36°, 54°). Hold a key for any
  time and the car ends up turned as far as with time 0, only half the time later (0.15 s).
- Autopilot lap times per steering time, 60 s per track in lanes 0.2, 0.5 and 0.8 (look 70 ahead,
  brake above 30° off). How it presses the keys matters a lot:
  - On and off by the angle alone (deadband 4°): F1 11.6 s at time 0, 12.6 at 0.2, 14 to 16.5 at
    0.3; figure 8 13.1 to 13.7, 14.5 to 15.9, 21 to 24 (tire hits in 60 s: 14 to 16, 12 to 14, 28
    to 31); big round 31.4, 32 to 33, 44 to 49. With 0.3 s it weaves from side to side.
  - Pressing toward the wheel it wants (wanted lock = angle off / 15°, held while the wheel is
    more than 0.1 from it, otherwise let go): F1 12.0 at 0.2, 12.3 to 12.4 at 0.3; figure 8 13.6
    to 14.2 and 13.8 to 14.8 (10 to 11 and 15 hits); big round 32.2 for both.
  So 0.3 s is easy to drive for someone who steers by the wheel, and wobbly for someone who keeps
  pressing until the nose points the right way.
- Tightest corners on the middle line: hairpin and chicane entry about 45, the top-left corner
  51. At full speed you only get round them on the outside line; brake or drift to follow
  the middle.
- One lap is about 2816 world units, about 11 s flat out. A three-lap race takes 35 s plus
  mistakes.
- Speed on grass: 117, on asphalt 260.
- Body lean (step 27, `CAR.lean` 6, 3, 8): 6° out of a full-lock turn at full speed, 5.7° once
  steady; nose down 2.9° braking; nose up 5.8° after "LOS!". Simulated: 6.3° drifting, about 3°
  onto the grass, 8° (the most) into a tire. Back to level within about 0.5 s.
- Track width: 16% of the arena height. The wall (the tires until step 43) stands 40 units from the
  track's edge; a car's middle gets about 7 units onto the grass before it touches it.
- Hitting the wall (step 43, `BARRIER` 0.3, 0.3, 0.6, 0.25), a test car driving straight at the
  arena's edge at full speed with no keys held: at 10°, 20° and 30° it slides along at 240, 213 and
  177; at 45°, 60° and 90° it crashes, bounces 17 to 20 units off and slides at 114, 76 and 72, then
  drives back into the wall (its nose still points there). On the figure 8's bridge, 10° and 20°
  into the railing slide along at 260 and 211, 45° bounces off at 125. Pieces of the wall are never
  closer to a road on the floor than its spots (64, 69, 45 and 48 units from the middle of the
  road on the four tracks at 1280×800).
- The built game is about 161 kB gzipped (615 kB before gzip; 157 and 607 before step 31),
  almost all of it three.js: `index.html` and one JS file. Before three.js (step 17) it was
  about 12 kB.
- The 3D scene at 1280×800 (until step 43): 348 tires, 696 rings stacked two high, about 118,000 triangles and
  21 draw calls per frame, plus the same again for the shadows. In split screen the scene is drawn
  twice per frame and the shadows once.
- Since step 43 the tires are a concrete wall: on F1 at 1280×800, 348 spots and 350 pieces, worked
  out at about 27,000 triangles instead of about 117,000 for the rings (counted from the shapes,
  not measured).
- The figure 8 (step 31) at 1280×800: lap about 2751 units (about 10.6 s flat out, worked
  out), 224 middle points, 295 tires and 160 wall posts. The bridge is 46 high, its underside
  40; each ramp is about 155 units long, about 24° at its steepest (worked out from the points).
  On the ramps and the bridge a car's middle gets 36 from the middle of the road; under the
  bridge, 44. Measured on the adult's card: 60 fps in all four views, two players, on grass and
  lava, with and without Chrome's Vulkan feature.
- The big round (step 33, `size: 2`) at 1280×800: arena 1932×1304, lap about 8016 units, about
  30 s flat out (29.6 to 30.6 s for a test car on autopilot, no braking needed); 618 middle points,
  1103 tires. At 1024×600, 5887 units (about 23 s); at 1920×1080, 12060 (about 46 s). Building the
  track (tire walls included) takes about 0.3 s, against 0.02 s for F1. On the adult's card, 60 fps in all four views on grass, lava and arcade without Vulkan;
  with Vulkan the numbers jumped around (38 to 60, also on F1), so they say little.
- The spaghetti track (step 40, `size: 2`) at 1280×800: lap about 7775 units (about 30 s flat
  out; 28.6 to 31.6 s on autopilot in lanes 0.2 to 0.8), 751 tires, 699 wall posts, 5 bridges
  crossed at 61° to 90°. At 1024×600, 5802 units (22.5 s in the middle lane); at 1920×1080, 11794
  (43 to 48 s). Its first try, six snake legs over one straight road back, was 9968 units (38 s),
  but the kids found it monotonous.

## Traps we hit

- three.js draws the shadow picture during the first `render()` of a frame (split screen turns
  automatic updates off and asks for one per frame). Anything hidden with `visible = false` at
  that moment throws no shadow in either half. To leave something out of one camera only, put it
  on its own layer and leave that layer out of the camera; the sun's shadow camera has all layers
  on, and three.js then uses its layers instead of the viewing camera's.

- Floor painters may leave glow or transparency switched on. `paintFloor()` wraps each painter
  in its own `save()`/`restore()`; keep it that way.
- three.js 0.187 removed `PCFSoftShadowMap`; asking for it logs a warning and falls back to
  `PCFShadowMap`. Soft edges come from `shadow.radius` (`SCENE.shadowSoftness`).
- three.js light is physical: a surface facing the light shows its own color when the light adds
  up to π. `scene.ts` splits π × `brightness` between the sky (ambient) and the sun, by the time
  of day's `shadowDarkness` (`TIMES_OF_DAY`). The sun's share is divided by the sine of its height
  so the floor gets it all, but never by less than sin(`SCENE.fullSunHeight`): at 9° the sides
  facing the sun would otherwise get about 6 times the floor's light and turn white.
- Something far away in the riding views (the sky, sun, moon, stars) must stay inside the camera's
  `far` (3 × the arena's diagonal, `camera.ts`). The sky is a ball 2 diagonals round each camera,
  moved before each half of a split screen is drawn.
- Flat shapes lying in the same plane (the floor, and the track's layers on it) flicker through
  each other in the riding views: white and grey stripes all over the road in step 34, even with
  `polygonOffset` 2 steps apart per layer. The track is drawn instead without a depth test, in a
  fixed order (`renderOrder`: floor -10, then each layer of the track), and everything after it
  is checked against the floor. Anything new lying flat on the floor needs a place in that order.
- Painting the floor picture again every frame (lava before step 19) cost about 8 fps on the
  adult's card. Since step 36 there's no picture; the glow throbs through its paints' color.
- The floor's shapes (step 36) are see-through, but three.js draws anything marked `transparent`
  after everything else, so on top of the track. They are marked not transparent and blend with
  `CustomBlending` instead: three.js then keeps them in its first pass, in `renderOrder`.
  (`NormalBlending` on something not transparent switches blending off.)
- A see-through piece with overlapping shapes (crossing lines, overlapping blobs) would get darker
  where they overlap, unlike a canvas path filled in one go. Each such piece marks the spots it
  painted in the stencil buffer with its own number and skips spots already marked. three.js 0.187
  makes no stencil buffer unless asked (`stencil: true` in `scene.ts`); without it the floors look
  the same except at overlaps. Only 255 such pieces fit per frame (the floors use at most about 30).
- Floor shapes have no depth test, so the invisible plane `floorDepth` writes the floor's depth for
  everything drawn after it. Without it, the slab's sides and anything below the floor would show
  through.
- Depth steps grow with distance squared over `near`. Anything a few tenths of a unit from the
  floor (skid marks, the slab, which is why it has no top face) flickers far away if `near` is 1.
  The 3D camera keeps `near` just in front of the arena; in step 39 a clamp had left it at 1 and
  the slab's top showed through the whole floor in brown stripes.
- Thin floor lines (1 world unit) have no blurrier far-away versions as a picture had (mipmaps): far
  away in the riding views they may flicker while driving. Not seen in still screenshots (step 36).
- During a session another project's dev server took over port 5199 after ours stopped, and a
  profile measured the wrong app. Check the page title before measuring.
- The start button and the player, view and floor rows under it are clicked with the mouse. Space
  and Enter are game keys: `input.ts` swallows them, and a button that kept focus would be
  clicked again by them, so each one lets go of focus after the click.
- Saved records belong to the browser origin, and that includes the port. If another dev
  server already holds port 5173, Vite moves to 5174 and the saved records seem to be gone.
  The online game keeps its own records too.
- Every `position: fixed` element with a `transform` (the start area, the GitHub icon, and the
  left column until step 30) is a layer of its own. A `z-index` on something inside one, like
  the left column's floor row in step 15, can't lift it over another layer; put the `z-index`
  on the outer element.
- Stop a background dev server by its process id (`ss -ltnp | grep 5173`), not with
  `pkill -f vite…`: the pattern also matches the shell running `pkill`, which kills
  itself before the rest of the command runs. The adult may also have their own
  `npm run dev` on 5173; leave that one alone.
- Keyboard ghosting: in two-player mode up to six keys are held at once. The key left of 1
  (§ on Swiss keyboards) shows which keys the game sees.
- A session can't change its working directory to another folder. Start Claude Code in the
  repo folder.
- `gh` 2.46 knows `gh repo edit --visibility public`, but not
  `--accept-visibility-change-consequences`. Check `--help` before suggesting a flag.
- `gh pr edit` (2.46) stops with a GraphQL error about "Projects (classic)" being deprecated and
  changes nothing. Edit a pull request through the REST API instead:
  `gh api -X PATCH repos/mrpia/arena-race/pulls/<number> -f title=… -F body=@file.md`.
- The Firebase CLI (`firebase-tools`) is installed globally under nvm's Node 22; switching nvm
  to another Node version hides it. Its network calls need the command sandbox off, and
  `firebase login --no-localhost` is interactive: the adult runs it in their own terminal.
- Firebase Hosting gives `index.html` `max-age=3600` unless `firebase.json` says otherwise
  (found in math-quizz, its commit `47fef35`). That's why `/` and `/index.html` are `no-cache`.
- In a worktree (`.claude/worktrees/<name>`) there's no `node_modules`, and none is needed: Node,
  `tsc` and `npx vite` find the main checkout's, a few folders up. Give its dev server a port of
  its own (`npx vite --port 5288 --strictPort`), since another session may hold the usual ones.
- From a worktree, the Playwright MCP still saves screenshots in the main checkout's
  `.playwright-mcp/`, next to other sessions' files. Give yours a prefix and delete only those.
- At about 5 frames per second, the test browser runs the physics in chunks of a dozen steps, so a
  key held for 350 ms steered for about 0.6 s, and a turn timed from the start line ended in the
  tires (step 27). To see how a car looks in a given state, drive a test car instead, then call
  `placeCar()` (from `cars.ts`) on the scene's car with the test car, inside your own render loop
  (see the recipe for looking at the scene from any angle).
- A test page busy drawing in software once let `page.goto()` time out after 30 s (step 31). Wait
  for `domcontentloaded` with a longer timeout instead.
- Three things a test car found on the figure 8 that the middle line didn't (step 31): the rows
  of tires between the roads met at the corners of the crossing, right at the edge of the road
  under the bridge, so a car in its lane hit them; the first post of a ramp's side wall stood
  where the ramp leaves the floor, so a car in its lane hit it before it was on the ramp; and
  the loops came within 72 units of the arena's edge, where the tires along the edge touch the
  asphalt. Drive test laps in both lanes (`lane` 0.2 and 0.8), not only along the middle.
- Screenshots at chosen spots miss what happens between them. In step 31 the riding camera dived
  to the floor in front of every ramp, between two spots that looked fine; a review found it, and
  logging the camera's height every step of a test lap (`followCars()` with the test car, then
  `screenParts(1)[0].camera.position`) confirmed and later cleared it.

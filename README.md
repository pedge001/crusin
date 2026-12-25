# Pacific Rush

Choose **Play Game** to open track selection. All four routes are unlocked. Choose a route and then a car, or select Race options to adjust radio, tilt or rendering before choosing a route. Each track has separate standard, assisted and daily times and personal ghosts.

## Living world • 4.10.0

Watch the shoulders and follow the keep-left or keep-right warnings. Drift on pavement within 24 metres of a crowd to earn 18 boost once per grandstand. Three clean stunts unlock gold scenery accents for the rest of the race. Some seeded runs start with them.

- Rainforest Run adds a falling redwood, waterfall runoff and a floatplane landing alongside the bridge. Watch for logging trucks.
- Highway 101 adds a roller and jackknifing trailer. The helicopter makes a low pass as you approach the summit.
- Grand Canyon Run adds a moving dust devil, a crumbling shoulder and a larger stampede at the spiral approach.
- Vegas Run adds a stunt plane, tumbling casino die, limousine convoy and fireworks over the Strip.

## Arcade driving • 4.9.0

Double-tap Gas within a quarter second for a wheelie. Do it in the last 0.85 seconds before a marked jump at 85 mph or more for a backflip. Straighten out before landing to earn 36 boost. Hold drift and steer hard above 72 mph, then unwind on the road for 16 boost. Large rear impacts can pop rivals into the air. Guardrails kick the car back toward the road. Reduced motion keeps stunt rewards while steadying the camera.

## Track design • 4.8.0

Look for amber takeoff lights as the road crests. On Rainforest Run, line up as four lanes narrow to two and carry at least 72 mph across the broken Willamette trestle. The four courses now have banked curves, longer views from the peaks and steeper descents.

## Rainforest Run • 4.7.0

After the lift bridge, follow the sweeping turns into Seattle. The final quarter has ten alternating bends, with an 80-metre straight to the finish. All five cars turn up to 24% harder at full steering on this course. Small corrections still work in the rain.

The route remains 6.95 km long. The checkpoints, time bonuses, bridge timing and speed limits are unchanged. The revised route uses replay version 6. Old Rainforest Run ghosts stay in storage and will no longer play against the new layout. Existing leaderboard times remain. Deploy the server and client together.

## Five-car garage • 4.6.0

* **Viva XR** is a pink, 1,150 kg hot hatch. Its short wheelbase, 140% handling and quicker steering response suit tight gaps and late turns. Use small inputs on a wet road. Top speed is 136 mph on level ground.
* **Fiamma V12** is a scarlet mid-engine supercar. It reaches 170 mph on level ground and 199 mph with boost. It has a shorter boost tank and 92% handling. Line up early, then hit boost as you straighten out.
* Rosso GT, Apex RS and Tempest X retain their original tuning and saved car numbers. The garage remembers your selection. On small screens, scroll down for the last two cars.

## Seattle finish • 4.5.2

Rainforest Run carries the preceding leg’s cruising speed through Seattle. Rain still reduces grip. The clock, medal targets and rival tuning are unchanged. Deploy the complete release together. Previous Rainforest ghosts are incompatible with the updated physics. Existing leaderboard times stay on the board.

## Quality checks • 4.5.1

See the [QA report](QA.md) for results and instructions. Solid boulders change Highway 101 and Grand Canyon replay physics.

## Drafting and slingshots • 4.5

Hold the accelerator and follow a rival within 44 metres at racing speed. The closer and straighter you follow, the faster the blue meter fills. When it turns gold, steer into a clear lane while staying on the gas. A longer tow gives a longer burst. Clear that rival by five metres within 3.5 seconds of launch to earn 15 boost. Braking, drifting, contact or lifting off cancels the tow. Rivals can draft you and each other.

The top-right label identifies the installed build, even offline. Close every open game tab and the installed app after an update, then reopen online.

For later releases run `npm version patch --no-git-tag-version` (or substitute `minor` or `major`). The version script stamps the HTML label, asset URLs and worker cache from package.json. Run `npm test` before packaging.

## Install and play offline

Use HTTPS on Railway or GitHub Pages, or localhost for development. The title screen reports **Offline ready** after the complete release has been cached. Open the installed app once online and wait for this message before going offline. Clearing site data or browser storage eviction requires another online visit.

- On iPhone or iPad, open the URL in Safari, tap Share, choose Add to Home Screen, enable Open as Web App if offered, and tap Add.
- In Chromium browsers, use Install app on the title screen or the browser install menu. Safari on Mac supports File → Add to Dock.
- Offline scores stay on the device. Reconnecting restores access to the shared board. Offline runs are never uploaded automatically.

Deploy the entire root together. When publishing changes to cached assets, bump the release identifier in `sw.js` and update its file list for new assets. Close all game tabs and relaunch to activate a waiting release. The worker never intercepts leaderboard requests.

## Alternate routes • 4.4

Each course has three hidden forks between checkpoints. Look for openings in the barriers and changes in the road surface. Rivals can use the same roads. See [the spoiler guide](ROUTES.md) for locations. The changed physics use new replay versions, so older ghosts will no longer load.

## Driving feedback • 4.4

Each car has a synthesized engine, with six simulated gears, throttle response, intake noise and tunnel echo. Engine volume adjusts its level within Effects. Set Controller vibration to zero to disable it. Supported controllers respond to shifts, slides, rough roads, boost, landings and impacts. Browser and hardware support varies.

## Handling and rivals • 4.3

Steering builds and releases a little more gradually. Tap to adjust your line, then unwind the wheel as you exit a corner. Holding a sharp turn at speed scrubs off momentum, especially on slippery pavement. Listen for tire noise and watch for skid marks. Short taps and steering below half lock have no extra speed penalty.

Rivals look ahead through bends and set up for passes earlier around buses and trucks. Drivers can use a short burst when racing side by side, followed by a cooldown. The starting grid, speed limits, checkpoint times and medals are unchanged.

The new physics change input replays. Older personal ghosts stay in storage and no longer load. Existing leaderboard times remain. Deploy the client and server together.

## Rainforest Run • 4.2

Choose **Rainforest Run** in Track Select for a 6.95 km trip from Cannon Beach to Seattle. The clock starts at 30 seconds. Five checkpoints add 22 seconds each. Par is 2:15.8. Finish for bronze, place in the top five under 2:15 for silver, top three under 2:10 for gold, or first under 2:05 for author.

* Find the three coffee cups along the right shoulder for 50 boost each.
* Watch for fog banks, logging trucks, elk, and slick pavement near the falls. The two tunnels on US 26 lead into Portland.
* The Columbia lift bridge runs on a 24-second cycle with a five-second closure. Check the countdown from 400 m away. Cars that reach a closed gate wait until it opens.
* Race options include an always-visible bridge clock before the crossing, lighter fog, reduced rain and spray, a wiper, and softened tunnel lighting.

The track uses its own standard, assisted, and daily boards and ghosts. The server signs random seeds at `/api/pnw-start` using the existing Railway volume key. Daily challenges share a UTC date seed. Offline scores stay on the device. Deploy the server and client together.

## Rival drivers • 4.1

Watch the yellow cue below your position for nearby challengers. Drivers check traffic ahead and behind before changing lanes, commit to an opening, and brake if both sides are blocked. They can make a single defensive move before a cooldown. Passing a rival gives them a brief chance to fight back.

- Lupe favors the inside of bends. Drifter prefers an outside pass.
- Gridlock protects a lead earlier than the other drivers.
- Skipper goes for gaps early. Disco accepts tighter margins and favors the right.
- Nova has the strongest response to being passed. Coyote combines counterattacks with more frequent defense.
- Kite waits for an opening and saves pace for the finish. Flash has the strongest final sprint.

Highway 101, Grand Canyon and Vegas use new ghost versions because rival decisions affect collisions and replay timing. Existing leaderboard scores remain. Deploy the client and server together.

## Impacts and flight • 4.0

Roadwork barriers, cones, drums, wooden fences, crates, mailboxes and small roadside signs can break. Flying pieces can knock down nearby props. Permanent road boundaries remain solid. The player car shows temporary panel damage, glass cracks and loose bumper movement after impacts. Reduce motion suppresses camera kicks and flying fragments. Reduce flash suppresses sparks.

Approach the Highway 101 bridge ramp at 90 mph or faster. Ease off steering at takeoff and use small corrections in flight. A stable landing on the pavement earns 12 boost. A rough landing costs speed and briefly reduces control. The car rights itself after a rollover. The results screen includes clean landings and broken objects.

Physics changes start new personal ghost records for each track. Existing times stay on the boards. Deploy the complete project, including roadside.js and the new server, together.

## Graphics 3.3

All five player cars have new paint, glass, wheel and light details. In Auto and Cinematic, a rear-facing camera captures nearby scenery for reflections on the player car. Performance mode, reduced motion and lower adaptive resolutions use simpler reflections.

Vegas Run keeps mountains clear of the highway. Rock faces along Cajon and Mountain passes slow the car and push it away from the wall. The new collision rules use Vegas replay version 2, so previous Vegas ghosts no longer load. Existing leaderboard times remain.

## Graphics settings

Settings → 3D graphics provides Auto, Cinematic and Performance. Auto scales down resolution and expensive passes when frame rate drops. Cinematic keeps shadows, reflections on wet sections, bloom and speed blur. Performance skips these passes. Reduce motion suppresses speed blur and camera motion. Reduce weather turns down precipitation. Press C or tap the speed to cycle to the dashboard with live instruments. The suspension is visual and leaves the fixed-step vehicle physics unchanged.

## Highway 101

Race your chosen car against nine rivals and the clock on an original, compressed 12 km route. Start at the Four Level Interchange in Los Angeles and reach Gaviota Pass after dark. Finish within the time limit to win. Place first in under 3:40 for gold. The route has five extensions, 65 seconds to start and 255 seconds total. The daily variant increases traffic and changes the lane seed at midnight UTC.

## Grand Canyon Run

This compressed 7.3 km race starts on the Arizona rim at sunrise. Drive through New Mexico dust, Wolf Creek Pass, the high plains, the Bighorns and the Black Hills. The last tunnel opens toward Mount Rushmore at night. Start with 30 seconds. Five gates add 22 seconds each. Par is 2:15.7.

Finish before time expires for bronze. Silver requires a top-five finish under 2:15, gold a top-three finish under 2:10, and author first place under 2:05. Watch for drifting dust, rolling rocks and wildlife. Take the last right-hand spiral slowly or drift. The five daily variations change weather, crossings or wind. Reduce weather, raise night brightness, enable early warnings or replace wildlife with cones under Settings.

## Vegas Run

Race 6.95 km from tree-lined State Street in Redlands through Cajon Pass, Barstow, Baker and Primm. Follow the Strip to the downtown LED canopy. The clock starts at 30 seconds with five 22-second extensions. Par is 2:15.7. Watch for shortcut openings, summit jumps and roadwork on the approach to the Strip.

Each standard run gets a seeded dust storm or downpour between Redlands and the Strip. Daily runs share the same conditions for the UTC date, including a clear-sky variant. The Node server signs regular seeds for score verification. Offline and static-host runs use local seeds. Keep the generated .vegas-key with scores.json on your Railway volume so in-progress races remain valid across restarts.

## Run

Use Node 18 or newer. Run `npm start` and open http://localhost:3000 in a WebGL 2 browser. Run `npm test` for collision, timing and deterministic replay checks on all tracks. No runtime packages or build step are required.

## Controls

- Steer with arrows or WASD. Double tap gas for a short burst. Hold Space while steering to drift. Shift spends boost. Close passes, truck drafting, jumps, drifting and checkpoints replenish it.
- C cycles chase, high and in-car views. Hold B to look back. R and T change the radio. M toggles sound. Esc pauses. Hold Backspace to restart.
- Standard gamepad uses left stick or D-pad, RT gas, LT brake, A drift, X boost, Y camera, bumpers radio, right stick click look back, Start pause and held Select restart.
- Touch uses on-screen buttons and defaults to auto gas. Tap speed for camera or the station name for music. Enable tilt in the pre-race menu over HTTPS on a supported phone. Landscape is recommended.
- Use the high view before the bridge jump. Stay above 90 mph. Look for gaps in the barriers to enter hidden shortcuts.
- Settings include assisted steering, extra time, contrast choices, reduced motion, captions and audio levels. Strong steering, assisted braking and extended time have their own leaderboard class.

## Hosting

GitHub Pages can serve the root directory directly. Scores and the best ghost stay in browser storage on Pages. Keep the .nojekyll file. A score on one origin does not transfer to another.

Railway runs `npm start` using PORT. Generate a domain and mount a persistent Railway volume at `/data` before sharing the leaderboard. The app uses RAILWAY_VOLUME_MOUNT_PATH, then DATA_DIR, then .data. Without a volume, redeployment may reset scores. Use one replica for the JSON file store. Play on the Railway domain to see shared scores. This build does not connect a GitHub Pages site to a separate Railway API.

Submitting three initials sends the run inputs and settings to the same-origin Node server. It replays the run, filters initials and retains the ten fastest entries per class (initials, ticks and input hash). No accounts or analytics. Daily times use UTC. This lightweight verifier is for friendly competition and does not detect bots.

## Assets

The cover and panoramic backdrops are generated illustrations for Pacific Rush. Vehicles, foliage, structures and roads are rendered procedurally. The 3D view uses a secondary camera for wet-road reflections and automatically scales down rendering on slow devices. The Canvas fallback shares the race simulation and uses simplified scenery. Music uses Web Audio. Announcer speech depends on available browser voices. Font licenses and Three.js license accompany the assets. The bundled engine.js contains Three.js 0.180.0. To rebuild it after changing src/engine.js, install three@0.180.0 and esbuild locally, then run `npx esbuild src/engine.js --minify --bundle --format=esm --outfile=engine.js`.

## Play online

https://pedge001.github.io/crusin/

## Safari and lightweight graphics

No database is needed to race. Open the hosted game in a browser, select Play Game and choose a track. If the 3D view stays blank, choose Race options and Race in lightweight mode on the track selection screen or append `?graphics=lite` to the game URL. This uses Canvas 2D with the same physics, checkpoints, input and scoring. If a 3D frame comes back blank, the game retries with direct rendering. A second blank frame, context loss or a 3D startup failure switches to Canvas automatically. Blocked audio also allows silent play. For the optional WebKit smoke test, run python test/webkit.py while the server is running with Playwright for Python and its WebKit browser installed. The server and new client files, including lite.js, belong together in the project root.

## Play online

https://pedge001.github.io/crusin/

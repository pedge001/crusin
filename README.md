# Pacific Rush • Highway 101

Race a red sports sedan against nine rivals and the clock on an original, compressed 12 km route. Start at the Four Level Interchange in Los Angeles and reach Gaviota Pass after dark. Finish within the time limit to win. Place first in under 3:40 for gold. The route has five extensions, 65 seconds to start and 255 seconds total. The daily variant increases traffic and changes the lane seed at midnight UTC.

## Run

Use Node 18 or newer. Run `npm start` and open http://localhost:3000 in a WebGL 2 browser. Run `npm test` for a deterministic route and replay check. No runtime packages or build step are required.

## Controls

- Steer with arrows or WASD. Double tap gas for a short burst. Hold Space while steering to drift. Shift spends boost. Close passes, truck drafting, jumps, drifting and checkpoints replenish it.
- C cycles chase, high and in-car views. Hold B to look back. R and T change the radio. M toggles sound. Esc pauses. Hold Backspace to restart.
- Standard gamepad uses left stick or D-pad, RT gas, LT brake, A drift, X boost, Y camera, bumpers radio, right stick click look back, Start pause and held Select restart.
- Touch uses on-screen buttons and defaults to auto gas. Tap speed for camera or the station name for music. Enable tilt in the pre-race menu over HTTPS on a supported phone. Landscape is recommended.
- Use the high view before the bridge jump. Stay above 90 mph. Wide yellow shoulders marked CUT give a temporary speed advantage.
- Settings include assisted steering, extra time, contrast choices, reduced motion, captions and audio levels. Strong steering, assisted braking and extended time have their own leaderboard class.

## Hosting

GitHub Pages can serve the root directory directly. Scores and the best ghost stay in browser storage on Pages. Keep the .nojekyll file. A score on one origin does not transfer to another.

Railway runs `npm start` using PORT. Generate a domain and mount a persistent Railway volume at `/data` before sharing the leaderboard. The app uses RAILWAY_VOLUME_MOUNT_PATH, then DATA_DIR, then .data. Without a volume, redeployment may reset scores. Use one replica for the JSON file store. Play on the Railway domain to see shared scores. This build does not connect a GitHub Pages site to a separate Railway API.

Submitting three initials sends the run inputs and settings to the same-origin Node server. It replays the run, filters initials and retains the ten fastest entries per class (initials, ticks and input hash). No accounts or analytics. Daily times use UTC. This lightweight verifier is for friendly competition and does not detect bots.

## Assets

The title illustration was generated for Pacific Rush. Vehicles, scenery and music use procedural geometry and Web Audio. Announcer speech depends on available browser voices. Font licenses and Three.js license accompany the assets. The bundled engine.js contains Three.js 0.180.0. To rebuild it after changing src/engine.js, install three@0.180.0 and esbuild locally, then run `npx esbuild src/engine.js --minify --bundle --format=esm --outfile=engine.js`.

## Play online

https://pedge001.github.io/crusin/

## Safari and lightweight graphics

No database is needed to race. Open the hosted game in a browser, select Start Race, then Race. If the 3D view stays blank, choose Race in lightweight mode on the setup screen or append `?graphics=lite` to the game URL. This uses Canvas 2D with the same physics, checkpoints, input and scoring. WebGL initialization and context failures switch to this renderer automatically. The server and new client files, including lite.js, belong together in the project root.

## Play online

https://pedge001.github.io/crusin/

# Pacific Rush • QA report

## Full races

The release check uses light steering assist, ordinary inputs, boost and seed 10297. The automated driver completed all 20 combinations and all six timing gates. Each recorded input log reproduced the complete final simulation state. Times in seconds for v4.7.0 are shown below.

| Track | Rosso GT | Apex RS | Tempest X | Viva XR | Fiamma V12 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Highway 101 | 205.95 | 204.73 | 211.08 | 217.55 | 200.93 |
| Grand Canyon Run | 131.48 | 136.25 | 133.13 | 132.73 | 134.72 |
| Vegas Run | 134.02 | 125.80 | 126.72 | 134.78 | 133.60 |
| Rainforest Run | 123.48 | 121.07 | 126.35 | 130.12 | 114.17 |

The automated driver scales steering corrections down for the Viva’s higher handling. The garage test measures lateral displacement after 15 ticks at full lock and straight-line speed with and without boost.

Four additional races took all three shortcuts on each course with traffic enabled. Isolated shortcut comparisons saved 2.03–5.20 seconds. The V12 driver uses partial steering on approach and boosts 100 metres after the fork on both lines. Rivals also entered and rejoined from every route in controlled tests.

## Rainforest Run shortcut graphics • v4.7.2

The geometry test compares the edges of adjacent strips and the ends of consecutive sections in the rendered pavement. All 604 sections passed, including the 20-metre approaches, exits and 200-metre loading boundaries. The same replay traversed Forest Fire Road, Old Highway and Timber Trail in WebGL and Canvas. The simulation and replay version are unchanged.

## Rainforest Run steering and turns

Counting heading changes of at least 4° in one direction at five-metre intervals gives 35 bends, up from 28. The last quarter has ten bends of 11–28°. In the bridge exit test at 45 m/s, each car travelled 19–20% farther sideways during a quarter-second of full steering in either direction. The test also checks the straight bridge deck, smooth curve transitions and the final 80 metres.

## Findings and changes

- **Terrain.** The Grand Canyon spiral now checks both decks in world space. A Highway 101 rock formation was moved outside the bypass. The scan checked 888,876 terrain triangles against the main roads and branches through 3.2 metres above pavement. Zero intersections remained.
- **Solid obstacles and recovery.** All nine intentional boulders use collision bodies. The driver recovered at least 40 metres beyond each boulder with and without damage immunity. Tests also cover shortcut pileups, parked cars, barriers and oncoming traffic.
- **Drafting.** All 20 controlled duels produced a clean slingshot pass. The Viva starts 16 metres behind on Rainforest Run. Other duels start 20 metres behind. Tests check acceleration, rival drafting and cancellation.
- **Leaderboard.** The server computes times from inputs and requires an explicit replay version. Isolated HTTP tests cover deduplication, assisted scores, invalid inputs, missing or old versions, and invalid or misapplied seed signatures. These checks do not detect automated drivers.
- **Mobile and offline.** The mobile test shuts down the origin before reloading the PWA, then verifies bottom control hit targets in four viewport sizes. Chromium uses touch swipes and WebKit uses scripted scrolling. Physical iPhone and Mac Safari testing is separate.
- **Seattle.** The new course retains the previous leg’s cruising speed through Seattle. The rain grip penalty remains.

Cinematic finish-line playback is deferred. These replay checks cover ghost and leaderboard simulation.

## Repeat the checks

Run `npm run test:qa` from the repository root with Node 18 or newer. The HTTP test uses a temporary loopback port and disposable data.

Browser tests require Python Playwright with Chromium and WebKit. Run `python test/mobile.py` for the offline layout tests. With `npm start` running, execute `python test/terrain.py` and `python test/webkit.py`. Use `RUSH_URL` for another local port and optionally set `CHROMIUM_PATH` and `WEBKIT_PATH` for custom browser executables.

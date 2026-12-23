# Pacific Rush • QA report

## Full races

The release check uses light steering assist, ordinary inputs, boost and seed 10297. The automated driver completed all 12 combinations and all six timing gates. Each recorded input log reproduced the complete final simulation state. Times in seconds for v4.5.2 are shown below.

| Track | Rosso GT | Apex RS | Tempest X |
| --- | ---: | ---: | ---: |
| Highway 101 | 205.95 | 204.73 | 211.08 |
| Grand Canyon Run | 131.48 | 136.25 | 133.13 |
| Vegas Run | 134.02 | 125.80 | 126.72 |
| Rainforest Run | 124.58 | 126.07 | 126.53 |

Four additional races took all three shortcuts on each course with traffic enabled. Isolated shortcut comparisons saved 2.03–4.63 seconds. Rivals also entered and rejoined from every route in controlled tests.

## Findings and changes

- **Terrain.** The Grand Canyon spiral now checks both decks in world space. A Highway 101 rock formation was moved outside the bypass. The scan checked 882,456 terrain triangles against the main roads and branches through 3.2 metres above pavement. Zero intersections remained.
- **Solid obstacles and recovery.** All nine intentional boulders use collision bodies. The driver recovered at least 40 metres beyond each boulder with and without damage immunity. Tests also cover shortcut pileups, parked cars, barriers and oncoming traffic.
- **Drafting.** All 12 controlled duels produced a clean slingshot pass. Tests check acceleration, rival drafting and cancellation.
- **Leaderboard.** The server computes times from inputs and requires an explicit replay version. Isolated HTTP tests cover deduplication, assisted scores, invalid inputs, missing or old versions, and invalid or misapplied seed signatures. These checks do not detect automated drivers.
- **Mobile and offline.** The mobile test shuts down the origin before reloading the PWA, then verifies bottom control hit targets in four viewport sizes. Chromium uses touch swipes and WebKit uses scripted scrolling. Physical iPhone and Mac Safari testing is separate.
- **Seattle.** Version 4.5.2 retains the previous leg’s cruising speed through Seattle. The rain grip penalty remains.

Cinematic finish-line playback is deferred. These replay checks cover ghost and leaderboard simulation.

## Repeat the checks

Run `npm run test:qa` from the repository root with Node 18 or newer. The HTTP test uses a temporary loopback port and disposable data.

Browser tests require Python Playwright with Chromium and WebKit. Run `python test/mobile.py` for the offline layout tests. With `npm start` running, execute `python test/terrain.py` and `python test/webkit.py`. Use `RUSH_URL` for another local port and optionally set `CHROMIUM_PATH` and `WEBKIT_PATH` for custom browser executables.

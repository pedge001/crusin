const Rush = require("../sim");
const assert = require("node:assert/strict");
// Use only normal controls, with traffic and rivals enabled for the full race.
function drive(R, opts, { verify = true, shortcuts = false } = {}) {
  const visited = new Set();
  const phase = R === Rush ? 7 : R === Rush.canyon ? 0 : 3;
  const g = R.create(opts),
    log = [];
  let duels = 0,
    changes = 0,
    contacts = 0,
    rank = 10,
    stalled = 0,
    worst = 0;
  while (!g.done && g.t < 20000) {
    let d = Math.sin(g.s / 300 + phase) * 3;
    const near = [...g.rivals, ...g.traffic]
      .filter((a) => a.s > g.s - 1 && a.s - g.s < (g.v - a.v) * 0.8 + 8)
      .sort((a, b) => a.s - b.s)[0];
    if (near && Math.abs(near.d - g.d) < 2.3)
      d = R.clamp(
        near.d + (g.d > near.d ? 2.65 : -2.65),
        1 - R.width(g.s),
        R.width(g.s) - 1,
      );
    if (shortcuts) {
      const r = R.routes.find(
        (r) => g.s >= r.start - 135 && g.s < r.start + 58,
      );
      if (r) d = r.side * (R.width(g.s) + (g.s < r.start - 10 ? -0.45 : 1.95));
      if (g.route) {
        d = R.branch(g.route, g.s).center;
        visited.add(g.route.kind);
      }
    }
    const boost =
      !near && g.v > 35 && g.boost > 0 && !g.off && Math.abs(d - g.d) < 0.8;
    const bits =
      257 +
      32 *
        Math.round(
          R.clamp(
            (d - g.d) * (5 / Math.max(1, R.garage[g.car].handling)),
            -8,
            8,
          ),
        ) +
      (boost ? 8 : 0);
    const old = g.s;
    R.tick(g, bits);
    log.push(bits);
    if (g.rank !== rank) {
      changes++;
      rank = g.rank;
    }
    if (g.rivals.some((a) => Math.abs(a.s - g.s) < 20)) duels++;
    if (g.s - old < 0.05 && !g.wait) stalled++;
    else stalled = 0;
    worst = Math.max(worst, stalled);
    if (!verify) continue;
    const cars = [
      g,
      ...g.traffic,
      ...g.rivals,
      ...R.parking,
      ...R.rocks,
      R.patrol,
    ].sort((a, b) => a.s - b.s);
    for (const [i, a] of cars.entries()) {
      assert(Number.isFinite(a.v + a.d + a.s));
      for (let j = i + 1; j < cars.length && cars[j].s - a.s <= 7; j++) {
        const b = cars[j];
        if (R.contact(g, a, b)) {
          if (!contacts) console.log("OVERLAP", R.id, g.t, a.s, b.s, a.d, b.d);
          contacts++;
        }
      }
    }
  }
  if (shortcuts)
    assert.deepEqual(
      [...visited],
      R.routes.map((r) => r.kind),
    );
  return { g, log, duels, changes, contacts, worst };
}
module.exports = drive;
if (require.main === module) {
  console.log(
    "Track, car, result, seconds, place, hits, nearby rival ticks, rank changes, unresolved contacts, longest stall in ticks",
  );
  for (const R of [Rush, Rush.canyon, Rush.vegas, Rush.pnw]) {
    for (let car = 0; car < Rush.garage.length; car++) {
      const opts = {
        car,
        seed: 10297,
        track: R.id,
        assist: "light",
        version: R.version,
        daily: 0,
      };
      if (car === 0) {
        const via = drive(R, opts, { shortcuts: true });
        assert.equal(via.g.done, "finish");
        assert.equal(via.g.gate, 6);
        assert.equal(via.contacts, 0);
        console.log(R.id, "all shortcuts, six gates and finish passed");
      }
      const result = drive(R, opts);
      const { g, log, duels, changes, contacts, worst } = result;
      assert.equal(g.done, "finish");
      assert.equal(g.splits.length, 6);
      assert.equal(contacts, 0);
      assert(worst < 120, "stalled for two seconds");
      assert(duels > 600 && changes >= 5, "field not competitive");
      const replay = R.create(JSON.parse(JSON.stringify(opts)));
      for (const bits of log) R.tick(replay, bits);
      assert.deepEqual(replay, g);
      console.log(
        R.id,
        car,
        g.done,
        (g.t / 60).toFixed(2),
        g.rank,
        g.hits,
        duels,
        changes,
        contacts,
        worst,
      );
    }
  }
}

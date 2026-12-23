const assert = require("node:assert/strict");
const coast = require("../sim");

// Approach each fork on the highway. After setup, only feed player inputs.
// Remove unrelated traffic to compare the two lines under equal conditions.
function run(R, r, car, take, ai = false) {
  const g = R.create({ car, seed: 10297, assist: "light" });
  const a = ai ? g.rivals[R.routeDriver(g, r)] : g;
  Object.assign(g, {
    rivals: ai ? [a] : [],
    next: Infinity,
    s: r.start - (ai ? 270 : 105),
    gate: r.gate,
    seg: R.segment(r.start),
    time: 60,
  });
  Object.assign(a, { s: r.start - (ai ? 200 : 105), d: 0, v: 61, line: 0 });
  let entered = false,
    clear = false,
    air = false,
    covered = false;
  const end = r.end + 30;
  while (a.s < end && !g.done && g.t < 1800) {
    let aim =
      take && g.s < r.end
        ? r.side * (R.width(g.s) + (g.s < r.start - 10 ? -0.4 : 2))
        : 0;
    if (g.route) aim = R.branch(g.route, g.s).center;
    // The V12 needs a gentler turn-in. Apply the same boost on both
    // lines 100 metres past the fork, once the car is lined up.
    const fast = R.garage[car].speed > 70;
    const limit = fast && g.s < r.start - 30 ? 5 : 8;
    const input = Math.round(R.clamp((aim - g.d) * 4, -limit, limit));
    const boost = fast && g.s >= r.start + 100 ? 8 : 0;
    const old = a.s;
    R.tick(g, ai ? 256 : 257 + 32 * input + boost);
    assert(a.s - old < 3, "unbounded progress");
    assert.equal(g.gate, r.gate);
    if (a.route) {
      entered = true;
      const lane = R.branch(r, a.s);
      const { mid, clear: limit } = R.bounds(lane);
      assert(Math.abs(a.d - mid) <= limit + 1e-6);
      if (Math.abs(a.d) > R.width(a.s) + 9) clear = true;
      if (lane.covered) covered = true;
      if (a.h > 0.1) air = true;
    }
  }
  assert(
    a.s >= end && !a.route && Math.abs(a.d) < R.width(a.s),
    r.name + " merge",
  );
  assert.equal(entered, take, r.name);
  assert.equal(clear, take);
  if (take && !ai) {
    assert.equal(g.hits, 0, r.name);
    if (r.jump) assert(air);
    assert.equal(covered, ["bore", "garage"].includes(r.kind));
  }
  return g.t / 60;
}

for (const R of [coast, coast.canyon, coast.vegas, coast.pnw]) {
  assert.equal(R.routes.length, 3);
  for (const r of R.routes) {
    assert(!R.gates.some((s) => s >= r.start && s <= r.end));
    const saved = R.garage.map(
      (_, i) => run(R, r, i, false) - run(R, r, i, true),
    );
    console.log(R.id, r.name, saved.map((s) => s.toFixed(2)).join(" / "));
    for (const seconds of saved) assert(seconds >= 2 && seconds <= 8, r.name);
    run(R, r, 0, true, true);
    // Mid-link shoulder driving and approaches missing a checkpoint cannot join.
    for (const [s, gate] of [
      [r.start + 120, r.gate],
      [r.start + 1, r.gate + 1],
    ]) {
      const g = Object.assign(R.create(), {
        s,
        d: r.side * (R.width(s) + 1),
        gate,
        v: 52,
        rivals: [],
        next: Infinity,
      });
      R.tick(g, 257);
      assert(!g.route);
    }
    // Both walls are solid even during temporary crash immunity.
    for (const side of [-1, 1]) {
      const s = r.start + 252,
        lane = R.branch(r, s);
      const g = Object.assign(R.create(), {
        s,
        route: r,
        d: lane.center + side * lane.half,
        gate: r.gate,
        v: 51,
        rivals: [],
        next: Infinity,
      });
      R.tick(g, 257);
      assert(g.hits && g.v < 48);
      g.d += side * 4;
      R.tick(g, 257);
      const { mid, clear } = R.bounds(R.branch(r, g.s));
      assert(Math.abs(g.d - mid) <= clear + 1e-6);
    }
  }
}

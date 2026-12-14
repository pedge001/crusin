const assert = require("node:assert/strict");
assert.equal(require("../sim").vegasTrack, false);
assert.equal(require("../sim").canyon.vegasTrack, false);
assert.equal(require("../sim").vegas.vegasTrack, true);
const R = require("../sim").vegas;
const opts = {
  track: "vegas",
  seed: 10297,
  version: R.version,
  daily: 0,
  assist: "light",
};
const run = R.create(opts),
  log = [],
  segments = new Set();
while (!run.done && run.t < 16000) {
  const g = run;
  segments.add(g.seg);
  let d = Math.sin(g.s / 300 + 3) * 3;
  const near = [...g.rivals, ...g.traffic]
    .filter((a) => a.s > g.s - 1 && a.s - g.s < (g.v - a.v) * 0.8 + 8)
    .sort((a, b) => a.s - b.s)[0];
  if (near && Math.abs(near.d - g.d) < 2.3)
    d = R.clamp(
      near.d + (g.d > near.d ? 2.65 : -2.65),
      -R.width(g.s) + 1,
      R.width(g.s) - 1,
    );
  const bits = 1 + 32 * (8 + Math.round(R.clamp((d - g.d) * 5, -8, 8)));
  R.tick(g, bits);
  log.push(bits);
  const cars = [g, ...g.rivals, ...g.traffic, ...R.parking, R.patrol].sort(
    (a, b) => a.s - b.s,
  );
  for (let i = 0; i < cars.length; i++)
    for (let j = i + 1; j < cars.length && cars[j].s - cars[i].s <= 7; j++)
      assert(!R.contact(g, cars[i], cars[j]), "overlap at tick " + g.t);
  assert(g.rivals.every((a) => a.v <= 65 * 1.05));
}
assert.equal(run.done, "finish");
assert.equal(run.splits.length, 6);
assert.equal(segments.size, 6);
assert(Math.abs(run.t / 60 - 135.7) <= 3);
const replay = R.create(opts);
log.forEach((b) => R.tick(replay, b));
assert.deepEqual(replay, run);
const slow = R.create();
while (!slow.done && slow.t < 4000) R.tick(slow, 256);
assert.equal(slow.done, "timeout");
assert.equal(slow.s, 0);

assert.equal(run.gate, 6);
assert.equal(run.herd.length, 0);
assert(run.warned);
assert(Math.abs(run.time - 4.3) <= 3);
assert.equal(slow.t, 1800);
const types = new Set();
for (let seed = 1; seed < 100000; seed += 619) {
  const g = R.create({ ...opts, seed });
  const { start, end, rain } = g.storm;
  types.add(rain);
  assert(start >= 1390 && start <= 4865 && end <= 5950);
  assert(R.weather({ ...g, s: start - 150 }).warning);
  for (const s of [start - 1, start + 300, end + 1]) {
    const weather = R.weather({ ...g, s });
    assert.equal(weather.intensity, s === start + 300 ? 1 : 0);
    assert.equal(weather.dust || weather.rain, s === start + 300);
  }
}
assert.equal(types.size, 2);
for (let daily = 20261210; daily < 20261216; daily++) {
  const g = R.create({ ...opts, daily });
  assert.equal(g.modifier, daily % 6);
  assert.deepEqual(g.storm, R.create({ ...opts, daily, seed: 41 }).storm);
  assert.equal(!g.storm, g.modifier === 4);
}
console.log(
  "Vegas Run pace, gates, separation, storms and replays passed.",
  run.t / 60,
  run.time,
);

// Test every generated ridge at its widest possible horizontal extent.
for (let s = 385; s < 5550; s += 35) {
  if (s >= 4560 && s < 4830) continue;
  for (const side of [-1, 1]) {
    const { cx, radius, depth, angle } = R.mountain(s, side);
    const reach =
      1.133 * Math.hypot(radius * Math.cos(angle), depth * Math.sin(angle));
    const halfLength =
      1.133 * Math.hypot(radius * Math.sin(angle), depth * Math.cos(angle));
    for (let d = -halfLength; d <= halfLength; d += 0.5) {
      const z = s + 2.5 + d;
      assert(
        side * (cx - R.x(z)) - reach >= R.width(z) + 5,
        "blocked road at " + z,
      );
    }
  }
}
for (const s of [1100, 1480, 3750, 4100]) {
  for (const side of [-1, 1]) {
    const g = R.create(opts);
    Object.assign(g, {
      s,
      d: side * (R.width(s) + 2.32),
      v: 53,
      next: s + 600,
      rivals: [],
    });
    R.tick(g, 257);
    assert.equal(g.hits, 1);
    assert(g.v < 45 && side * g.push < 0 && side * g.d < R.width(g.s) + 2);
    g.d = side * (R.width(g.s) + 2.4);
    R.tick(g, 257);
    assert.equal(g.hits, 1);
    assert(side * g.d <= R.width(g.s) + 2.2 + 1e-6);
  }
}
for (const [a, b, f] of R.cuts)
  for (let s = a; s < b; s++) assert(!R.rockFace(s, f));
console.log(
  "Vegas mountain clearance, rock impacts and shortcut openings passed.",
);

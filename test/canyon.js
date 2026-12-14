const assert = require("node:assert/strict");
const R = require("../sim").canyon;
const opts = { track: "canyon", version: R.version, daily: 0, assist: "light" };
const run = R.create(opts),
  log = [],
  segments = new Set();
while (!run.done && run.t < 16000) {
  const g = run;
  segments.add(g.seg);
  let d = Math.sin(g.s / 300) * 3;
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
  const cars = [g, ...g.rivals, ...g.traffic, R.patrol].sort(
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
assert.equal(run.encounters.length, 9);
assert(run.encounters.every((e) => e.warn));
assert.equal(run.clean + run.encounters.filter((e) => e.hit).length, 9);
assert(Math.abs(run.time - 4.3) < 3);
assert.equal(slow.t, 1800);
assert.equal(R.world(R.bridgeStart)[0], R.world(R.bridgeEnd)[0]);
assert(R.y(R.bridgeStart) - R.y(R.bridgeEnd) > 12);
assert(R.world((R.bridgeStart + R.bridgeEnd) / 2)[0] > 90);
assert.equal(R.tunnelAt(7240), true);
assert.equal(R.tunnelAt(7300), false);
for (let day = 20261210; day <= 20261214; day++) {
  const daily = R.create({ ...opts, daily: day });
  assert.equal(daily.modifier, day % 5);
}
const r = R.create(opts);
Object.assign(r, { s: 5299, v: 46, gate: 3, next: 5400 });
for (let i = 0; i < 100; i++) R.tick(r, 257);
assert(r.herd.length > 0);
assert(R.weather(r).snow);
console.log(
  "Canyon pace, replay, separation, weather, crossings, spiral and gates passed.",
  run.t / 60,
  "seconds, rank",
  run.rank,
);
if (process.env.TEST_RUN)
  require("node:fs").writeFileSync(
    process.env.TEST_RUN,
    JSON.stringify({ opts, log, name: "ACE" }),
  );

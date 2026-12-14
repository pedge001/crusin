const assert = require("node:assert/strict");
const R = require("../sim");
const opts = { daily: 0, assist: "light" };
const run = R.create(opts),
  log = [],
  segments = new Set();
while (!run.done && run.t < 16000) {
  const g = run;
  segments.add(g.seg);
  let d = Math.sin(g.s / 300 + 7) * 3;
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
  assert(g.rivals.every((a) => a.v <= 65 * 1.08));
}
assert.equal(run.done, "finish");
assert.equal(run.splits.length, 6);
assert.equal(segments.size, 9);
assert(Math.abs(run.t / 60 - 212) <= 10);
const replay = R.create(opts);
log.forEach((b) => R.tick(replay, b));
assert.deepEqual(replay, run);
const slow = R.create();
while (!slow.done && slow.t < 4000) R.tick(slow, 256);
assert.equal(slow.done, "timeout");
assert.equal(slow.s, 0);
const jump = R.create();
Object.assign(jump, { s: 7259.9, v: 20, gate: 3 });
R.tick(jump, 257);
assert.equal(jump.effect, "flip");
for (let i = 0; i < 100; i++) R.tick(jump, 257);
assert.equal(jump.spin, 0);
assert(jump.s > 7295);
console.log(
  "Route, pace, replay, rival limits, timeout and jump reset passed.",
  run.t / 60,
  "seconds",
);

const assert = require("node:assert/strict");
const coast = require("../sim");
function empty(R, s, d = 0, v = 55, opts = {}) {
  return Object.assign(R.create(opts), {
    s,
    d,
    v,
    rivals: [],
    next: Infinity,
    gate: R.gates.filter((z) => s > z).length,
  });
}
for (const R of [coast, coast.canyon, coast.vegas]) {
  assert(R.props.length > 80);
  for (const p of R.props) {
    const g = empty(R, p.s - 2.35, p.d);
    R.tick(g, 257);
    assert(g.broken.has(p.id), R.id + " " + p.s + " " + p.type);
    assert(g.fragments.length && g.fragments.length <= 112);
    assert(!R.create().broken.size);
  }
  for (const s of R.jumps) {
    const g = empty(R, s - 0.15);
    let peak = 0;
    do {
      R.tick(g, 257);
      peak = Math.max(peak, g.h);
      assert(g.t < 170);
    } while (g.flight);
    assert(peak > 0.5 && peak < 10 && g.h === 0 && g.compression > 0);
  }
}
// Break a single rail, then move away. The flying piece hits the next one.
const R = coast.canyon;
const fence = R.props[0];
const run = empty(R, fence.s - 2.4, fence.d);
R.tick(run, 257);
assert.equal(run.broken.size, 1);
run.d = 0;
for (let i = 0; i < 20; i++) R.tick(run, 257);
assert(run.broken.size > 1);
for (let i = 0; i < 120; i++) R.tick(run, 257);
assert.equal(run.fragments.length, 0);
function hit(kind, car = 0) {
  const p = coast.props.find((p) => p.type === kind);
  const g = empty(coast, p.s - 2.4, p.d, 52, { car });
  coast.tick(g, 257);
  return g.v;
}
assert(hit("cone") > hit("barrier"));
assert(hit("barrier", 2) > hit("barrier", 1));
function jump(bits, opts = {}) {
  const g = empty(coast, 7259.6, 0, 50, opts);
  do coast.tick(g, bits);
  while (g.flight);
  return g;
}
const good = jump(257),
  bad = jump(513);
assert.equal(good.landings, 1);
assert.equal(bad.landings, 0);
assert(good.boost > bad.boost && good.v > bad.v && bad.slip > 0);
assert(good.s > 7295 && bad.s > 7295);
const reduced = jump(513, { motion: true, flash: true });
assert.deepEqual({ ...reduced, opts: {} }, bad);
const flip = empty(R, 419.8, 6);
R.tick(flip, 257);
assert.equal(flip.effect, "flip");
assert(flip.damage > 0 && flip.fragments.length);
for (let i = 0; i < 115; i++) R.tick(flip, 257);
assert(!flip.spin && flip.v > 0 && flip.h === 0);
flip.d = 0;
for (let i = 0; i < 830; i++) R.tick(flip, 257);
assert.equal(flip.damage, 0);
console.log(
  "Breakables, chain reactions, mass, flight, damage and recovery passed.",
);

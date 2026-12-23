const assert = require("node:assert/strict");
assert.equal(require("../sim").pnwTrack, false);
assert.equal(require("../sim").canyon.pnwTrack, false);
assert.equal(require("../sim").pnw.pnwTrack, true);
const R = require("../sim").pnw;
const opts = {
  track: "pnw",
  seed: 10297,
  version: R.version,
  daily: 0,
  assist: "light",
};
// Measure the actual centreline at the road mesh spacing. Count a bend
// when heading changes at least four degrees before reversing direction.
function bends(start) {
  const turns = [];
  let heading = R.yaw(start),
    previous = heading,
    direction = 0;
  for (let s = start + 5; s <= R.total; s += 5) {
    const current = R.yaw(s);
    const sign = Math.sign(current - previous);
    if (direction && direction !== sign) {
      const degrees = ((previous - heading) * 180) / Math.PI;
      if (Math.abs(degrees) >= 4) turns.push(degrees);
      heading = previous;
    }
    direction = sign;
    previous = current;
  }
  const final = ((previous - heading) * 180) / Math.PI;
  if (Math.abs(final) >= 4) turns.push(final);
  return turns;
}
assert.equal(bends(0).length, 28 * 1.25);
const closing = bends(Math.ceil((R.total * 0.75) / 5) * 5);
assert.equal(closing.length, 10);
assert(
  closing.every(
    (angle, i) => Math.abs(angle) > 10 && (!i || angle * closing[i - 1] < 0),
  ),
);
for (let s = 4730; s <= 5010; s += 5) assert(R.x(s) === 0);
for (let s = 5010; s <= R.total; s += 5)
  assert(Math.abs(R.yaw(s) - R.yaw(s - 5)) < 0.022, "heading spike at " + s);
assert.equal(R.x(R.total - 80), R.x(R.total));

// Compare a quarter-second input on the straight bridge exit with v4.6.
const previousTravel = [1.655, 1.506, 1.44, 2.495, 1.522];
for (const car of R.garage.keys()) {
  for (const sign of [-1, 1]) {
    const g = Object.assign(R.create({ ...opts, car, assist: "off" }), {
      s: 4930,
      gate: 4,
      seg: 4,
      v: 45,
      next: Infinity,
      rivals: [],
    });
    for (let i = 0; i < 15; i++) R.tick(g, 257 + sign * 256);
    const ratio = (g.d * sign) / previousTravel[car];
    assert(ratio > 1.18 && ratio < 1.21);
    assert(!g.hits && !g.off);
  }
}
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
// The final leg now carries the preceding section's pace through Seattle.
// Measure the unboosted test driver independently of the displayed medal par.
assert(Math.abs(run.t / 60 - 130.05) <= 3);
const replay = R.create(opts);
log.forEach((b) => R.tick(replay, b));
assert.deepEqual(replay, run);
const slow = R.create();
while (!slow.done && slow.t < 4000) R.tick(slow, 256);
assert.equal(slow.done, "timeout");
assert.equal(slow.s, 0);
assert.equal(run.gate, 6);
assert.deepEqual(R.gates, [1100, 2300, 3400, 4600, 5900, 6950]);
assert.equal(slow.t, 1800);
assert.equal(R.create().time, 30);
assert.deepEqual(R.bonus, [22, 22, 22, 22, 22, 0]);
assert(run.nw.logs.every((e) => e.start));
assert(run.nw.elk.some((e) => e.start && e.count >= 4));
assert(Math.abs(run.time + run.t / 60 - 140) < 1e-6);

// Cross the checkpoint at cruising speed with no tow, boost or traffic.
// Stay left of the puddle so only the rain and road profile affect the car.
for (const [car, spec] of R.garage.entries()) {
  const cruise = (60 * spec.speed) / 65;
  const g = Object.assign(R.create({ ...opts, car }), {
    s: 5860,
    v: cruise,
    d: -2,
    gate: 4,
    seg: 4,
    next: Infinity,
    rivals: [],
  });
  while (!g.done) {
    const steer = Math.round(R.clamp((-2 - g.d) * 4, -8, 8));
    R.tick(g, 257 + 32 * steer);
    assert(g.v >= cruise * 0.98, spec.name + " slowed at " + g.s);
    assert(!g.nitro && !g.sling && !g.hits);
    if (g.s > 6600) assert(R.weather(g).grip < 1);
  }
  assert.equal(g.done, "finish");
}
assert.deepEqual(run.nw, replay.nw);
for (let daily = 20261210; daily < 20261216; daily++) {
  const a = R.create({ ...opts, daily });
  assert.equal(a.modifier, daily % 6);
  assert.deepEqual(a.nw, R.create({ ...opts, seed: 4, daily }).nw);
}
assert.notDeepEqual(R.create({ seed: 1 }).nw, R.create({ seed: 2 }).nw);
function at(s, d = 0) {
  const g = R.create(opts);
  Object.assign(g, {
    s,
    d,
    v: 55,
    rivals: [],
    next: Infinity,
    gate: R.segment(s),
    seg: R.segment(s),
  });
  return g;
}
const line = R.lift - 3,
  queue = at(line - 0.1);
queue.nw.phase = 1139;
assert(R.bridgeState(queue).warning);
for (let i = 0; i < 300; i++) {
  R.tick(queue, 257);
  assert(queue.wait && queue.v === 0 && queue.s <= line);
}
R.tick(queue, 257);
assert(!queue.wait && queue.v > 0);
const passed = at(line - 0.1);
passed.nw.phase = 1138;
R.tick(passed, 257);
R.tick(passed, 257);
assert(!passed.wait && passed.s > line);
const blocked = at(line - 0.1);
blocked.nw.phase = 1140;
const rival = R.create().rivals[0];
Object.assign(rival, { s: line - 9, d: 0, line: 0, v: 55 });
blocked.rivals = [rival];
for (let i = 0; i < 160; i++) {
  R.tick(blocked, 257);
  assert(blocked.s <= line && rival.s <= line);
  assert(!R.contact(blocked, blocked, rival));
}
for (const z of R.coffee) {
  const g = at(z - 0.12, R.width(z) - 0.75);
  R.tick(g, 257);
  assert.equal(g.boost, 95);
  g.s = z - 0.12;
  R.tick(g, 257);
  assert.equal(g.boost, 95);
}
for (const [a, b, side] of R.cuts) {
  const g = at(a + 1, side * (R.width(a) + 2)),
    main = at(a + 1);
  R.tick(g, 257);
  R.tick(main, 257);
  assert(g.s > main.s && g.nw.route === side);
  assert(b < R.gates[R.segment(a)]);
}
assert.equal(R.weather(at(4200)).grip, 0.86);
assert.equal(R.weather(at(2770, -2)).grip, 0.85);
assert(R.weather(at(6400)).night);
assert(R.tunnelAt(1800) && R.tunnelAt(2400));
const fog = at(0);
fog.s = fog.nw.banks[0][0] + 60;
assert(R.weather(fog).fog > 0.75);
const spill = at(0, -2.4),
  e = spill.nw.logs[0];
spill.s = e.z - 0.25;
e.start = 1;
spill.t = e.delay;
R.tick(spill, 257);
assert(e.hit && spill.v < 35);
console.log(
  "Rainforest Run pace, replay, weather, lift queue, spills, crossings, splits and coffee passed.",
  run.t / 60,
  "seconds",
);

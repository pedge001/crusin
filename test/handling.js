const assert = require("node:assert/strict");
const R = require("../sim");
function drive(v, angle, ticks = 36, flags = 0, car = 0) {
  const g = R.create({ car, assist: "light" });
  Object.assign(g, { s: 800, d: -3, v, rivals: [], next: Infinity });
  for (let i = 0; i < ticks; i++) R.tick(g, 257 + 32 * angle + flags);
  assert.equal(g.hits, 0);
  return g;
}
for (const [i, car] of R.garage.entries()) {
  const v = car.speed;
  const straight = drive(v, 0, 36, 0, i);
  assert.equal(straight.v, v);
  assert.equal(drive(v, 4, 36, 0, i).v, v);
  assert.equal(drive(v, 8, 3, 0, i).scrub, 0);
  const full = drive(v, 8, 36, 0, i);
  assert(full.v < v - 3 && full.v > v - 7);
  assert(drive(v, 6, 36, 0, i).v > full.v);
  assert(drive(v, 8, 36, 4, i).v < v);
  assert(drive(v, 8, 36, 8, i).v < drive(v, 0, 36, 8, i).v);
}
assert(drive(30, 8).v > 30);
const left = drive(60, -8);
assert.equal(left.v, drive(60, 8).v);
const tap = drive(60, 8, 1);
assert(tap.turn > 0.15 && tap.turn < 0.21);
const held = tap.turn;
R.tick(tap, 257);
assert(tap.turn > held * 0.8 && tap.turn < held * 0.9);
const airborne = drive(60, 8, 16);
Object.assign(airborne, { flight: 1, h: 2, vertical: 1 });
R.tick(airborne, 513);
assert.equal(airborne.scrub, 0);

// On the same empty left bend, Lupe cuts in while Drifter sets up wide.
function line(i, blocked = false) {
  const g = R.create();
  const a = g.rivals[i];
  Object.assign(a, { s: 1090, d: 0, line: 0, v: 53 });
  Object.assign(g, { rivals: [a], s: 1050, next: Infinity });
  if (blocked) Object.assign(g, { s: 1090, d: -3.5, v: 53 });
  R.tick(g, 257);
  return a;
}
assert(line(0).line < 0);
assert(line(4).line > 0);
assert.equal(line(0, true).line, 0);

// A contested pass earns one burst, then the driver must wait.
const pack = R.create();
const a = pack.rivals[2];
Object.assign(a, { s: 800, d: 0, line: 0, v: 55 });
Object.assign(pack, { s: 803, d: 3.5, v: 55, rivals: [a], next: Infinity });
R.tick(pack, 257);
const expiry = a.burst;
assert(expiry > pack.t && expiry < a.ready);
for (let i = 0; i < expiry + 2; i++) R.tick(pack, 257);
assert.equal(a.burst, expiry);
console.log("Steering, tire scrub, corner choices and passing bursts passed.");

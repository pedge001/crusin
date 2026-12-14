const assert = require("node:assert/strict");
const R = require("../sim");
const gas = 257;
function scenario(s = 100, v = 60) {
  const g = R.create();
  Object.assign(g, { s, v, rivals: [], next: Infinity });
  return g;
}
function traffic(s, d = 0, v = 24, extra = {}) {
  return { s, d, v, frac: d / R.width(s), i: 1, ...extra };
}
function step(g, frames, bits = gas) {
  for (let i = 0; i < frames; i++) {
    R.tick(g, bits);
    const cars = [g, ...g.traffic, ...g.rivals, R.patrol];
    for (const [j, a] of cars.entries()) {
      assert(Number.isFinite(a.s + a.v + a.d));
      for (const b of cars.slice(j + 1))
        assert(!R.contact(g, a, b), "unresolved contact on tick " + g.t);
    }
  }
}
// Rear-end impacts slow the trailing car and transfer speed to the lead.
for (const type of [{}, { truck: true }, { van: true }]) {
  const g = scenario();
  const lead = traffic(106, 0, 21, type);
  g.traffic = [lead];
  step(g, 5);
  assert.equal(g.hits, 1);
  assert(g.v < 60 && lead.v > 21 && g.s < lead.s);
  step(g, 80);
  assert.equal(g.hits, 1);
}
// An overtaken car stays solid while the player has damage immunity.
{
  const g = scenario(100, 40);
  g.immune = 1;
  g.traffic = [traffic(100, 2.3, 40, { passed: true })];
  step(g, 12, 513);
  assert.equal(g.hits, 0);
  assert(g.traffic[0].d - g.d >= 2.21);
  assert(g.traffic[0].d > 2.3);
}
// Recovery, contraflow and the stationary shoulder vehicle.
{
  const g = scenario(4094, 55);
  g.d = 12;
  step(g, 12);
  assert.equal(g.hits, 1);
  assert.equal(R.patrol.d, 12);
  const h = scenario(5190, 65);
  const oncoming = traffic(5196, -9, -29);
  h.d = -9;
  h.traffic = [oncoming];
  step(h, 130);
  assert(h.hits > 0 && h.s > oncoming.s);
}
// A jump clears a sedan but not the roof of a box truck.
for (const truck of [false, true]) {
  const g = scenario();
  g.flight = 20;
  g.h = 2.45;
  g.vertical = 1;
  g.traffic = [traffic(104, 0, 25, { truck })];
  step(g, 1);
  assert(g.h > 2.45 && g.h < 2.48);
  if (!truck) assert(g.s > 100.9 && g.traffic[0].s < 104.5);
  else assert(g.traffic[0].s - g.s > 5);
  step(g, 90);
}
// Dense queue with rivals squeezing in, on a bend at the tunnel entrance.
{
  const g = R.create();
  g.s = 11572;
  g.v = 54;
  g.next = Infinity;
  g.gate = 5;
  g.rivals = g.rivals.slice(0, 3);
  g.rivals.forEach((a, i) =>
    Object.assign(a, { s: g.s + 7 + i * 5, d: 2.4, v: 48 }),
  );
  g.traffic = Array.from({ length: 5 }, (_, i) =>
    traffic(g.s + 6 + i * 5, 0, 35 - i * 4),
  );
  step(g, 360);
  assert(g.s > 11640);
}
console.log(
  "Rear impacts, sideswipes, recovery, oncoming traffic, parked car, jumps and pileups passed.",
);

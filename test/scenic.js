const assert = require("node:assert/strict");
const coast = require("../sim");
for (const R of [coast, coast.pnw, coast.vegas, coast.canyon]) {
  let steep = 0,
    bank = 0;
  for (let z = 1; z < R.total; z++) {
    steep = Math.max(steep, R.y(z - 1) - R.y(z));
    bank = Math.max(bank, Math.abs(R.camber(z)));
    if (R.forkAt(z)) assert.equal(R.camber(z), 0);
  }
  assert(steep > 0.14 && bank > 0.1, R.id);
}
const R = coast.pnw;
assert(R.width(3050) < R.width(2900) - 2 && R.lanes(3050) === 2);
for (const v of [28, 32, 55]) {
  const g = Object.assign(R.create(), {
    s: 3049.95,
    v,
    d: 0,
    rivals: [],
    next: Infinity,
    gate: R.gates.filter((z) => z < 3050).length,
  });
  do {
    R.tick(g, 257);
    if (R.overWater(g.s)) assert(g.h > 0);
    assert(g.t < 170);
  } while (g.flight);
  assert(g.s >= 3065);
  assert.equal(g.effect === "flip", v < 32);
}
console.log(
  "Banked bends, descents, trestle clearance and water recovery passed.",
);

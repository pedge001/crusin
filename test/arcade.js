const assert = require("node:assert/strict");
const coast = require("../sim");
function car(R, s, v = 56) {
  return Object.assign(R.create(), {
    s,
    d: 0,
    v,
    boost: 0,
    rivals: [],
    next: Infinity,
    gate: R.gates.filter((z) => z < s).length,
  });
}
for (const R of [coast.pnw, coast, coast.canyon, coast.vegas]) {
  for (const s of R.jumps) {
    for (const auto of [false, true]) {
      const g = car(R, s - 9);
      let inverted = false;
      for (let i = 0; i < 180; i++) {
        R.tick(g, i === 3 || i === 0 ? (auto ? 273 : 256) : 257);
        if (g.roll === 0.5) inverted = true;
      }
      assert(
        inverted && !g.flight && g.tricks === 1 && g.boost >= 36,
        R.id + " " + s,
      );
    }
  }
}
const corner = car(coast, 100, 60);
corner.d = -3;
for (let i = 0; i < 23; i++) coast.tick(corner, 517);
assert(corner.balanced && corner.lean > 0.95);
for (let i = 0; i < 30; i++) coast.tick(corner, 257);
assert.equal(corner.tricks, 1);
assert(corner.boost >= 16 && !corner.lean);
const wall = car(coast, 100);
wall.d = coast.width(100) + 2.25;
coast.tick(wall, 257);
assert(wall.rebound && wall.push < 0 && wall.fragments.length);
for (let i = 0; i < 32; i++) coast.tick(wall, 257);
assert(!wall.rebound && !wall.spin && wall.d < coast.width(wall.s));
const ram = car(coast, 100, 60);
const rival = Object.assign(coast.create().rivals[0], { s: 104, d: 0, v: 22 });
ram.rivals = [rival];
let peak = 0;
for (let i = 0; i < 90; i++) {
  coast.tick(ram, 257);
  peak = Math.max(peak, rival.lift || 0);
  assert(!coast.contact(ram, ram, rival));
}
assert(peak > 1 && rival.lift === 0);
console.log(
  "Manual and automatic pedal stunts, corner balance, wall rebound and rival launch passed.",
);

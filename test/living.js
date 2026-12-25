const assert = require("node:assert/strict");
const coast = require("../sim");
let hazards = 0;
for (const R of [coast.pnw, coast, coast.vegas, coast.canyon]) {
  const car = (s, d = 0) =>
    Object.assign(R.create({ seed: 7 }), {
      s,
      d,
      t: 152,
      v: 46,
      rivals: [],
      next: Infinity,
      boost: 0,
      gate: R.gates.filter((z) => z < s).length,
    });
  for (const { type, z, side } of car(0).shows) {
    const start = car(z - 193);
    R.tick(start, 257);
    assert(start.shows.find((e) => e.z === z).start);
    if (type === "fans") {
      const g = car(z - 6);
      for (let i = 0; i < 6; i++) R.tick(g, 517);
      assert(
        g.shows.find((e) => e.z === z).won && g.boost >= 18 && g.boost < 22,
      );
      continue;
    }
    const g = car(z - 1, side * (R.width(z) - 0.1));
    const e = g.shows.find((a) => a.z === z);
    e.start = 1;
    const f = R.live(g).find((a) => a.z === z);
    if (!f || !Number.isFinite(f.edge)) continue;
    assert(f.edge > 2, type + " blocks center");
    hazards++;
    R.tick(g, 257);
    assert(e.hit && g.push * side < 0, type);
    const center = car(z - 1);
    const clean = center.shows.find((a) => a.z === z);
    clean.start = 1;
    R.tick(center, 257);
    assert(!clean.hit);
  }
}
assert.equal(hazards, 7);
console.log("Timed hazards, alternate lanes and crowd drift awards passed.");

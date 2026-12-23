const assert = require("node:assert/strict");
const C = require("../sim");
for (const R of [C, C.canyon]) {
  for (const b of R.rocks)
    for (const immune of [0, 2]) {
      const g = Object.assign(R.create({ assist: "light" }), {
        s: b.s - 8,
        d: b.d,
        v: 59,
        next: Infinity,
        gate: R.gates.findIndex((s) => s > b.s),
        rivals: [],
        immune,
      });
      for (let i = 0; i < 300; i++) {
        const correction = i < 10 ? 0 : Math.round(R.clamp(-g.d * 4, -8, 8));
        R.tick(g, 257 + 32 * correction);
        assert(!R.contact(g, g, b), R.id + " rock " + b.s);
        if (i === 9) assert.equal(g.hits, immune ? 0 : 1, R.id + " at " + b.s);
        if (g.s > b.s + 40 && !g.spin) break;
      }
      assert(g.s > b.s + 40 && !g.spin, "failed recovery at " + b.s);
    }
}
for (const R of [C, C.canyon, C.vegas, C.pnw])
  for (const r of R.routes) {
    let bad = 0;
    const g = R.create({ seed: 10297, assist: "light" });
    Object.assign(g, {
      s: r.start + 235,
      d: R.branch(r, r.start + 235).center,
      gate: r.gate,
      route: r,
      v: 59,
      next: Infinity,
      rivals: g.rivals.slice(0, 3),
    });
    g.rivals.forEach((a, i) =>
      Object.assign(a, {
        s: g.s + (i + 1) * 5.2,
        d: g.d + i * 0.45,
        v: 27 + i * 4,
        route: r,
      }),
    );
    for (let i = 0; i < 750; i++) {
      const aim = g.route ? R.branch(r, g.s).center : 0;
      R.tick(g, 257 + 32 * Math.round(R.clamp((aim - g.d) * 4, -8, 8)));
      const cars = [g, ...g.rivals];
      for (let j = 0; j < cars.length; j++)
        for (let k = j + 1; k < cars.length; k++) {
          if (R.contact(g, cars[j], cars[k])) bad++;
        }
    }
    assert.equal(bad, 0, r.kind);
    assert(g.s > r.end + 30 && !g.route, r.kind);
  }
console.log("Solid rocks, crash recovery and shortcut pileups passed.");

const assert = require("node:assert/strict");
const coast = require("../sim");
for (const R of [coast, coast.canyon]) {
  const g = R.create({ assist: "light" });
  const initial = g.rivals.map((a) => a.d);
  assert(initial.includes(0));
  for (let i = 0; i < 480; i++) {
    R.tick(g, 257);
    if (i < 180) {
      assert(g.rivals.every((a, j) => Math.abs(a.d - initial[j]) < 0.25));
      assert(g.rivals.some((a) => a.s > g.s && Math.abs(a.d) < 1));
      assert.equal(g.hits, 0);
    }
  }
  assert(g.rank >= 7, "Straight gas should not clear the pack");
  console.log(g.track, "position after eight seconds, straight gas:", g.rank);
  // A slower car ahead permits a pass only if the next lane is safe.
  function approach(speed, blocked) {
    const race = R.create();
    const [driver, lead, left, right] = race.rivals;
    Object.assign(driver, { s: 120, d: 0, v: 35 });
    Object.assign(lead, { s: 136, d: 0, v: speed });
    race.rivals = [driver, lead];
    if (blocked) {
      Object.assign(left, { s: 117, v: 42 });
      Object.assign(right, { s: 123, v: 35 });
      race.rivals.push(left, right);
    }
    race.next = Infinity;
    R.tick(race, 256);
    return driver.line;
  }
  assert.equal(approach(37, false), 0);
  assert.equal(approach(22, true), 0);
  assert.notEqual(approach(22, false), 0);
}

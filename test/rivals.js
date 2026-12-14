const assert = require("node:assert/strict");
const coast = require("../sim");

function duel(R, index, gap, speed, offset = 0) {
  const g = R.create({ assist: "light", seed: 10297 });
  const a = g.rivals[index];
  Object.assign(g, {
    s: 800 + gap,
    d: offset,
    v: speed,
    next: Infinity,
    rivals: [a],
  });
  Object.assign(a, { s: 800, line: 0, d: 0, v: 50 });
  return { g, a };
}

for (const R of [coast, coast.canyon, coast.vegas, coast.pnw]) {
  assert.equal(new Set(R.create().rivals.map((a) => a.style)).size, 9);
  // Skipper commits early. Kite waits for a shorter gap.
  const bold = duel(R, 2, 32, 47);
  const patient = duel(R, 5, 32, 47);
  R.tick(bold.g, 257);
  R.tick(patient.g, 257);
  assert.equal(bold.a.move, "pass");
  assert.equal(patient.a.move, "race");
  assert(bold.a.line > 0);

  // A closing car in the preferred lane should force the other opening.
  const { g, a } = duel(R, 2, 26, 36);
  const blocker = (side) => ({
    s: 783,
    v: 67,
    d: 3.3 * side,
    frac: (side * 3.3) / R.width(800),
    i: R.pnwTrack ? 0 : 1,
  });
  g.traffic.push(blocker(1));
  R.tick(g, 256);
  assert(a.line < 0);
  const line = a.line;
  for (let i = 0; i < 120; i++) {
    R.tick(g, 256);
    if (i < 94) assert.equal(a.line, line);
    assert(!R.contact(g, g, a));
  }
  assert(a.s > g.s, "complete the overtake");
  assert.equal(g.hits, 0);

  const blocked = duel(R, 2, 20, 30);
  blocked.g.traffic.push(blocker(1), blocker(-1));
  R.tick(blocked.g, 257);
  assert.equal(blocked.a.line, 0);
  assert(blocked.a.v < 50);

  const defense = duel(R, 1, -23, 56, 1.9);
  R.tick(defense.g, 257);
  assert.equal(defense.a.move, "defend");
  assert(defense.a.line > 0 && defense.a.line < 1.5);
  assert(defense.a.defendAfter > defense.a.hold);

  const nova = duel(R, 3, 2, 52, -3.5);
  for (let i = 0; i < 90; i++) R.tick(nova.g, 257);
  assert(nova.a.counter > nova.g.t);
  assert(nova.a.v > 60);
  const expiry = nova.a.counter;
  for (let i = 0; i < 150; i++) R.tick(nova.g, 257);
  assert.equal(nova.a.counter, expiry);
  assert(nova.g.t > expiry);
}
console.log(
  "Rival styles, passing, blocked lanes, defense and temporary counterattacks passed.",
);

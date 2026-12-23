const assert = require("node:assert/strict");
const Rush = require("../sim");
// Same approach, speed, inputs and weather. Hold the lead driver's line so
// that a defensive move does not mask the difference in acceleration.
function duel(R, car = 0) {
  const g = R.create({ car, seed: 10297, assist: "light" }),
    a = g.rivals[5];
  Object.assign(g, {
    s: R === Rush.pnw ? 3500 : 750,
    d: 0,
    v: 55,
    next: Infinity,
    rivals: [a],
  });
  g.gate = R.gates.findIndex((z) => z > g.s);
  g.seg = R.segment(g.s);
  Object.assign(a, {
    // Give the low-speed hatch a shorter run to pass on the wet climb.
    s: g.s + (car === 3 && R === Rush.pnw ? 16 : 20),
    v: 55,
    d: 0,
    line: 0,
    hold: 500,
    move: "race",
  });
  return g;
}
for (const R of [Rush, Rush.canyon, Rush.vegas, Rush.pnw]) {
  for (const car of R.garage.keys()) {
    const g = duel(R, car),
      solo = duel(R, car),
      replay = duel(R, car);
    solo.rivals = [];
    let pull = false,
      launches = 0,
      passes = 0,
      peak = 0,
      advance = 0;
    for (let i = 0; i < 245; i++) {
      if (g.draft >= R.draftReady && !pull) {
        assert(g.v > solo.v, "wake should improve speed before pullout");
        pull = true;
      }
      const steer = pull ? Math.round(R.clamp((3.6 - g.d) * 6, -8, 8)) : 0;
      const bits = 257 + steer * 32;
      for (const state of [g, solo, replay]) R.tick(state, bits);
      assert(g.v <= (R.garage[car].boostSpeed ?? 81.25));
      if (g.events.some((e) => e[0] === "Slingshot!")) launches++;
      if (g.events.some((e) => e[0] === "Slingshot pass!")) passes++;
      peak = Math.max(peak, g.v - solo.v);
      advance = Math.max(advance, g.s - solo.s);
    }
    console.log(
      R.id,
      R.garage[car].name,
      "peak gain",
      peak.toFixed(1),
      "m/s, best gap",
      advance.toFixed(1),
      "m",
    );
    assert.equal(launches, 1);
    assert.equal(passes, 1);
    assert.equal(g.hits, 0);
    assert(g.boost >= solo.boost + 15);
    assert(!solo.sling && !solo.draft && !g.sling);
    assert(peak > 5 && advance > 10);
    assert.deepEqual(g, replay);
  }
  // Rival-to-rival tow. The rear car must still respect its collision limit.
  const g = duel(R),
    a = g.rivals[0],
    b = R.create().rivals[2];
  Object.assign(b, {
    s: a.s - 18,
    d: 0,
    line: 0,
    v: 55,
    move: "race",
    hold: 500,
  });
  g.rivals.push(b);
  g.d = 5;
  for (let i = 0; i < 34; i++) R.tick(g, 257);
  assert(b.draft > 0 && b.tow === a.i);
  assert(!R.contact(g, a, b));
}
for (const hazard of [
  "brake",
  "coast",
  "contact",
  "oncoming",
  "off",
  "split",
  "far",
  "lateral",
  "stopped",
]) {
  const g = duel(Rush),
    a = g.rivals[0];
  if (hazard === "brake" || hazard === "coast" || hazard === "contact") {
    for (let i = 0; i < 35; i++) Rush.tick(g, 257);
    assert(g.draft >= Rush.draftReady);
  }
  if (hazard === "contact") a.s = g.s + 4;
  if (hazard === "oncoming") a.v = -40;
  if (hazard === "off") g.d = a.d = Rush.width(g.s) + 0.5;
  if (hazard === "split") {
    a.route = Rush.routes[0];
    g.s = a.route.start + 10;
    a.s = g.s + 20;
  }
  if (hazard === "far") a.s = g.s + 65;
  if (hazard === "lateral") a.d = 4;
  if (hazard === "stopped") a.v = 0;
  Rush.tick(g, hazard === "brake" ? 259 : hazard === "coast" ? 256 : 257);
  assert(!g.draft && !g.sling, hazard);
}

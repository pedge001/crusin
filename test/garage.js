const assert = require("node:assert/strict");
const Rush = require("../sim");
const openRoad = (car) => {
  const g = Rush.create({ car });
  g.rivals = [];
  g.next = Infinity;
  return g;
};
for (const [car, spec] of Rush.garage.entries()) {
  const g = openRoad(car);
  Rush.tick(g, 257);
  assert.equal(g.v, (10.8 * spec.accel) / 60);
  g.v = spec.speed;
  Rush.tick(g, 257);
  assert.equal(g.v, spec.speed);
  g.boost = 100;
  Rush.tick(g, 521);
  assert.equal(g.boost, 100 - 27 / 60 / spec.boost);
  assert(g.d > 0);
  for (const r of [Rush, Rush.canyon, Rush.vegas, Rush.pnw]) {
    const opts = { car, seed: 410, assist: "light" };
    const first = r.create(opts),
      replay = r.create(JSON.parse(JSON.stringify(first.opts)));
    assert.equal(first.car, car);
    for (let t = 0; t < 500; t++) {
      const input = t % 100 < 30 ? 257 : 265;
      r.tick(first, input);
      r.tick(replay, input);
    }
    assert.deepEqual(first, replay);
  }
}
assert.equal(Rush.create().car, 0);
console.log("Garage speed, acceleration, boost and replay checks passed.");
assert.equal(Rush.garage.length, 5);
const turns = [],
  tops = [],
  boosted = [];
for (const car of Rush.garage.keys()) {
  const corner = openRoad(car),
    straight = openRoad(car);
  corner.v = 45;
  for (let i = 0; i < 15; i++) Rush.tick(corner, 513);
  turns.push(corner.d);
  for (let i = 0; i < 1200; i++) Rush.tick(straight, 257);
  tops.push(straight.v);
  for (let i = 0; i < 60; i++) Rush.tick(straight, 265);
  boosted.push(straight.v);
}
assert(turns[3] > 1.35 * Math.max(...turns.filter((_, i) => i !== 3)));
assert.equal(tops[4], 76);
for (const speeds of [tops, boosted])
  assert(speeds[4] > Math.max(...speeds.slice(0, 4)));
console.log(
  "Quarter-second turn, top speed and boosted speed",
  turns,
  tops,
  boosted,
);

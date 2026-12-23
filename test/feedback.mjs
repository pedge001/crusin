import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import Rush from "../sim.js";
globalThis.Rush = Rush;
const { controller, powertrain } = await import(
  "data:text/javascript;base64," +
    readFileSync(new URL("../feedback.js", import.meta.url)).toString("base64")
);
const tones = new Set();
for (let car = 0; car < Rush.garage.length; car++) {
  const g = Rush.create({ car });
  let last,
    changes = 0;
  for (let t = 0; t < 720; t++) {
    g.t = t;
    g.v = t / 10;
    const s = powertrain(g, 257, last);
    if (s.shifted) {
      changes++;
      assert(s.rpm < last.rpm);
    }
    assert(s.rpm > 700 && s.rpm <= s.profile.limit);
    last = s;
  }
  assert.equal(changes, 5);
  tones.add(last.profile.pulses);
  g.t += 10;
  assert(powertrain(g, 257, last).load > powertrain(g, 256, last).load);
}
assert.equal(tones.size, Rush.garage.length);
const calls = [];
const pad = {
  vibrationActuator: {
    playEffect(type, opts) {
      assert.equal(type, "dual-rumble");
      calls.push(opts);
      return Promise.resolve();
    },
    reset() {
      calls.push("stop");
    },
  },
};
const g = Rush.create(),
  c = controller();
g.v = 45;
g.off = true;
c.update(pad, g, 0, false, 0);
assert.equal(calls.length, 0);
c.update(pad, g, 50, false, 1);
c.update(pad, g, 50, false, 10);
assert.equal(calls.length, 1);
g.events.push(["Crash", "flip"]);
c.update(pad, g, 50, false, 15);
assert.equal(calls[1].strongMagnitude, 0.5);
g.events = [["Break", "cone"]];
c.update(pad, g, 50, false, 30);
assert.equal(calls.length, 2);
c.stop();
assert.equal(calls[2], "stop");
c.update({}, g, 100, false, 500);
c.update(
  {
    vibrationActuator: {
      playEffect() {
        throw Error();
      },
    },
  },
  g,
  100,
  false,
  501,
);
c.update(
  {
    vibrationActuator: {
      playEffect() {
        return Promise.reject(Error());
      },
    },
  },
  g,
  100,
  false,
  502,
);
let count = 0;
c.update(
  {
    hapticActuators: [
      {
        pulse() {
          count++;
        },
      },
    ],
  },
  g,
  100,
  false,
  503,
);
assert.equal(count, 1);
console.log(
  "Engine shifts, throttle, rumble intensity, priority and fallbacks passed.",
);

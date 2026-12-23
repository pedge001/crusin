// Presentation only. No audio or controller state enters race replays.
const engines = [
  // RPM limits, firing pulses per revolution and exhaust harmonics.
  {
    idle: 850,
    limit: 7100,
    pulses: 3,
    partials: [1, 0.54, 0.21, 0.15, 0.11, 0.08],
  },
  {
    idle: 1050,
    limit: 8650,
    pulses: 4,
    partials: [1, 0.28, 0.42, 0.1, 0.18, 0.07, 0.1],
  },
  {
    idle: 760,
    limit: 6200,
    pulses: 2.5,
    partials: [1, 0.72, 0.32, 0.18, 0.08],
  },
  {
    idle: 970,
    limit: 7850,
    pulses: 2,
    partials: [1, 0.66, 0.48, 0.23, 0.17, 0.14],
  },
  {
    idle: 1100,
    limit: 9200,
    pulses: 6,
    partials: [1, 0.4, 0.19, 0.13, 0.08, 0.045],
  },
];
const shifts = [0.23, 0.39, 0.55, 0.71, 0.87, 1.14];
export function powertrain(g, bits, prior) {
  const profile = engines[g.car];
  const speed = g.v / Rush.garage[g.car].speed;
  const drive = !!(bits & 1) && !(bits & 2) && !g.spin && !g.wait;
  let gear = prior?.gear ?? 0;
  while (gear < 5 && speed > shifts[gear]) gear++;
  while (gear > 0 && speed < shifts[gear - 1] - 0.055) gear--;
  const shifted = !!prior && prior.gear !== gear;
  const cut = shifted ? g.t + 7 : (prior?.cut ?? 0);
  const load = g.t < cut ? 0.12 : g.nitro ? 1 : drive ? 0.86 : 0.14;
  const rpm = Math.max(
    profile.idle + Math.sin(g.t * 0.23) * 28,
    Math.min(
      profile.limit,
      (profile.limit * speed) / shifts[gear] +
        (drive ? (g.h > 0.2 ? 1250 : 360) : 0),
    ),
  );
  return { profile, gear, shifted, cut, load, rpm };
}

export function controller() {
  let motor,
    until = 0,
    priority = 0,
    blocked = false;
  function stop() {
    if (motor && priority) {
      try {
        motor.reset?.()?.catch?.(() => {});
      } catch {}
    }
    until = priority = 0;
  }
  function update(pad, g, amount, shifted, now) {
    try {
      const next = pad?.vibrationActuator ?? pad?.hapticActuators?.[0];
      if (next !== motor) {
        stop();
        motor = next;
        blocked = false;
      }
      if (!motor || blocked) return;
      if (!amount || !g || g.done) {
        stop();
        return;
      }
      let rank = 0,
        ms,
        strong,
        weak;
      function offer(n, d, s, w) {
        if (n > rank) {
          rank = n;
          ms = d;
          strong = s;
          weak = w;
        }
      }
      for (const [name, kind] of g.events) {
        if (name === "Crash") {
          if (kind === "scrape") offer(4, 105, 0.32, 0.7);
          else offer(6, kind === "flip" ? 350 : 225, 1, 0.78);
        }
        if (name === "Draft ready") offer(2, 80, 0.09, 0.32);
        if (name === "Slingshot!") offer(3, 190, 0.38, 0.48);
        if (name === "Break") offer(3, 85, 0.22, 0.5);
        if (name === "Hard landing!") offer(5, 190, 0.85, 0.4);
        if (name === "Clean landing!") offer(4, 95, 0.35, 0.14);
      }
      if (shifted) offer(2, 72, 0.23, 0.1);
      if (g.nitro) offer(1, 115, 0.26, 0.14);
      if (g.h < 0.12 && g.v > 7) {
        if (g.slide || g.scrub > 5) offer(1, 95, 0.1, 0.36);
        if (g.off || g.route?.traction < 0.85)
          offer(1, 100, 0.14, 0.08 + Math.min(g.v / 270, 0.28));
      }
      if (!rank || (now < until && rank <= priority)) return;
      priority = rank;
      until = now + ms;
      const device = motor;
      const gain = amount / 100;
      const result = motor.playEffect
        ? motor.playEffect("dual-rumble", {
            duration: ms,
            startDelay: 0,
            strongMagnitude: strong * gain,
            weakMagnitude: weak * gain,
          })
        : motor.pulse?.(Math.max(strong, weak) * gain, ms);
      result?.catch?.(() => {
        if (device === motor) blocked = true;
      });
    } catch {
      blocked = true;
    }
  }
  return { update, stop };
}

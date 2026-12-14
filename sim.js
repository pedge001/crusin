// Shared 60 Hz simulation. Distances in metres, speed in m/s.
const Rush = (() => {
  const { sin, cos, min, max, abs, floor, round } = Math;
  const clamp = (v, l, h) => min(h, max(l, v));
  const segments = [0, 1000, 2000, 3000, 4800, 6300, 7900, 10100, 11000];
  const names = [
    "Four Level • Los Angeles",
    "Hollywood Freeway",
    "Cahuenga Pass",
    "San Fernando Valley",
    "Conejo Grade",
    "Oxnard Plain",
    "Rincon Coast",
    "Santa Barbara",
    "Gaviota Canyon",
  ];
  const gates = [3000, 4800, 6300, 7900, 10100, 12000],
    bonus = [38, 32, 34, 46, 40, 0];
  const posts = [
    "Hollywood Split",
    "Valley Line",
    "Conejo Descent",
    "Ventura River",
    "Rincon Point",
    "Gaviota Pass",
  ];
  const handles = [
    "Lupe",
    "Gridlock",
    "Skipper",
    "Nova",
    "Drifter",
    "Kite",
    "Coyote",
    "Disco",
    "Flash",
  ];
  function segment(s) {
    for (let i = segments.length - 1; i > 0; i--)
      if (s >= segments[i]) return i;
    return 0;
  }
  const lanes = (s) =>
    [6, 6, 4, 6, 4, 4, 4, 4, 3][segment(s)] - (s > 11540 ? 1 : 0);
  function width(s) {
    let w = lanes(s) * 1.85;
    for (const z of [2000, 3000, 4800, 11000, 11540])
      if (abs(s - z) < 80)
        w =
          1.85 *
          (lanes(z - 1) + ((lanes(z + 1) - lanes(z - 1)) * (s - z + 80)) / 160);
    return w;
  }
  function x(s) {
    return (
      28 * sin(s / 142) +
      12 * sin(s / 85) +
      22 * sin(s / 111) * clamp((s - 7800) / 500, 0, 1) +
      57 * Math.tanh((s - 11425) / 83)
    );
  }
  function hill(s, a, b) {
    return clamp((s - a) / (b - a), 0, 1);
  }
  function y(s) {
    return (
      3 * sin(s / 175) +
      35 * (hill(s, 1920, 2660) - hill(s, 2660, 3050)) +
      68 * (hill(s, 4750, 5620) - hill(s, 5620, 6290)) +
      19 * hill(s, 11000, 11600)
    );
  }
  const yaw = (s) => Math.atan((x(s + 2) - x(s - 2)) / 4);
  const cuts = [
    [2370, 2590, 1],
    [5120, 5530, -1],
    [6550, 6800, 1],
    [8610, 8900, -1],
  ];
  const jumps = [2660, 5620, 7260];
  const obstacles = [
    [3610, 2, "water"],
    [11240, -2, "rock"],
    [11365, 3, "rock"],
    [11505, -1, "rock"],
  ];
  for (let i = 0; i < 12; i++)
    obstacles.push(
      [5050 + i * 33, -5.7 + (i % 3) * 0.4, "cone"],
      [6950 + i * 19, 6 - i * 0.24, "barrel"],
    );
  function create(opts = {}) {
    const seed = opts.daily ? Number(opts.daily) % 997 : 1;
    return {
      s: 0,
      d: 0,
      v: 0,
      h: 0,
      t: 0,
      time: 65 * (opts.easy ? 1.3 : 1),
      gate: 0,
      seg: 0,
      rank: 10,
      boost: 45,
      lock: 0,
      turn: 0,
      slip: 0,
      spin: 0,
      immune: 0,
      events: [],
      splits: [],
      hits: 0,
      miss: 0,
      drift: 0,
      air: 0,
      opts,
      seed,
      prev: 0,
      lastGas: -100,
      mini: 0,
      passed: new Set(),
      rivals: handles.map((name, i) => ({
        name,
        i,
        s: 8 + floor(i / 2) * 9,
        d: (i % 2 ? 1 : -1) * (i === 8 ? 0 : 3.7),
        v: 0,
        ai: true,
      })),
      traffic: [],
      next: 145,
      id: 0,
    };
  }
  // Coordinates are (distance along the course, horizontal lane offset).
  // Project both bodies onto a common road tangent and normal. A simple
  // lane-distance check misses corners on bends and during a drift.
  const patrol = Object.freeze({ s: 4100, d: 12, v: 0, fixed: true });
  function bodyAngle(g, spin = g.spin) {
    return (
      g.turn * (g.slide ? 0.48 : 0.115) -
      (g.effect === "spin" ? spin * 8.73 : 0)
    );
  }
  function contact(g, a, b) {
    const ds = b.s - a.s;
    if (abs(ds) > 7) return;
    const player = a === g || b === g;
    const other = a === g ? b : a;
    if (player && g.h > (other.truck ? 3.1 : other.van ? 2.22 : 1.7)) return;
    const heading = yaw((a.s + b.s) * 0.5);
    const c = cos(heading),
      sn = sin(heading);
    const dx = x(b.s) + b.d - x(a.s) - a.d;
    const across = dx * c - ds * sn,
      along = ds * c + dx * sn;
    let lateral = 0,
      forward = 0;
    for (const car of [a, b]) {
      const angle = yaw(car.s) - heading + (car === g ? bodyAngle(g) : 0);
      const u = abs(cos(angle)),
        v = abs(sin(angle));
      const halfWidth =
        car === g && g.effect === "flip" && g.spin ? 1.91 : 1.11;
      const halfLength = car.truck ? 3 : car.van ? 2.66 : 2.41;
      let w = halfWidth * u + halfLength * v,
        l = halfLength * u + halfWidth * v;
      // Reduced motion draws the unspun pose. Cover both poses without
      // changing the simulation or replay depending on graphics settings.
      if (car === g && g.spin && g.effect === "spin") {
        const base = yaw(g.s) - heading + bodyAngle(g, 0);
        w = max(w, halfWidth * abs(cos(base)) + halfLength * abs(sin(base)));
        l = max(l, halfLength * abs(cos(base)) + halfWidth * abs(sin(base)));
      }
      lateral += w;
      forward += l;
    }
    const side = (lateral - abs(across)) / c;
    const end = (forward - abs(along)) * c;
    if (side <= 0 || end <= 0) return;
    return { side, end, across, along };
  }
  function separate(g, crash) {
    const cars = [g, ...g.traffic, ...g.rivals];
    for (const a of cars) {
      const limit = width(a.s) + (a === g ? 2.4 : a.v < 0 ? 2.2 : 1.35);
      a.d = clamp(a.d, -limit, limit);
    }
    if (cars.some((a) => abs(a.s - patrol.s) < 8)) cars.push(patrol);
    cars.sort((a, b) => a.s - b.s);
    // Iterative position constraints let a car transmit a push through
    // a whole queue. Damage immunity never disables these constraints.
    for (let pass = 0; pass < 16; pass++) {
      let moved = false;
      for (let i = 0; i < cars.length; i++) {
        const a = cars[i];
        for (let j = i + 1; j < cars.length; j++) {
          const b = cars[j];
          if (b.s - a.s > 7) break;
          const hit = contact(g, a, b);
          if (!hit) continue;
          moved = true;
          const { side, end, across, along } = hit;
          const front = along >= 0 ? b : a,
            rear = front === b ? a : b;
          const headOn = front.v < 0 || rear.v < 0;
          const lateral =
            headOn || a.fixed || b.fixed || side < end || side < 0.95;
          const other = a === g ? b : b === g ? a : null;
          const closing = rear.v - front.v;
          if (!lateral && closing > 0) {
            const impulse = closing * (front.truck ? 0.61 : 0.78);
            front.v = min(
              front.ai ? 65 * 1.08 : front === g ? 81.25 : 69,
              front.v + impulse,
            );
            rear.v = max(0, front.v - min(2, closing * 0.09));
          }
          if (other) {
            const hard = !lateral && rear === g && closing > 12;
            if (
              !other.touching &&
              (headOn || hard || closing > 5 || abs(g.turn) > 0.35)
            ) {
              crash(
                headOn || other.fixed || (hard && other.truck && closing > 33)
                  ? "flip"
                  : hard && !other.ai
                    ? "spin"
                    : "scrape",
                0,
                true,
              );
            }
            if (!other.fixed) {
              other.touching = true;
              other.passed = true;
            }
          }
          if (lateral) {
            const sign = across < 0 ? -1 : 1;
            const distance = (side + 0.016) * sign;
            const roomA = width(a.s) + 1.35 + sign * a.d;
            const roomB = width(b.s) + 1.35 - sign * b.d;
            const share = a.fixed
              ? 0
              : b.fixed
                ? 1
                : clamp(
                    a.truck ? 0.26 : b.truck ? 0.74 : 0.5,
                    clamp(1 - roomB / abs(distance), 0, 1),
                    clamp(roomA / abs(distance), 0, 1),
                  );
            if (!a.fixed) a.d -= distance * share;
            if (!b.fixed) b.d += distance * (1 - share);
            // A short outward impulse keeps lane following from immediately
            // pulling both vehicles back into the same contact.
            if (pass === 0) {
              if (!a.fixed) a.push = -sign * share * 3;
              if (!b.fixed) b.push = sign * (1 - share) * 3;
            }
          } else {
            const gap = end + 0.012;
            rear.s -= gap * 0.72;
            front.s += gap * 0.28;
            // Deflect traffic toward the open side after a hard rear hit.
            if (pass === 0 && closing > 6 && !front.ai && front !== g) {
              front.push = (front.d >= rear.d ? 1 : -1) * 10;
              rear.push = -front.push * 0.8;
            }
          }
        }
      }
      if (!moved) return;
      cars.sort((a, b) => a.s - b.s);
    }
    // For a completely boxed-in pileup, place each remaining body in
    // the nearest free gap behind it, keeping already placed cars fixed.
    const placed = [patrol];
    for (let i = cars.length - 1; i >= 0; i--) {
      const car = cars[i];
      if (car.fixed) continue;
      for (let attempts = 0; attempts < placed.length; attempts++) {
        const blocker = placed.find((b) => contact(g, car, b));
        if (!blocker) break;
        car.s = min(car.s - 0.1, blocker.s - 7.01);
      }
      placed.push(car);
    }
  }
  function tick(g, bits) {
    if (g.done) return;
    const { opts } = g,
      dt = 1 / 60,
      old = g.s;
    const emit = (...a) => g.events.push(a);
    g.events.length = 0;
    for (const car of [g, ...g.rivals, ...g.traffic]) {
      if (car.push) {
        car.d += car.push * dt;
        car.push *= 0.9;
      }
    }
    g.t++;
    g.time -= dt;
    for (const k of ["immune", "spin", "lock", "slip", "mini"])
      g[k] = max(0, g[k] - dt);
    const steer = ((bits >> 5) - 8) / 8,
      gas = bits & 1,
      brake = bits & 2;
    if (gas && !(g.prev & 1)) {
      if (g.t - g.lastGas < 17 && !g.lock) {
        g.mini = 0.55;
        g.lock = 2;
        emit("Wheelie!");
      }
      g.lastGas = g.t;
    }
    g.prev = bits;
    const w = width(g.s),
      edge = abs(g.d) - w;
    const cut = cuts.find(
      ([a, b, f]) => g.s > a && g.s < b && g.d * f > w - 0.6,
    );
    g.off = edge > 0 && !cut;
    g.slide = !!(
      (bits & 4 || brake) &&
      abs(steer) > 0.2 &&
      g.v > 23 &&
      !g.spin
    );
    if (g.slide) {
      g.boost += dt * 14;
      g.drift += dt * g.v;
    }
    g.nitro = !!(bits & 8 && g.boost > 0 && !g.lock && !g.spin);
    if (g.nitro) {
      g.boost -= dt * 27;
      if (g.boost <= 0) g.lock = 1.5;
    }
    const curve = (yaw(g.s + 12) - yaw(g.s)) / 12;
    const assist =
      opts.assist === "strong" ? 0.4 : opts.assist === "off" ? 1 : 0.77;
    g.turn += (steer - g.turn) * (g.slip ? 0.045 : 0.21);
    if (!g.spin) {
      let acc =
        brake && !g.slide
          ? -28
          : gas || g.nitro || g.mini
            ? 10.8 - g.v * 0.119
            : -6;
      if (g.nitro || g.mini) acc += 16;
      if (g.slide) acc -= 3;
      if (g.off) acc -= g.v * 0.16 + 1;
      if (opts.brake && g.s > 11285 && g.s < 11480 && g.v > 42) acc = -20;
      g.v = clamp(
        g.v + acc * dt,
        0,
        g.nitro || g.mini ? 81.25 : max(65, g.v - 14 * dt),
      );
      const pull =
        steer || opts.assist === "off"
          ? 0
          : (round(g.d / 3.7) * 3.7 - g.d) *
            (opts.assist === "strong" ? 2 : 0.55);
      g.d +=
        dt *
        min(1, g.v / 10) *
        (g.turn * (g.slide ? 12 : 9.3) * (g.off ? 0.7 : 1) +
          pull -
          curve * g.v * g.v * 0.32 * assist * (g.slide ? 0.36 : 1));
    }
    g.s += dt * g.v * (cut ? 1.29 : 1);
    function crash(type, f, vehicle = false) {
      if (g.immune || g.h > 1) return;
      g.hits++;
      g.effect = type;
      g.immune = type === "flip" ? 3 : 2.2;
      g.spin = type === "flip" ? 1.5 : type === "spin" ? 0.72 : 0.22;
      g.v = vehicle
        ? g.v * (type === "scrape" ? 0.965 : type === "flip" ? 0.62 : 0.92)
        : type === "flip"
          ? 29
          : type === "spin"
            ? max(29, g.v * 0.64)
            : g.v * 0.85;
      g.d += f * 0.72;
      emit("Crash", type);
    }
    if (g.spin && g.spin <= dt && g.effect === "flip") g.d = 0;
    if (abs(g.d) - w > 2.2 && !cut) {
      crash(g.v > 45 && abs(g.turn) > 0.6 ? "flip" : "scrape", -Math.sign(g.d));
      g.d = Math.sign(g.d) * (w + 0.55);
    }
    for (const z of jumps)
      if (old < z && g.s >= z) {
        if (z === 7260 && g.v < 40) {
          crash("flip", 0);
          g.s = 7297;
          emit("Splash!");
        } else if (g.v > 31) {
          g.flight = 1.12;
          g.boost += 12;
          emit("Air time!");
        }
      }
    if (g.flight > 0) {
      g.flight = max(0, g.flight - dt);
      g.air += dt;
      g.h = 10 * g.flight * (1.12 - g.flight);
      if (!g.flight && abs(g.d) > w) crash("flip", 0);
    }
    for (const [z, d, k] of obstacles)
      if (old < z && g.s >= z && abs(g.d - d) < 1.6) {
        if (k === "water") {
          g.slip = 1;
          emit("Wet road");
        } else if (k === "rock") crash("flip", 0);
        else {
          g.v *= 0.92;
          g.passed.add(z);
          emit("Clipped " + k);
        }
      }
    if (old < 4100 && g.s >= 4100 && g.v > 53)
      emit("Speed camera • Nice photo!");
    const seg = segment(g.s);
    if (seg !== g.seg) {
      g.seg = seg;
      emit(names[seg]);
    }
    while (g.next < g.s + 500) {
      const i = g.id++,
        z = g.next,
        j = segment(z),
        n = lanes(z),
        lane = (i * 7 + g.seed + floor(i / 4)) % n;
      const truck = i % 5 === 1 || (j === 4 && i % 3 === 0);
      if (abs(z - 7270) > 85 && z < 11970)
        g.traffic.push({
          s: z,
          d: (((lane + 0.5) / n) * 2 - 1) * width(z),
          i,
          frac: ((lane + 0.5) / n) * 2 - 1,
          v: truck ? 21 : 26 + ((i * 17) % 11),
          truck,
          van: !truck && i % 4 === 0,
        });
      g.next +=
        [45, 32, 38, 31, 44, 67, 68, 51, 96][j] * (opts.daily ? 0.83 : 1);
    }
    if (old < 4920 && g.s >= 4920)
      g.traffic.push({ s: 5550, d: -9, i: 900, v: -29, frac: -1.25 });
    g.traffic = g.traffic.filter((a) => a.s > g.s - 115 && a.s < 12100);
    for (const a of g.traffic) {
      a.cruise ??= a.v;
      a.v += clamp(a.cruise - a.v, -3 * dt, 4 * dt);
      a.s += a.v * dt;
      const target =
        a.frac * width(a.s) + (a.i % 7 === 2 ? 1.7 * sin(a.s / 70) : 0);
      a.d += clamp(target - a.d, -1.55 * dt, 1.55 * dt);
      if (a.truck && abs(a.d - g.d) < 1.6 && a.s - g.s > 6 && a.s - g.s < 27)
        g.boost += dt * 9;
    }
    for (const a of g.rivals) {
      const gap = g.s - a.s;
      const factor =
        g.s > 11400 || g.spin ? 1 : 1 + clamp(gap / 150, -1, 1) * 0.06;
      const top = (57 - a.i * 1.04 + 2 * sin(a.s / 160 + a.i)) * factor;

      a.v = clamp(
        a.v + clamp(top - a.v, -15 * dt, (8 + a.i * 0.25) * dt),
        0,
        65 * 1.08,
      );
      let target = (width(a.s) - 1.5) * sin(a.s / (87 + a.i * 7) + a.i * 4);
      for (const b of [...g.traffic, ...g.rivals]) {
        if (b === a || b.s < a.s || b.s - a.s > 32 || abs(b.d - a.d) > 2)
          continue;
        target = a.d + (a.d > b.d ? 3 : -3);
      }
      a.d += clamp(
        clamp(target, 1 - width(a.s), width(a.s) - 1) - a.d,
        -0.073,
        0.073,
      );
      a.s += a.v * dt;
    }
    separate(g, crash);
    for (const a of g.rivals) if (a.s >= 12000 && !a.finish) a.finish = g.t;
    for (const a of [...g.traffic, ...g.rivals]) {
      const delta = a.s - g.s,
        dx = g.d - a.d,
        r = 2.22;
      if (abs(delta) > 7 || abs(dx) > 3.3) a.touching = false;
      if (delta < 0 && !a.passed) {
        a.passed = true;
        if (abs(dx) < r + 0.85 && abs(dx) >= r) {
          g.miss++;
          g.boost += 10;
          emit("Near miss!");
        }
      }
      if (delta > 8) a.passed = false;
    }
    g.rank = 1 + g.rivals.filter((a) => a.s > g.s).length;
    if (g.s >= gates[g.gate]) {
      g.splits.push(g.t - g.splits.reduce((a, b) => a + b, 0));
      let add = bonus[g.gate] * (opts.easy ? 1.3 : 1);
      g.time += add;
      g.boost += 20;
      emit(posts[g.gate], add);
      g.gate++;
      if (g.gate === 6) g.done = "finish";
    }
    g.boost = clamp(g.boost, 0, 100);
    if (g.time <= 0 && !g.done) g.done = "timeout";
  }
  return {
    create,
    contact,
    bodyAngle,
    patrol,
    tick,
    segment,
    names,
    gates,
    bonus,
    posts,
    x,
    y,
    yaw,
    width,
    lanes,
    cuts,
    jumps,
    obstacles,
    clamp,
  };
})();
if (typeof module !== "undefined") module.exports = Rush;

// Shared 60 Hz simulation. Distances in metres, speed in m/s.
// Multipliers are relative to the original sedan. Speed is in m/s.
const garage = [
  {
    name: "Rosso GT",
    mass: 1550,
    body: "Sport sedan",
    color: "#f41e2d",
    speed: 65,
    accel: 1,
    handling: 1,
    boost: 1,
  },
  {
    name: "Apex RS",
    mass: 1370,
    body: "Track coupe",
    color: "#ffab09",
    speed: 69,
    accel: 0.89,
    handling: 0.91,
    boost: 0.84,
  },
  {
    name: "Tempest X",
    mass: 1820,
    body: "Sport wagon",
    color: "#00bedf",
    speed: 62,
    accel: 1.18,
    handling: 0.87,
    boost: 1.22,
  },
];
function makeTrack(id) {
  const canyon = id === "canyon",
    vegas = id === "vegas",
    hard = canyon || vegas;
  const { sin, cos, min, max, abs, floor, round } = Math;
  const clamp = (v, l, h) => min(h, max(l, v));
  const segments = vegas
    ? [0, 1000, 2200, 3500, 4750, 5950]
    : canyon
      ? [0, 1400, 2700, 3900, 5300, 6300]
      : [0, 1000, 2000, 3000, 4800, 6300, 7900, 10100, 11000];
  const names = vegas
    ? [
        "Redlands • State Street",
        "Cajon Pass",
        "Mojave • Baker",
        "Mountain Pass",
        "Las Vegas Valley",
        "The Strip",
      ]
    : canyon
      ? [
          "Arizona • Canyon Rim",
          "New Mexico • Shiprock",
          "Colorado • Wolf Creek",
          "High Plains",
          "Wyoming • Bighorns",
          "South Dakota • Black Hills",
        ]
      : [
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
  const gates = vegas
      ? [1000, 2200, 3500, 4750, 5950, 6950]
      : canyon
        ? [1400, 2700, 3900, 5300, 6300, 7300]
        : [3000, 4800, 6300, 7900, 10100, 12000],
    bonus = hard ? [22, 22, 22, 22, 22, 0] : [38, 32, 34, 46, 40, 0];
  const posts = vegas
    ? [
        "Devore",
        "Barstow",
        "Baker",
        "Primm",
        "South Strip",
        "Downtown Las Vegas",
      ]
    : canyon
      ? [
          "Monument Valley",
          "High Desert",
          "Wolf Creek Pass",
          "High Plains",
          "Bighorn Crossing",
          "Mount Rushmore",
        ]
      : [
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
    vegas
      ? s < 390
        ? 2
        : s < 1050
          ? 4
          : s < 1480
            ? 3
            : s < 5830
              ? 4
              : s < 6590
                ? 3
                : 2
      : canyon
        ? [4, 4, 3, 4, 2, 2][segment(s)]
        : [6, 6, 4, 6, 4, 4, 4, 4, 3][segment(s)] - (s > 11540 ? 1 : 0);
  function width(s) {
    let w = lanes(s) * 1.85;
    for (const z of vegas
      ? [390, 1050, 1480, 5830, 6590]
      : canyon
        ? [2700, 3900, 5300]
        : [2000, 3000, 4800, 11000, 11540])
      if (abs(s - z) < 80)
        w =
          1.85 *
          (lanes(z - 1) + ((lanes(z + 1) - lanes(z - 1)) * (s - z + 80)) / 160);
    if (canyon)
      for (const [start, end] of tunnels)
        w -= 0.47 * hill(s, start - 45, start) * (1 - hill(s, end, end + 45));
    return w;
  }
  function x(s) {
    if (vegas) {
      const bend = (a, b) => hill(s, a - 160, a) * (1 - hill(s, b, b + 160));
      return (
        13 * sin(s / 152) +
        bend(395, 700) * 22 * sin(s / 85) +
        bend(885, 1710) * 18 * sin(s / 74) +
        bend(3500, 4370) * 18 * sin(s / 82) +
        bend(5740, 6530) * 14 * sin(s / 67)
      );
    }
    if (canyon) {
      const bell = (a, b) => hill(s, a - 140, a) * (1 - hill(s, b, b + 140));
      const u = Math.min(s, 7140);
      const fade = 1 - hill(s, 6370, 6590);
      return (
        fade *
        (16 * sin(u / 170) +
          bell(0, 720) * 15 * sin(u / 93) +
          bell(2700, 3890) * 20 * sin(u / 79) +
          bell(5290, 7050) * (19 * sin(u / 68) + 6 * sin(u / 44)))
      );
    }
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
    if (vegas)
      return (
        1.4 * sin(s / 162) +
        41 * hill(s, 810, 1430) -
        33 * hill(s, 1430, 1900) +
        24 * hill(s, 3460, 3850) -
        19 * hill(s, 3850, 4120) +
        15 * hill(s, 4120, 4340) -
        25 * hill(s, 4340, 4720)
      );
    if (canyon)
      return (
        2 * sin(s / 210) -
        25 * hill(s, 330, 1040) +
        45 * hill(s, 2690, 3350) -
        38 * hill(s, 3350, 3900) +
        26 * hill(s, 5250, 5670) -
        28 * hill(s, 5670, 6190) +
        22 * hill(s, 6310, 6630) -
        19 * hill(s, 6640, 6940)
      );

    return (
      3 * sin(s / 175) +
      35 * (hill(s, 1920, 2660) - hill(s, 2660, 3050)) +
      68 * (hill(s, 4750, 5620) - hill(s, 5620, 6290)) +
      19 * hill(s, 11000, 11600) +
      1.4 * (hill(s, 7245, 7260) - hill(s, 7260, 7295))
    );
  }
  const yaw = (s) => Math.atan((x(s + 2) - x(s - 2)) / 4);
  // The simulation uses distance and lateral offset. Wrap the bridge deck
  // around one turn, joining the approach and exit on a shared tangent.
  const bridgeStart = 6640,
    bridgeEnd = 6940,
    bridgeRadius = (bridgeEnd - bridgeStart) / (2 * Math.PI);
  function bridgeAngle(s) {
    return canyon ? clamp((s - bridgeStart) / bridgeRadius, 0, 2 * Math.PI) : 0;
  }
  function world(s, d = 0) {
    const u = x(s) + d;
    if (!canyon || s <= bridgeStart) return [u, -s];
    if (s >= bridgeEnd) return [u, -s + bridgeEnd - bridgeStart];
    const a = bridgeAngle(s);
    return [
      bridgeRadius + (u - bridgeRadius) * cos(a),
      -bridgeStart + (u - bridgeRadius) * sin(a),
    ];
  }
  const cuts = vegas
    ? [
        [638, 772, 1],
        [2460, 2670, -1],
        [4290, 4490, 1],
      ]
    : canyon
      ? [
          [3290, 3360, 1],
          [1440, 1590, 1],
          [2360, 2560, -1],
          [5650, 5770, 1],
        ]
      : [
          [2370, 2590, 1],
          [5120, 5530, -1],
          [6550, 6800, 1],
          [8610, 8900, -1],
        ];
  const jumps = vegas
    ? [1430, 3850, 4340]
    : canyon
      ? [335, 3350, 3640]
      : [2660, 5620, 7260];
  const obstacles = vegas
    ? []
    : canyon
      ? [
          [420, 6, "rock"],
          [815, -6, "rock"],
          [2880, 4, "rock"],
          [3520, -4, "rock"],
          [5915, 3, "rock"],
          [6810, -3, "rock"],
        ]
      : [
          [3610, 2, "water"],
          [11240, -2, "rock"],
          [11365, 3, "rock"],
          [11505, -1, "rock"],
        ];
  if (vegas)
    for (const [z, d] of [
      [5250, 5.8],
      [6210, -4.35],
    ])
      for (let i = 0; i < 7; i++)
        obstacles.push([z + i * 9, d, i === 4 ? "barrier" : "cone"]);
  if (!hard)
    for (let i = 0; i < 12; i++)
      obstacles.push(
        [5050 + i * 33, -5.7 + (i % 3) * 0.4, "cone"],
        [6950 + i * 19, 6 - i * 0.24, "barrel"],
      );
  const total = gates[5];
  const tunnels = vegas
    ? []
    : canyon
      ? [
          [3070, 3270],
          [6450, 6530],
          [7150, 7300],
        ]
      : [[11700, 11830]];
  const tunnelAt = (s) => tunnels.some(([a, b]) => s >= a && s < b);
  // Breakables use road coordinates. Only their IDs and transient fragments
  // are stored in a race, never in the shared course or another player's ghost.
  const materials = {
    cone: [0.36, 0.92, 0.009, 0xff621e],
    barrel: [0.46, 1.02, 0.042, 0xe56219],
    barrier: [1.1, 1.05, 0.088, 0xff8132],
    mailbox: [0.35, 1.38, 0.026, 0x4583ac],
    fence: [0.24, 1.2, 0.049, 0xba8458],
    sign: [0.62, 1.95, 0.041, 0xffcf43],
    crate: [0.52, 1.02, 0.068, 0xc88c47],
    arrow: [0.87, 1.6, 0.081, 0xffb600],
    neon: [0.72, 1.92, 0.046, 0xff1899],
    drum: [0.43, 1.06, 0.052, 0x2580a0],
  };
  const props = [];
  function prop(s, d, type) {
    const [radius, height, loss, color] = materials[type];
    props.push({ s, d, type, radius, height, loss, color });
  }
  for (const [s, d, k] of obstacles) if (materials[k]) prop(s, d, k);
  const roadside = vegas
    ? ["mailbox", "crate", "arrow", "barrel", "sign", "fence"]
    : canyon
      ? ["fence", "sign", "crate", "barrel", "mailbox", "arrow", "fence"]
      : ["mailbox", "drum", "sign", "barrier", "crate", "fence", "arrow"];
  for (
    let i = 0, s = 105;
    s < total - 85;
    i++, s += vegas ? 132 : canyon ? 147 : 169
  ) {
    const side = i % 2 ? 1 : -1;
    if (
      tunnelAt(s) ||
      cuts.some(([a, b]) => s >= a - 16 && s <= b + 10) ||
      abs(s - 4100) < 18 ||
      abs(s - 4610) < 18 ||
      abs(s - 5770) < 18 ||
      abs(s - 7270) < 65 ||
      (vegas && s < 365 && side < 0)
    )
      continue;
    const kind = vegas && s > 5500 ? "neon" : roadside[i % roadside.length];
    const count =
      kind === "fence" ? 5 : kind === "mailbox" || kind === "sign" ? 1 : 3;
    for (let j = 0; j < count; j++) {
      const z = s + j * (kind === "fence" ? 2.5 : 3);
      prop(
        z,
        side * (width(z) + (kind === "fence" ? 1.25 : 1.04)),
        j && kind !== "fence" && kind !== "crate" ? "cone" : kind,
      );
    }
  }
  props.sort((a, b) => a.s - b.s);
  props.forEach((p, i) => (p.id = i));
  function burst(g, s, d, v, side, color, energy, source = -1) {
    const n = 6 + floor(energy * 10);
    for (let i = 0; i < n; i++) {
      const angle = i * 2.4 + g.t * 0.27;
      const spark = source < 0 ? i % 4 !== 2 : i % 4 === 3;
      const p = {
        s,
        d,
        h: 0.38 + (i % 3) * 0.24,
        vs: max(2, v * (0.49 + 0.29 * cos(angle))),
        vd: side * (1 + energy * 4) + sin(angle) * 6,
        up: 1.6 + (i % 6) * (0.65 + energy * 0.72),
        life: 0.72 + (i % 7) * 0.13,
        color: i % 3 ? color : 0xece3bf,
        spark,
        angle,
        chain: false,
      };
      if (!i && source >= 0) {
        p.vs = v * 0.67;
        p.vd = side * 0.34;
        p.up = 1.5;
        p.h = 0.45;
        p.chain = true;
      }
      if (g.fragments.length < 112) g.fragments.push(p);
    }
  }
  function shatter(g, p, v, side, chain, emit) {
    g.broken.add(p.id);
    burst(g, p.s, p.d, v, side, p.color, min(1, v / 60), p.id);
    if (!chain) {
      g.v *= 1 - (p.loss * min(1, v / 28) * 1550) / garage[g.car].mass;
      g.push = -side * p.loss * min(v, 55) * 0.61;
    }
    emit("Break", p.type);
  }
  function scenery(g, old, emit) {
    let furthest = g.s + 2.3;
    const dt = 1 / 60,
      chain = [];
    let keep = 0;
    for (const p of g.fragments) {
      p.life -= dt;
      if (p.life <= 0 || abs(p.d) > width(p.s) + 3.5) continue;
      const last = p.s;
      p.s += p.vs * dt;
      p.d += p.vd * dt;
      p.up -= 15 * dt;
      p.h += p.up * dt + y(last) - y(p.s);
      if (p.h < 0) {
        p.h = 0;
        p.up *= -0.38;
        p.vs *= 0.67;
        p.vd *= 0.65;
      }
      p.angle += dt * (p.vd + 8);
      if (p.chain && p.vs > 6) {
        chain.push(p);
        furthest = max(furthest, p.s + 0.65);
      }
      g.fragments[keep++] = p;
    }
    g.fragments.length = keep;
    for (const p of props) {
      if (p.s > furthest) break;
      if ((p.s < old - 2 && !chain.length) || g.broken.has(p.id)) continue;
      if (
        p.s >= old - 1.9 &&
        p.s <= g.s + 2.3 &&
        g.h < p.height &&
        abs(g.d - p.d) < 1.02 + p.radius &&
        g.v > 1
      ) {
        shatter(
          g,
          p,
          g.v,
          Math.sign(p.d - g.d) || Math.sign(g.turn) || 1,
          false,
          emit,
        );
      } else
        for (const part of chain) {
          if (
            part.chain &&
            abs(part.s - p.s) < 0.65 &&
            part.h < p.height &&
            abs(part.d - p.d) < p.radius + 0.22
          ) {
            part.chain = false;
            shatter(g, p, part.vs, Math.sign(part.vd), true, emit);
            break;
          }
        }
    }
  }
  const crossings = canyon
    ? [5410, 5600, 5800, 5990, 6190, 6370, 6620, 6850, 7060]
    : [];
  const challenges = vegas
    ? [
        "Dust storm alley",
        "Monsoon downpour",
        "Double trouble",
        "Neon night only",
        "Clear skies",
        "Strip rush hour",
      ]
    : ["Dust front", "Midnight", "Snow grip", "Wildlife rush", "Plains sprint"];
  // Seeded by the server (or locally when offline). The storm is a spatial
  // interval, so a replay encounters exactly the same front and gusts.
  function stormFor(seed, modifier) {
    if (modifier === 4) return null;
    let state = seed >>> 0;
    const random = () =>
      ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    const length = modifier === 0 ? 1600 : 1200;
    const start =
      1390 + floor(random() * (min(4865, 5950 - length) - 1390 + 1));
    const rain = modifier === 1 || (modifier !== 0 && random() < 0.3);
    return { start, end: start + length, rain, phase: random() * Math.PI * 2 };
  }
  function weather(g) {
    const s = g.s,
      mode = g.modifier;
    if (vegas) {
      const f = g.storm;
      const intensity = f
        ? hill(s, f.start, f.start + 105) * (1 - hill(s, f.end - 105, f.end))
        : 0;
      const warning =
        f && s >= f.start - (g.opts.early ? 240 : 155) && s < f.start;
      const rain = intensity > 0 && f.rain,
        dust = intensity > 0 && !rain;
      return {
        night: s >= 5580 || mode === 3,
        intensity,
        warning,
        rain,
        dust,
        gust: dust ? 0.86 * intensity * sin(f.phase + s / 55) : 0,
        grip: 1 - intensity * (rain ? 0.12 : 0.1),
      };
    }
    const dust = (s > 1765 && s < 2430) || mode === 0;
    const snow = (s >= 5300 && s < 7150) || mode === 2;
    const night = s >= 5300 || mode === 1;
    return { dust, snow, night, wind: s > 4150 && s < 5050 };
  }
  const hazards = [
    [1910, 1, "brush"],
    [2240, -1, "brush"],
    [2830, 1, "rock"],
    [3710, -1, "rock"],
    [4515, -1, "brush"],
    [4855, -1, "brush"],
    [5505, 1, "rock"],
    [6110, -1, "rock"],
  ];
  function canyonStep(g, old, emit) {
    const s = g.s;
    for (const [z, msg] of [
      [1580, "Entering New Mexico"],
      [2700, "Entering Colorado"],
      [4420, "Entering Wyoming"],
      [6300, "Entering South Dakota"],
      [1720, "Dust storm ahead"],
      [3000, "Tunnel ahead"],
      [4030, "Crosswind"],
      [5180, "Snow • reduced grip"],
      [6525, "Spiral bridge • drift right"],
      [7020, "Iron Mountain Road"],
    ]) {
      if (old < z && s >= z) emit(msg);
    }
    g.debris = [];
    for (const item of g.hazards) {
      const { z, side, type } = item;
      if (z - s > 173 || z - s < -22) continue;
      if (!item.start) {
        item.start = g.t;
        if (type === "rock") emit("Rockfall ahead!");
      }
      const age = (g.t - item.start) / 60;
      const d = side * (width(z) + 3 - (age * (width(z) + 3)) / 2.8);
      if (abs(d) > width(z) + 4) continue;
      g.debris.push({ s: z, d, type, age });
      if (!item.hit && abs(z - s) < 1.5 && abs(g.d - d) < 1.47 && g.h < 0.8) {
        item.hit = true;
        g.v *= type === "rock" ? 0.72 : 0.94;
        g.push = -side * 3;
        emit(type === "rock" ? "Rockfall!" : "Tumbleweed!");
      }
    }
    g.herd = [];
    for (const e of g.encounters) {
      const delta = e.z - s;
      if (delta > (g.opts.early ? 186 : 125) || delta < -64) continue;
      if (!e.warn) {
        emit("Wildlife!");
        e.warn = true;
      }
      if (delta > 116) continue;
      if (!e.start) e.start = g.t;
      const age = (g.t - e.start) / 60,
        jam = e.z === 6620 || e.z === 7060 || g.modifier === 3;
      const side = e.side;
      const d =
        side *
        (jam ? 1.68 + max(0, age - 3.7) * 6 : clamp(6.4 - age * 4.1, -9, 8));
      for (let k = 0; k < (jam ? 2 : 1); k++) {
        const animal = {
          s: e.z + 2.7 * k,
          d: d + side * k * 0.8,
          bison: e.z > 6300,
          side,
          age,
        };
        if (e.hit) animal.d += side * (g.t - e.hit) * 0.16;
        // Wildlife clears the lane before any vehicle can reach the crossing.
        const nearby = [g, ...g.rivals, ...g.traffic].some(
          (a) => abs(a.s - animal.s) < 9 && abs(a.d - animal.d) < 3,
        );
        const danger = abs(animal.d - g.d) < 2.4 && abs(animal.s - s) < 10;
        if (nearby) e.flee = true;
        if (e.flee) animal.d = side * (width(animal.s) + 4 + k * 1.1);
        if (e.flee || abs(animal.d) < 10) g.herd.push({ ...animal });
        if (!e.hit && danger && g.h < 1) {
          e.hit = g.t;
          g.v *= 0.82;
          emit("Wildlife • slow down");
        }
      }
      if (!e.hit && old < e.z + 5 && s >= e.z + 5) {
        g.clean++;
        emit("Clean pass!");
      }
    }
  }
  // Stagger three files so the driver can see gaps opening between rows.
  const gridLines = [0, -3.7, 3.7, -3.7, 3.7, 0, 3.7, 0, -3.7];
  const launchEnd = (i) => 260 + i * 14;
  function launchLine(a, field) {
    // Commit to one pass at a time. A car pulling away isn't an obstacle.
    if (abs(a.d - a.line) > 0.15 || a.s < 55 + a.i * 3) return a.line;
    let lead;
    for (const b of field) {
      const distance = b.s - a.s;
      if (distance <= 0 || distance > 34 || abs(b.d - a.d) > 2.35) continue;
      if (!lead || b.s < lead.s) lead = b;
    }
    if (!lead) return a.line;
    const closing = a.v - lead.v;
    if (closing < 1 || lead.s - a.s > 7 + closing * 1.3) return a.line;
    const first = a.line === 0 ? (a.i % 2 ? 1 : -1) : -Math.sign(a.line);
    for (const side of [first, -first]) {
      const line = a.line + side * 3.7;
      if (abs(line) > width(a.s) - 1.5) continue;
      const clear = field.every((b) => {
        if (b === a || (abs(b.d - line) > 2.6 && b.line !== line)) return true;
        const gap = b.s - a.s,
          future = gap + (b.v - a.v) * 1.2;
        return Math.min(gap, future) > 9 || Math.max(gap, future) < -7;
      });
      if (clear) {
        a.line = line;
        break;
      }
    }
    return a.line;
  }
  function create(opts = {}) {
    const seed = opts.daily ? Number(opts.daily) % 997 : 1;
    const modifier =
      hard && opts.daily ? Number(opts.daily) % challenges.length : -1;
    const runSeed = vegas ? (opts.daily || opts.seed || 0) >>> 0 : 0;
    return {
      s: 0,
      d: 0,
      v: 0,
      h: 0,
      t: 0,
      track: id,
      car: Number.isInteger(opts.car) && garage[opts.car] ? opts.car : 0,
      modifier,
      storm: vegas ? stormFor(runSeed, modifier) : null,
      clean: 0,
      debris: [],
      hazards: canyon
        ? hazards.map(([z, side, type]) => ({ z, side, type }))
        : [],
      herd: [],
      encounters: crossings.map((z, i) => ({
        z,
        side: (seed + i) % 2 ? 1 : -1,
      })),
      time: (hard ? 30 : 65) * (opts.easy ? 1.3 : 1),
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
      broken: new Set(),
      fragments: [],
      damage: 0,
      damageSide: 1,
      impact: 0,
      compression: 0,
      flight: 0,
      vertical: 0,
      bank: 0,
      pitch: 0,
      airDrift: 0,
      landings: 0,
      stuck: 0,
      hits: 0,
      miss: 0,
      drift: 0,
      air: 0,
      opts,
      seed,
      prev: 0,
      lastGas: -100,
      mini: 0,

      rivals: handles.map((name, i) => ({
        name,
        i,
        s: vegas ? 11 + i * 7 : 11 + floor(i / 3) * 13 + (i % 3) * 3,
        d: vegas ? (i % 2 ? -1.66 : 1.66) : gridLines[i],
        line: vegas ? (i % 2 ? -1.66 : 1.66) : gridLines[i],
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
  const parking = vegas
    ? Array.from({ length: 16 }, (_, i) => ({
        s: 18 + i * 21,
        i,
        parkAngle: 0.32 * (i % 2 ? -1 : 1),
        d: (i % 2 ? -1 : 1) * 5.98,
        v: 0,
        fixed: true,
      }))
    : [];
  const patrol = Object.freeze({
    s: vegas ? 5770 : canyon ? 4610 : 4100,
    d: vegas ? 8.7 : canyon ? 8.5 : 12,
    v: 0,
    fixed: true,
  });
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
      along =
        (ds * c + dx * sn) *
        (canyon && a.s >= bridgeStart && a.s < bridgeEnd ? 0.85 : 1);
    let lateral = 0,
      forward = 0;
    for (const car of [a, b]) {
      const angle =
        yaw(car.s) -
        heading +
        (car === g ? bodyAngle(g) : -(car.parkAngle || 0));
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
    const end =
      (forward - abs(along)) *
      c *
      (canyon && a.s >= bridgeStart && a.s < bridgeEnd ? 1 / 0.85 : 1);
    if (side <= 0 || end <= 0) return;
    return { side, end, across, along };
  }
  // Rock cuts are continuous along the pass, with breaks for shortcut entrances.
  function rockFace(s, side) {
    if (!vegas || !((s >= 925 && s < 1775) || (s >= 3540 && s < 4400)))
      return false;
    return !cuts.some(([a, b, f]) => side === f && s >= a - 10 && s < b + 10);
  }
  const rockOffset = 3.35;
  function mountain(s, side) {
    const center = s + 2.5,
      hills = s < 1810 || (s >= 3500 && s < 4410);
    const angle = abs(sin(s * 7.134)),
      radius = hills ? 26 : 58,
      depth = 42;
    // The deformed unit stone expands by at most .133 radially. Bound the
    // rotated ellipse along BOTH axes, then clear the entire swept road.
    const reach = (a, b) => 1.134 * Math.hypot(a * cos(angle), b * sin(angle));
    const across = reach(radius, depth),
      along = Math.ceil(reach(depth, radius));
    let outside = side * x(center) + (hills ? 47 : 116);
    for (let d = -along; d <= along; d += 2) {
      const z = center + d;
      outside = max(outside, side * x(z) + width(z) + 6 + across);
    }
    return { cx: side * outside, radius, depth, angle, hills };
  }
  function slopeAt(z) {
    return (y(z + 2) - y(z - 2)) / 4;
  }
  function mass(g, a) {
    return a === g
      ? garage[g.car].mass
      : a.fixed
        ? Infinity
        : a.bus
          ? 8500
          : a.truck
            ? 4800
            : a.van
              ? 2300
              : a.ai
                ? 1550
                : 1430;
  }
  function separate(g, crash) {
    const cars = [g, ...g.traffic, ...g.rivals];
    for (const a of cars) {
      const limit = width(a.s) + (a === g ? 2.4 : a.v < 0 ? 2.2 : 1.35);
      a.d = clamp(a.d, -limit, limit);
    }
    if (cars.some((a) => abs(a.s - patrol.s) < 8)) cars.push(patrol);
    if (vegas && g.s < 440) cars.push(...parking);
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
          const fraction = front.fixed
            ? 0
            : rear.fixed
              ? 1
              : mass(g, rear) / (mass(g, rear) + mass(g, front));
          if (!lateral && closing > 0) {
            const impulse = closing * (0.44 + 0.64 * fraction);
            front.v = min(
              front.ai ? 65 * (hard ? 1.05 : 1.08) : front === g ? 81.25 : 69,
              front.v + impulse,
            );
            rear.v = max(0, front.v - min(2, closing * 0.09));
          }
          if (other) {
            // Normal speed and mass ratio determine the impact at the contact patch.
            const sideSpeed = abs(g.turn) * 9.3 + abs(other.push || 0);
            const normal = headOn
              ? abs(closing)
              : lateral
                ? sideSpeed + abs(closing) * (other.fixed ? 0.72 : 0.15)
                : abs(closing);
            const force =
              normal *
              (other.fixed
                ? 1
                : mass(g, other) / (mass(g, g) + mass(g, other)));
            if (
              !other.touching &&
              (headOn || closing > 5 || sideSpeed > 3.25)
            ) {
              const side = Math.sign(other.d - g.d) || Math.sign(g.turn) || 1;
              crash(
                force > 31
                  ? "flip"
                  : force > 10 && !other.ai
                    ? "spin"
                    : "scrape",
                0,
                true,
                clamp(force / 28, 0.12, 1),
                side,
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
                    mass(g, b) / (mass(g, a) + mass(g, b)),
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
    const placed = [patrol, ...parking];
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
    const spec = garage[g.car];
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
    g.damage = max(0, g.damage - dt * 0.069);
    g.impact = max(0, g.impact - dt * 1.95);
    g.compression = max(0, g.compression - dt * 3.6);
    if (g.spin > 0 && g.spin <= dt && g.effect === "flip") {
      g.d = clamp(g.d, -width(g.s) + 1, width(g.s) - 1);
      g.turn = 0;
      g.push = 0;
      g.v = max(g.v, 13);
      emit("Recovered");
    }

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
    const climate = hard ? weather(g) : null;
    const grade = hard ? (y(g.s + 8) - y(g.s)) / 8 : 0;
    const grip = vegas
      ? climate.grip
      : climate?.snow
        ? 0.75
        : climate?.dust
          ? 0.92
          : 1;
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
      !g.spin &&
      !g.flight
    );
    if (g.slide) {
      g.boost += dt * 14;
      g.drift += dt * g.v;
    }
    g.nitro = !!(bits & 8 && g.boost > 0 && !g.lock && !g.spin && !g.flight);
    if (g.nitro) {
      g.boost -= (dt * 27) / spec.boost;
      if (g.boost <= 0) g.lock = 1.5;
    }
    const spiral = canyon && g.s >= bridgeStart && g.s < bridgeEnd;
    const curve = (yaw(g.s + 12) - yaw(g.s)) / 12 + (spiral ? 0.011 : 0);
    const assist =
      opts.assist === "strong" ? 0.4 : opts.assist === "off" ? 1 : 0.77;
    g.turn += (steer - g.turn) * (g.slip ? 0.045 : 0.21) * grip;
    if (g.flight) {
      g.airDrift = clamp(g.airDrift + steer * dt * 2.8, -5, 5);
      g.d += g.airDrift * dt;
      g.bank += dt * (steer * 0.78 - g.bank * 1.76);
      g.v *= 1 - 0.009 * dt;
    } else if (!g.spin) {
      let acc =
        brake && !g.slide
          ? -28
          : gas || g.nitro || g.mini
            ? 10.8 - g.v * 0.119
            : -6;
      if (hard) {
        if (gas && !brake) acc += g.s < 160 ? 7.8 : g.v < 57 ? 1.2 : 0;
        if (vegas) {
          g.d += climate.gust * dt * min(1, g.v / 15);
          if (opts.brake && abs(curve) > 0.002 && g.v > 47) acc = -14;
        }
        if (spiral && g.v > 44 && !g.slide) acc -= 8;
        acc -= grade * 17;
        if (climate.wind)
          g.d += dt * 0.64 * (g.modifier === 4 ? 1.35 : 1) * min(1, g.v / 15);
        if (opts.brake && g.s > 5300 && abs(curve) > 0.003 && g.v > 48)
          acc = -19;
      }
      if (acc > 0) acc *= spec.accel;
      if (g.nitro || g.mini) acc += 16;
      if (g.slide) acc -= 3;
      if (g.off) acc -= g.v * 0.16 + 1;
      if (opts.brake && g.s > 11285 && g.s < 11480 && g.v > 42) acc = -20;
      g.v = clamp(
        g.v + acc * dt,
        0,
        g.nitro || g.mini
          ? 81.25
          : max(
              vegas
                ? min(
                    spec.speed + clamp(-grade * 48, 0, 3.25),
                    g.s < 370
                      ? 36
                      : g.s > 5850
                        ? 46
                        : spec.speed + clamp(-grade * 48, 0, 3.25),
                  ) *
                    (1 - climate.intensity * (climate.rain ? 0.02 : 0.03))
                : spec.speed + clamp(-grade * 48, 0, 3.25),
              g.v - 14 * dt,
            ),
      );
      const pull =
        steer || opts.assist === "off"
          ? 0
          : (round(g.d / 3.7) * 3.7 - g.d) *
            (opts.assist === "strong" ? 2 : 0.55);
      g.d +=
        dt *
        min(1, g.v / 10) *
        (g.turn *
          spec.handling *
          (g.slide ? 12 : 9.3) *
          (g.off ? 0.7 : 1) *
          grip +
          pull -
          curve * g.v * g.v * 0.32 * assist * (g.slide ? 0.36 : 1));
    }
    g.s += dt * g.v * (cut && !g.flight ? 1.29 : 1);
    function crash(
      type,
      f,
      vehicle = false,
      energy = type === "flip" ? 1 : 0.39,
      side = -f || Math.sign(g.turn) || 1,
    ) {
      if (g.immune || g.h > 1) return;
      g.hits++;
      g.damage = min(1, g.damage + energy * 0.85);
      g.damageSide = side;
      g.impact = energy;
      burst(g, g.s + 0.7, g.d + side * 0.94, g.v, side, 0xe6a738, energy);

      g.effect = type;
      g.immune = type === "flip" ? 3 : 2.2;
      g.spin = type === "flip" ? 1.5 : type === "spin" ? 0.72 : 0.22;
      const before = g.v;
      g.v = vehicle
        ? g.v *
          (vegas
            ? type === "scrape"
              ? 0.875
              : type === "flip"
                ? 0.6
                : 0.8
            : type === "scrape"
              ? 0.965
              : type === "flip"
                ? 0.62
                : 0.92)
        : type === "flip"
          ? 29
          : type === "spin"
            ? max(29, g.v * 0.64)
            : g.v * 0.85;
      g.v = min(before, g.v);
      if (vehicle && type === "scrape") g.v *= 1 - 0.06 * energy;
      g.d += f * 0.72;
      if (type === "flip" && !g.flight) {
        g.flight = 1;
        g.vertical = 7.36 + slopeAt(g.s) * g.v;
        g.airDrift = -side * 1.42;
        g.bank = 0;
      }
      emit("Crash", type);
    }

    const side = Math.sign(g.d);
    if (rockFace(g.s, side) && abs(g.d) > width(g.s) + rockOffset - 1.15) {
      // Keep the rock solid even during damage immunity and summit jumps.
      g.d = side * (width(g.s) + rockOffset - 1.15);
      const speed = g.v;
      if (!g.immune && g.h <= 1) {
        crash("scrape", -side);
        g.v = speed * (abs(g.turn) > 0.45 ? 0.65 : 0.82);
        g.push = -side * min(11, speed * 0.21);
        g.turn = -side * 0.42;
        emit("Rock face!");
      }
    } else if (abs(g.d) - w > 2.2 && !cut) {
      crash(g.v > 45 && abs(g.turn) > 0.6 ? "flip" : "scrape", -Math.sign(g.d));
      g.d = Math.sign(g.d) * (w + 0.55);
    }
    // Ballistic motion in world height, with the moving road as the landing surface.
    const slope = slopeAt(g.s);
    if (!g.flight && (!g.spin || (!hard && old < 7260 && g.s >= 7260))) {
      const lip = jumps.find((z) => old < z && g.s >= z);
      const rise = (y(old) - y(old - 5)) / 5;
      const crest = (rise - slope) * g.v;
      if (lip === 7260 && g.v < 40) {
        crash("flip", 0);
        g.s = 7297;
        g.h = 0;
        g.flight = 0;
        g.vertical = 0;
        emit("Splash!");
      } else if ((lip && g.v > 31) || crest > 5.2) {
        g.flight = 1;
        g.vertical =
          lip === 7260
            ? g.v * 0.148
            : max(g.v * rise, g.v * slopeAt(g.s + 4) + g.v * 0.092);
        g.airDrift = g.turn * 4.6;
        g.bank = g.turn * 0.12;
        emit("Air time!");
      }
    }
    if (g.flight) {
      g.air += dt;
      g.h += y(old) - y(g.s) + g.vertical * dt - 4.905 * dt * dt;
      g.vertical -= 9.81 * dt;
      g.pitch = clamp(Math.atan2(g.vertical, max(15, g.v)), -0.27, 0.27);
      if (g.h <= 0 || g.flight > 165) {
        const impact = max(0, slope * g.v - g.vertical);
        const rollover = g.effect === "flip" && g.immune > 0;
        const clean =
          !rollover &&
          !g.spin &&
          abs(g.bank) < 0.225 &&
          abs(g.d) < width(g.s) - 0.25 &&
          impact < 12.5;
        g.flight = 0;
        g.h = 0;
        g.vertical = 0;
        g.pitch = 0;
        g.compression = clamp(impact / 9, 0.25, 1);
        if (clean) {
          g.boost += 12;
          g.landings++;
          emit("Clean landing!");
        } else if (!rollover) {
          g.slip = 0.53;
          g.push = clamp(g.bank * 16, -6, 6);
          g.v *= 0.89;
          emit("Hard landing!");
        }
        g.bank = 0;
        g.airDrift = 0;
      } else g.flight++;
    }
    scenery(g, old, emit);
    for (const [z, d, k] of obstacles)
      if (old < z && g.s >= z && abs(g.d - d) < 1.6) {
        if (k === "water") {
          g.slip = 1;
          emit("Wet road");
        } else if (k === "rock") crash(g.v > 35 ? "flip" : "scrape", 0);
      }
    if (vegas) {
      const front = g.storm;
      if (front && !g.warned && g.s >= front.start - (opts.early ? 240 : 155)) {
        emit(front.rain ? "Storm rolling in!" : "Dust storm ahead!");
        g.warned = true;
      }
      for (const [z, msg] of [
        [350, "I-10 • Freeway connector"],
        [1400, "Cajon Summit"],
        [3180, "Baker"],
        [4740, "Welcome to Nevada"],
        [5100, "Roadwork • keep left"],
        [5800, "Welcome to Las Vegas"],
        [6100, "Roadwork • keep right"],
        [6600, "Downtown"],
      ])
        if (old < z && g.s >= z) emit(msg);
      g.debris = [];
      for (const [z, dir] of [
        [2630, 1],
        [3080, -1],
        [4125, 1],
      ]) {
        if (abs(g.s - z) > 100) continue;
        const d = dir * 8 * sin(g.t / 105 + z);
        g.debris.push({ s: z, d, type: "brush", age: g.t / 60 });
        if (old < z && g.s >= z && abs(g.d - d) < 1.4) {
          g.v *= 0.94;
          g.push = dir * 3;
          emit("Tumbleweed!");
        }
      }
    }
    if (canyon) canyonStep(g, old, emit);
    if (!hard && old < 4100 && g.s >= 4100 && g.v > 53)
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
      if (vegas) {
        const city = z > 5350,
          taxi = city && i % 4 === 0,
          bus = city && i % 5 === 1,
          limo = city && i % 5 === 2 && !taxi;
        const truck =
          bus ||
          limo ||
          (!city && z > 500 && (i % 5 === 1 || (j === 1 && i % 3 === 0)));
        const delivery = z < 360 && i === 1;
        const frac = delivery ? 0.52 : ((lane + 0.5) / n) * 2 - 1;
        if (z < total - 45)
          g.traffic.push({
            s: z,
            d: frac * width(z),
            i,
            frac,
            truck,
            bus,
            taxi,
            limo,
            delivery,
            van: delivery || (!truck && !taxi && i % 4 === 0),
            v: delivery
              ? 6
              : bus
                ? 16
                : truck
                  ? j === 1
                    ? 17
                    : 23
                  : 24 + (i % 11),
          });
        g.next +=
          [68, 59, 62, 60, 57, 44][j] *
          (g.modifier === 2 || (g.modifier === 5 && city) ? 0.8 : 1);
        continue;
      }
      const truck = canyon
        ? i % 6 === 1 || (j === 2 && i % 4 === 0)
        : i % 5 === 1 || (j === 4 && i % 3 === 0);
      if (canyon ? z < total - 100 : abs(z - 7270) > 85 && z < 11970)
        g.traffic.push({
          s: z,
          d: (((lane + 0.5) / n) * 2 - 1) * width(z),
          i,
          frac: ((lane + 0.5) / n) * 2 - 1,
          v:
            canyon && j >= 4 && i % 4 === 0
              ? -24
              : truck
                ? 21
                : 26 + ((i * 17) % 11),
          truck,
          van: !truck && i % 4 === 0,
        });
      g.next +=
        (canyon
          ? [51, 45, 68, 43, 90, 107][j]
          : [45, 32, 38, 31, 44, 67, 68, 51, 96][j]) * (opts.daily ? 0.83 : 1);
    }
    if (!hard && old < 4920 && g.s >= 4920)
      g.traffic.push({ s: 5550, d: -9, i: 900, v: -29, frac: -1.25 });
    g.traffic = g.traffic.filter((a) => a.s > g.s - 115 && a.s < total + 100);
    for (const a of g.traffic) {
      a.cruise ??= a.v;
      const slow =
        canyon && a.v > 0 && crossings.some((z) => z > a.s && z - a.s < 75);
      if (vegas) {
        const curb = a.bus && a.s > 5790 && sin(g.t / 115 + a.i) > 0.58;
        const stop = a.delivery && g.t < 310;
        const work = (a.s > 5170 && a.s < 5330) || (a.s > 6140 && a.s < 6280);
        const cruise = stop ? 0 : curb ? 5 : work ? 17 : a.cruise;
        a.v += clamp(cruise - a.v, -6 * dt, 4 * dt);
        a.s += a.v * dt;
        const drift = a.truck ? 0 : sin(g.t / 93 + a.i) * 1.85;
        const edge = width(a.s) - 1.18;
        let aim =
          curb || (a.taxi && sin(g.t / 74 + a.i) > 0.42)
            ? edge
            : a.frac * width(a.s) + drift;
        if (work) aim = a.s < 5400 ? min(aim, 2.8) : max(aim, -1.5);
        const rate = (a.taxi ? 3.8 : a.truck ? 1.2 : 1.85) * dt;
        a.d += clamp(clamp(aim, -edge, edge) - a.d, -rate, rate);
        if (a.truck && abs(a.d - g.d) < 1.6 && a.s - g.s > 6 && a.s - g.s < 27)
          g.boost += dt * 9;
        continue;
      }
      a.v += clamp((slow ? 13 : a.cruise) - a.v, -3 * dt, 4 * dt);
      a.s += a.v * dt;
      const target = canyon
        ? a.v < 0
          ? -1.8
          : a.frac * width(a.s) +
            (a.truck || a.s > 5300 ? 0 : 1.9 * sin(g.t / 90 + a.i * 13))
        : a.frac * width(a.s) + (a.i % 7 === 2 ? 1.7 * sin(a.s / 70) : 0);
      a.d += clamp(target - a.d, -1.55 * dt, 1.55 * dt);
      if (a.truck && abs(a.d - g.d) < 1.6 && a.s - g.s > 6 && a.s - g.s < 27)
        g.boost += dt * 9;
    }
    const launchField = g.rivals.some((a) => a.s <= launchEnd(a.i))
      ? [g, ...g.rivals, ...g.traffic]
      : null;
    for (const a of g.rivals) {
      const gap = g.s - a.s;
      const factor =
        g.s > total - 600 || g.spin
          ? 1
          : 1 + clamp(gap / 150, -1, 1) * (hard ? 0.03 : 0.06);
      const top =
        (57 - a.i * 1.04 + 2 * sin(a.s / 160 + a.i)) *
        factor *
        (hard ? 1.03 * (0.78 + 0.22 * grip) : 1);

      // Match the track's launch curve with individual throttle response,
      // then blend each driver back into normal racing at their own pace.
      const blend = hill(a.s, launchEnd(a.i), launchEnd(a.i) + 155);
      const throttle = 0.93 + ((a.i * 7) % 11) * 0.014;
      const launchTop = 61 + ((a.i * 7) % 9) * 0.45;
      const desired =
        vegas && a.s < 370
          ? min(41 + a.i * 0.27, top)
          : top + (launchTop - top) * (1 - blend);
      const launchAccel = (10.8 + (hard ? 7.8 : 0) - a.v * 0.119) * throttle;
      const accel = launchAccel * (1 - blend) + (8 + a.i * 0.25) * blend;
      a.v = clamp(
        a.v + clamp(desired - a.v, -15 * dt, accel * dt),
        0,
        65 * (hard ? 1.05 : 1.08),
      );

      let target = a.line;
      if (blend === 0) target = launchLine(a, launchField);
      else {
        let raceLine = (width(a.s) - 1.5) * sin(a.s / (87 + a.i * 7) + a.i * 4);
        for (const b of [...g.traffic, ...g.rivals]) {
          if (b === a || b.s < a.s || b.s - a.s > 32 || abs(b.d - a.d) > 2)
            continue;
          raceLine = a.d + (a.d > b.d ? 3 : -3);
        }
        if (hard && a.i % 5 < 2 && gap < 0 && gap > -10) raceLine = g.d;
        target = blend === 1 ? raceLine : a.line + (raceLine - a.line) * blend;
      }
      const step = (2.7 + 1.68 * blend) * dt * min(1, a.v / 12);
      a.d += clamp(
        clamp(target, 1 - width(a.s), width(a.s) - 1) - a.d,
        -step,
        step,
      );
      a.s += a.v * dt;
    }
    if (gas && !brake && !g.spin && !g.flight && g.s - old < 0.055) g.stuck++;
    else g.stuck = 0;
    if (g.stuck >= 75) {
      g.d = 0;
      g.v = 12;
      g.turn = 0;
      g.stuck = 0;
      g.immune = 1;
      g.push = 0;
      emit("Recovered");
    }
    separate(g, crash);
    for (const a of g.rivals) if (a.s >= total && !a.finish) a.finish = g.t;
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
          emit(vegas && g.s >= 5850 ? "Neon near miss!" : "Near miss!");
        }
      }
      if (delta > 8) a.passed = false;
    }
    g.rank = 1 + g.rivals.filter((a) => a.s > g.s).length;
    if (g.s >= gates[g.gate] && (!hard || g.time >= -1e-9)) {
      g.splits.push(g.t - g.splits.reduce((a, b) => a + b, 0));
      let add = bonus[g.gate] * (opts.easy ? 1.3 : 1);
      g.time += add;
      g.boost += 20;
      emit(posts[g.gate], add);
      g.gate++;
      if (g.gate === 6) g.done = "finish";
    }
    g.boost = clamp(g.boost, 0, 100);
    if (g.time <= (hard ? 1e-9 : 0) && !g.done) g.done = "timeout";
  }
  return {
    garage,
    world,
    bridgeAngle,
    bridgeStart,
    bridgeEnd,
    id,
    parking,
    vegasTrack: vegas,
    rockFace,
    rockOffset,
    mountain,
    props,
    version: vegas ? 3 : canyon ? 3 : 5,
    create,
    total,
    canyonTrack: canyon,
    weather,
    tunnelAt,
    tunnels,
    crossings,
    challenges,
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
}
const Rush = makeTrack("coast");
Rush.canyon = makeTrack("canyon");
Rush.vegas = makeTrack("vegas");
if (typeof module !== "undefined") module.exports = Rush;

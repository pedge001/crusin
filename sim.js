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
  {
    name: "Viva XR",
    mass: 1150,
    body: "Hot hatch",
    color: "#ff319e",
    speed: 61,
    accel: 1.13,
    handling: 1.4,
    response: 1.21,
    halfLength: 2.16,
    boost: 0.98,
  },
  {
    name: "Fiamma V12",
    mass: 1480,
    body: "Supercar",
    color: "#ff350e",
    speed: 76,
    accel: 0.96,
    handling: 0.92,
    boost: 0.8,
    boostSpeed: 89,
    scrubFactor: 0.72,
  },
];
function makeTrack(id) {
  const canyon = id === "canyon",
    vegas = id === "vegas",
    pnw = id === "pnw",
    hard = canyon || vegas || pnw;
  const { sin, cos, min, max, abs, floor, round } = Math;
  const clamp = (v, l, h) => min(h, max(l, v));
  const segments = pnw
    ? [0, 1100, 2300, 3400, 4600, 5900]
    : vegas
      ? [0, 1000, 2200, 3500, 4750, 5950]
      : canyon
        ? [0, 1400, 2700, 3900, 5300, 6300]
        : [0, 1000, 2000, 3000, 4800, 6300, 7900, 10100, 11000];
  const names = pnw
    ? [
        "Cannon Beach",
        "Coast Range • US 26",
        "Portland",
        "Columbia River Gorge",
        "I-5 • Washington",
        "Seattle Waterfront",
      ]
    : vegas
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
  const gates = pnw
      ? [1100, 2300, 3400, 4600, 5900, 6950]
      : vegas
        ? [1000, 2200, 3500, 4750, 5950, 6950]
        : canyon
          ? [1400, 2700, 3900, 5300, 6300, 7300]
          : [3000, 4800, 6300, 7900, 10100, 12000],
    bonus = hard ? [22, 22, 22, 22, 22, 0] : [38, 32, 34, 46, 40, 0];
  const posts = pnw
    ? [
        "CP 1 • US 26",
        "CP 2 • Portland",
        "CP 3 • Gorge",
        "CP 4 • Columbia",
        "CP 5 • Seattle",
        "Seattle Waterfront",
      ]
    : vegas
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
  // Drivers share the same physical limits. Their decisions differ in how
  // early they attack, which opening they prefer and when they spend speed.
  // name, style, attack, preferred side, defense, counterattack, finishing kick
  const drivers = [
    ["Lupe", "Apex hunter", 0.86, -1, 0.25, 1, 0.5],
    ["Gridlock", "Defender", 0.58, 1, 1, 0.6, 0.4],
    ["Skipper", "Gap chaser", 1, 1, 0.1, 0.4, 0.3],
    ["Nova", "Counterpuncher", 0.74, -1, 0.4, 2, 0.6],
    ["Drifter", "Outside runner", 0.78, 1, 0.3, 0.8, 0.7],
    ["Kite", "Strategist", 0.26, -1, 0.1, 0.3, 1.3],
    ["Coyote", "Ambusher", 0.9, -1, 0.6, 1.4, 0.5],
    ["Disco", "Late braker", 0.94, 1, 0.45, 0.5, 0.9],
    ["Flash", "Closer", 0.54, -1, 0.2, 0.7, 2.1],
  ].map(([name, style, attack, side, defense, response, kick]) => ({
    name,
    style,
    attack,
    side,
    defense,
    response,
    kick,
  }));
  function segment(s) {
    for (let i = segments.length - 1; i > 0; i--)
      if (s >= segments[i]) return i;
    return 0;
  }
  // The four-lane approach funnels onto the two-lane Willamette trestle.
  const throat = (s) =>
    smooth(hill(s, 2900, 2990)) * (1 - smooth(hill(s, 3150, 3260)));
  const lanes = (s) =>
    pnw
      ? s >= 2950 && s < 3200
        ? 2
        : [3, 3, 4, 2, 4, 3][segment(s)]
      : vegas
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
    if (pnw)
      return (
        6.1 -
        2.95 * throat(s) -
        0.4 * hill(s, 1050, 1150) +
        1.7 * hill(s, 2250, 2350) -
        2.55 * hill(s, 3340, 3460) +
        2.55 * hill(s, 4530, 4660) -
        1.7 * hill(s, 5850, 5950)
      );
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
  // Each entry sets the road slope (lateral metres per forward metre)
  // at a change of turn direction. Integrate smoothstep between knots so
  // position, heading and curvature are continuous, including the straights.
  const waterfront = [];
  if (pnw) {
    let start = 5010,
      slope = 0,
      offset = 0;
    for (const [end, next] of [
      [5220, 0.19],
      [5420, -0.21],
      [5570, 0.16],
      [5780, -0.25],
      [5930, 0.115],
      [6060, -0.14],
      [6250, 0.26],
      [6460, -0.24],
      [6580, 0.095],
      [6730, -0.205],
      [6870, 0],
    ]) {
      const length = end - start;
      waterfront.push({
        start,
        end,
        length,
        offset,
        slope,
        delta: next - slope,
      });
      offset += (length * (slope + next)) / 2;
      start = end;
      slope = next;
    }
  }
  function waterfrontX(s) {
    const bend =
      waterfront.find((b) => s < b.end) || waterfront[waterfront.length - 1];
    const u = min(1, (s - bend.start) / bend.length);
    return (
      bend.offset +
      bend.length * (bend.slope * u + bend.delta * u ** 3 * (1 - u / 2))
    );
  }
  function x(s) {
    if (pnw && s >= waterfront[0].start) return waterfrontX(s);
    if (pnw)
      return (
        (1 - hill(s, 4450, 4710)) *
        (13 * sin(s / 110) +
          9 * sin(s / 69) +
          8 * hill(s, 3300, 3530) * sin(s / 58))
      );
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
  // Ease into each climb, with a longer falling side for sight lines.
  function ridge(s, a, crest, end, height, shoulder = crest) {
    if (s <= a || s >= end) return 0;
    return (
      height *
      smooth(
        s < crest
          ? (s - a) / (crest - a)
          : min(1, (end - s) / (end - shoulder)),
      )
    );
  }
  // Keep desert engine load tied to the original surveyed grade.
  // The exaggerated skyline affects sight lines and airborne trajectories.
  function y(s) {
    return (
      driveElevation(s) +
      (vegas
        ? ridge(s, 850, 1410, 2180, 38, 1580) +
          ridge(s, 3240, 3820, 4320, 25, 4000)
        : canyon
          ? ridge(s, 2710, 3320, 4170, 42, 3780)
          : 0)
    );
  }
  function driveElevation(s) {
    if (pnw)
      return (
        ridge(s, 65, 565, 1080, 38) +
        ridge(s, 1625, 1880, 2300, 29) +
        ridge(s, 3990, 4150, 4620, 19) +
        2 * sin(s / 123) * (1 - hill(s, 4300, 4590)) +
        39 * (hill(s, 960, 1680) - hill(s, 1850, 2680)) +
        31 * (hill(s, 3210, 3730) - hill(s, 4110, 4650)) +
        10 * (hill(s, 2860, 3050) - hill(s, 3050, 3230))
      );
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
      ridge(s, 1950, 2660, 3570, 46) +
      ridge(s, 4690, 5620, 6710, 52) +
      3 * sin(s / 175) +
      35 * (hill(s, 1920, 2660) - hill(s, 2660, 3050)) +
      68 * (hill(s, 4750, 5620) - hill(s, 5620, 6290)) +
      19 * hill(s, 11000, 11600) +
      1.4 * (hill(s, 7245, 7260) - hill(s, 7260, 7295))
    );
  }
  const crossing = pnw ? [3050, 3065] : !hard ? [7260, 7295] : null;
  const overWater = (s) => !!crossing && s >= crossing[0] && s < crossing[1];
  const banks = pnw
    ? [
        [600, 1020],
        [2620, 2890],
        [4030, 4570],
        [6030, 6570],
      ]
    : vegas
      ? [
          [490, 890],
          [1580, 2200],
          [3550, 4260],
        ]
      : canyon
        ? [
            [2470, 2980],
            [3360, 3950],
            [5350, 6320],
          ]
        : [
            [1940, 2530],
            [2980, 3750],
            [5760, 6500],
            [9480, 10540],
          ];
  function camber(s) {
    for (const [a, b] of banks)
      if (s > a && s < b) {
        const fade = smooth(min(1, (s - a) / 65, (b - s) / 65));
        return fade * clamp((yaw(s - 25) - yaw(s + 25)) * 0.86, -0.135, 0.135);
      }
    return 0;
  }
  const deckY = (s, d = 0) => y(s) + camber(s) * d;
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
  // Course station s remains common to both roads for timing, ranking and
  // checkpoints. The fork has its own driving distance and cross section.
  // Start, end, side, scenery, name, metres saved, half width, grip, elevation.
  const routes = {
    coast: [
      [1210, 1900, 1, "works", "Construction bypass", 220, 3.8, 0.93, 2],
      [5000, 5540, -1, "ravine", "Canyon access road", 195, 3.45, 0.84, 4],
      [8470, 9220, -1, "coastal", "Coastal service road", 240, 4, 0.94, 1.2],
    ],
    canyon: [
      [510, 1240, 1, "dirt", "Desert dirt road", 235, 4.1, 0.76, 1.4],
      [1550, 2280, -1, "bore", "Mountain tunnel", 245, 3.25, 0.96, 0],
      [4220, 5050, 1, "rail", "Railway access road", 275, 3.65, 0.83, 2],
    ],
    vegas: [
      [2410, 3140, -1, "lake", "Mojave dry lake", 230, 4.4, 0.73, 0.4],
      [4880, 5500, 1, "fuel", "Service station bypass", 205, 3.7, 0.92, 0.5],
      [6020, 6750, -1, "garage", "Casino alley", 215, 3.55, 0.92, -7.5],
    ],
    pnw: [
      [1160, 1610, 1, "fire", "Forest fire road", 155, 3.75, 0.76, 1.4],
      [3480, 3970, -1, "old", "Old highway", 165, 3.6, 0.88, 2.1],
      [5110, 5560, -1, "timber", "Timber trail", 158, 3.8, 0.8, 1.5],
    ],
  }[id].map(
    ([start, end, side, kind, name, saved, half, traction, rise], index) => {
      if (gates.some((z) => z >= start && z <= end))
        throw Error("Fork spans checkpoint");
      return {
        start,
        end,
        side,
        kind,
        name,
        saved,
        half,
        traction,
        rise,
        index,
        gate: gates.findIndex((z) => z > end),
        jump: ["works", "dirt", "lake", "timber"].includes(kind),
        length: end - start - saved,
      };
    },
  );
  const cuts = routes.map((r) => [r.start, r.end, r.side]);
  function smooth(u) {
    return u * u * (3 - 2 * u);
  }
  function forkAt(s) {
    return routes.find((r) => s >= r.start && s < r.end);
  }
  function branch(r, s) {
    const a = s - r.start,
      b = r.end - s;
    const out = smooth(hill(a, 58, 176)),
      back = smooth(hill(b, 0, 152));
    const span = out * back,
      u = hill(s, r.start, r.end);
    const wave = sin(u * Math.PI * 4 + r.index) * 2.9;
    const center =
      r.side *
      (width(s) - 1.85 + 4.05 * smooth(hill(b, 0, 76)) + (13 + wave) * span);
    const height = r.rise * span;
    const covered =
      (r.kind === "garage" || r.kind === "bore") && a >= 180 && b > 155;
    const half = r.half - 0.58 * span * max(0, sin(u * 17));
    // Alternating abutments narrow one side at a time. The clear strip
    // and its center are shared by steering, rivals and both renderers.
    const obstacle =
      a > 235 && b > 158 && a % 105 < 14 ? (floor(a / 105) % 2 ? 1 : -1) : 0;
    const inset = obstacle ? 1.05 : 0;
    return { center, half, height, covered, obstacle, inset };
  }
  function bounds(lane) {
    return {
      mid: lane.center - (lane.obstacle * lane.inset) / 2,
      clear: lane.half - lane.inset / 2 - 1.1,
    };
  }
  function roadY(car, z = car.s) {
    return y(z) + (car.route ? branch(car.route, z).height : 0);
  }
  function roadYaw(car, z = car.s) {
    const r = car.route;
    return r
      ? Math.atan(
          (x(z + 2) -
            x(z - 2) +
            branch(r, z + 2).center -
            branch(r, z - 2).center) /
            4,
        )
      : yaw(z);
  }
  function enterFork(a, r) {
    a.route = r;
    a.usedRoute = r.index;
  }
  function advance(g, a, dt, crash) {
    const r = a.route,
      old = a.s;
    if (!r) {
      a.s += a.v * dt;
      return;
    }
    // Map distance driven on the shorter link to race progress. The
    // common merge is at normal speed. No position jump or timer credit.
    const remaining = r.end - old;
    const ratio = remaining > 75 ? (r.end - r.start - 75) / (r.length - 75) : 1;
    const rate = pnw && g.modifier === 5 ? 1.05 : 1;
    a.s += dt * a.v * ratio * rate;
    const prev = branch(r, old),
      lane = branch(r, a.s);
    a.d += lane.center - prev.center;
    const { mid, clear: bound } = bounds(lane);
    const delta = a.d - mid;
    if (abs(delta) > bound) {
      const f = Math.sign(delta);
      if (a === g && !g.immune) {
        crash("scrape", -f);
        a.v *= 0.88;
        a.turn *= 0.32;
      }
      a.d = mid + f * (bound - 0.12);
      a.push = -f * 2;
    }
    if (a.s > r.end - 75)
      a.d =
        lane.center +
        (a.d - lane.center) * max(0, (r.end - a.s) / max(0.001, remaining));
    if (a.s >= r.end) {
      a.route = null;
      a.line = a.d;
    }
  }
  function routeDriver(g, r) {
    return pnw
      ? g.nw.split[r.index]
      : (g.seed + 3 * r.index + (hard ? 2 : 1)) % 9;
  }
  function rivalFork(g, a, field) {
    if (a.route) return a.route;
    const r = routes.find((r) => a.s >= r.start - 200 && a.s < r.start + 55);
    if (!r || a.usedRoute === r.index) return;
    if (a.i !== routeDriver(g, r)) return;
    // Wait for faster cars in the merging lane. A blocked driver can
    // miss the opening and continue on the highway.
    for (const b of field) {
      if (b === a || b.route || r.side * (b.d - a.d) < 0) continue;
      const gap = b.s - a.s,
        future = gap + (b.v - a.v) * 0.65;
      if (min(gap, future) < 8 && max(gap, future) > -7) return;
    }
    if (a.s >= r.start && a.d * r.side >= width(a.s) + 0.65) enterFork(a, r);
    return r;
  }
  const jumps = pnw
    ? [565, 3050, 6720]
    : vegas
      ? [1430, 3850, 4340]
      : canyon
        ? [335, 3350, 3640]
        : [2660, 5620, 7260];
  const obstacles = pnw
    ? []
    : vegas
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
  const rocks = obstacles
    .filter(([, , kind]) => kind === "rock")
    .map(([s, d]) => Object.freeze({ s, d, v: 0, fixed: true, boulder: true }));
  const total = gates[5];
  const tunnels = pnw
    ? [
        [1625, 1875],
        [2310, 2610],
      ]
    : vegas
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
  const challenges = pnw
    ? [
        "Heavy fog",
        "Downpour",
        "Elk rush hour",
        "Bridge timing",
        "Night rain only",
        "Hidden routes bonus",
      ]
    : vegas
      ? [
          "Dust storm alley",
          "Monsoon downpour",
          "Double trouble",
          "Neon night only",
          "Clear skies",
          "Strip rush hour",
        ]
      : [
          "Dust front",
          "Midnight",
          "Snow grip",
          "Wildlife rush",
          "Plains sprint",
        ];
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
    if (pnw) return pnwWeather(g);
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
      for (let k = 0; k < (e.z === 6620 ? 5 : jam ? 2 : 1); k++) {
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
  // Reconsider the line every 8 ticks, staggered across the grid. A chosen
  // maneuver reserves its destination for the other drivers until settled.
  function planMove(g, a, field, pace) {
    const p = drivers[a.i];
    const edge = min(width(a.s), width(a.s + a.v)) - 1.25;
    a.line = clamp(a.line, -edge, edge);
    const attack = min(1, p.attack + (g.t < a.counter ? 0.22 : 0));
    let lead, chase;
    for (const b of field) {
      if (a === b || abs(b.d - a.d) > (b.truck ? 2.65 : 2.35)) continue;
      const gap = b.s - a.s;
      if (gap > 0 && gap < 85 && (!lead || b.s < lead.s)) lead = b;
      if (gap < -10 && gap > -32 && b.v > a.v + 1 && (!chase || b.s > chase.s))
        chase = b;
    }
    // If boxed in, match the lead car instead of forcing through it.
    a.limit = Infinity;
    if (lead && lead.v >= 0) {
      const room = lead.s - a.s - (lead.truck ? 10 : 7) - 3 * (1 - attack);
      a.limit = max(0, lead.v + room * 1.25);
    }
    // Abandon an optional cornering line if traffic slows in front.
    const urgent =
      a.move === "apex" &&
      lead &&
      lead.s - a.s < 12 + max(0, a.v - lead.v) * 1.55;
    if (!urgent && (g.t < a.hold || abs(a.line - a.d) > 0.35)) return;
    if (urgent) {
      a.line = a.d;
      a.hold = 0;
    }
    a.move = "race";
    a.vsPlayer = false;
    const bend = yaw(a.s + 55) - yaw(a.s + 10);
    const inside = Math.sign(bend);
    const preferred =
      abs(bend) > 0.035 && (a.i === 0 || a.i === 4)
        ? inside * (a.i === 0 ? 1 : -1)
        : p.side;
    const closing = lead ? max(a.v, pace) - lead.v : 0;
    const passing =
      lead &&
      closing > 0.4 &&
      lead.s - a.s <
        12 +
          15 * attack +
          closing * (1.05 + 0.5 * attack) +
          (lead.truck || lead.bus ? 10 : 0);
    const defend =
      !passing &&
      chase &&
      g.t >= a.defendAfter &&
      chase.s > a.s - 10 - p.defense * 22 &&
      (a.s - chase.s) / (chase.v - a.v) > 1.25;
    // With room to maneuver, set up for a bend. Let traffic and passes
    // interrupt this line, and never sweep across an occupied lane.
    const apex = !passing && !defend;
    let aim;
    if (apex) {
      if (abs(bend) < 0.055 || a.v < 25 || (lead && lead.s - a.s < 34)) return;
      const outside = a.i === 4;
      aim =
        (outside ? -inside : inside) *
        edge *
        min(0.68, abs(bend) * 3) *
        (0.54 + p.attack * 0.46);
      if (abs(aim - a.d) < 1) return;
    }

    let best,
      score = -Infinity;
    for (const side of apex
      ? [Math.sign(aim - a.d)]
      : [preferred, -preferred]) {
      const line = clamp(
        apex
          ? a.d + clamp(aim - a.d, -2.3, 2.3)
          : passing
            ? lead.d + side * (lead.truck ? 3.8 : 3.3)
            : a.d + side * 1.1,
        -edge,
        edge,
      );
      if (passing && abs(line - lead.d) < (lead.truck ? 3 : 2.65)) continue;
      if (
        defend &&
        (abs(line - chase.d) >= abs(a.d - chase.d) || abs(line - a.d) < 0.45)
      )
        continue;
      const duration = abs(line - a.d) / (apex ? 2.7 : 3.6 + p.attack * 2);
      let value = (side === preferred ? 2 : 0) - duration;
      for (const b of field) {
        if (b === a || (passing && b === lead)) continue;
        const gap = b.s - a.s;
        const future = gap + (b.v - a.v) * (duration + 0.48);
        if (max(gap, future) < -8 || min(gap, future) > 55) continue;
        const margin = b.truck ? 2.95 : 2.5;
        const other = b.ai ? b.line : b.d;
        if (
          min(other, b.d) > max(line, a.d) + margin ||
          max(other, b.d) < min(line, a.d) - margin
        )
          continue;
        if (min(gap, future) < 13 - 4 * attack) {
          value = -Infinity;
          break;
        }
        if (abs(line - b.d) < margin) value -= (55 - min(gap, future)) * 0.12;
      }
      if (value > score) {
        score = value;
        best = line;
      }
    }
    if (best === undefined) return;
    a.line = best;
    if (apex) {
      a.move = "apex";
      a.hold = g.t + 36;
      return;
    }
    a.move = defend ? "defend" : g.t < a.counter ? "counter" : "pass";
    a.vsPlayer = (defend ? chase : lead) === g;
    a.hold = g.t + (defend ? 65 : 95);
    if (defend) a.defendAfter = g.t + 360;
  }
  // Rainforest Run events live in the fixed-step simulation, including their
  // warning times. The server and personal ghosts consume the same sequence.
  const coffee = [730, 2870, 5620];
  const lift = 4840;
  function northwest(seed, mode) {
    let state = seed;
    const rand = () =>
      (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
    const banks = [180, 475, 845, 1490, 3680].map((z) => [
      z + floor(rand() * 58),
      155 + floor(rand() * 78),
    ]);
    const logs = [1190, 1830].map((z, i) => ({
      z: z + floor(rand() * 38),
      side: i ? 1 : -1,
      delay: 90 + floor(rand() * 14),
    }));
    const elk = [1390, 2060, 3850, 4390].map((z, i) => ({
      z: z + floor(rand() * 50),
      side: rand() < 0.5 ? -1 : 1,
      count: i === 2 || mode === 2 ? 4 + floor(rand() * 3) : 1,
    }));
    return {
      banks,
      logs,
      elk,
      phase: floor(rand() * 1440),
      cups: [],
      split: cuts.map(() => floor(rand() * 9)),
      spray: 0,
      vista: 0,
    };
  }
  function bridgeState(g) {
    const cycle = (g.t + g.nw.phase) % 1440,
      warning = g.modifier === 3 ? 840 : 960;
    const raised = cycle >= 1140;
    return {
      raised,
      warning: !raised && cycle >= warning,
      seconds: Math.ceil(((raised ? 1440 : 1140) - cycle) / 60),
      height: raised ? min(1, (cycle - 1140) / 45, (1440 - cycle) / 45) : 0,
    };
  }
  function pnwWeather(g) {
    const { s, nw, modifier: m } = g;
    let fog = 0;
    for (const [z, len] of nw.banks) {
      const d = s - z + 9 * sin(g.t / 180 + z);
      fog = max(fog, hill(d, -38, 22) * (1 - hill(d, len - 28, len + 38)));
    }
    const falls = s >= 4100 && s < 4300;
    const intensity = max(
      m === 4
        ? 0
        : hill(s, 1100, 1430) *
            (0.42 + 0.58 * hill(s, 1550, 3470)) *
            (1 - hill(s, 4380, 4770)),
      hill(s, 5850, 6170) * 0.62,
      m === 1 ? 0.95 : 0,
    );
    const puddle =
      (s > 2760 && s < 2774 && g.d < 0) || (s > 6370 && s < 6388 && g.d > 0);
    return {
      intensity,
      rain: intensity > 0.04 && !tunnelAt(s),
      fog: fog * (m === 0 ? 1 : 0.82),
      falls,
      puddle,
      grip: puddle ? 0.85 : falls ? 0.86 : 1 - 0.12 * intensity,
      night: s > 6060,
      phase: 0.12 + 0.34 * hill(s, 4540, 5120) + 0.54 * hill(s, 5590, 6180),
    };
  }
  function pnwStep(g, old, emit) {
    const { s, t, nw } = g;
    const reached = (z) => old < z && s >= z;
    for (const [z] of nw.banks) if (reached(z - 150)) emit("Fog bank");
    for (const [z, msg] of [
      [1105, "Rain • slick road"],
      [3980, "Waterfall spray"],
      [4460, "Lift bridge ahead"],
      [5150, "Mount Rainier"],
      [6440, "Sound View Ferry"],
    ])
      if (reached(z)) emit(msg);
    if (reached(5150)) nw.vista = t + 180;
    for (const z of coffee)
      if (reached(z) && g.d > width(z) - 1.55 && !nw.cups.includes(z)) {
        g.boost += 50;
        g.v *= 0.92;
        nw.cups.push(z);
        emit("Coffee +50 boost");
      }
    nw.spray = max(0, nw.spray - 1);
    if (
      g.traffic.some(
        (a) =>
          (a.truck || a.bus) && a.s > s && a.s - s < 13 && abs(a.d - g.d) < 2.3,
      )
    )
      nw.spray = 60;
    g.debris = [];
    for (const e of nw.logs) {
      if (!e.start && s >= e.z - 150 && s < e.z) {
        e.start = t;
        emit("Loose logs!");
        const d = e.side * 2.4;
        g.traffic.push({
          s: e.z - 32,
          i: 800 + e.side,
          d,
          frac: d / width(e.z),
          v: 21,
          truck: true,
          logger: true,
          flashUntil: t + e.delay,
        });
      }
      if (!e.start) continue;
      const age = (t - e.start - e.delay) / 60;
      if (age < 0 || age > 3.6) continue;
      const d = e.side * (2.4 + max(0, age - 2.65) * 6);
      g.debris.push({ s: e.z, d, type: "log", age });
      if (!e.hit && abs(s - e.z) < 1.4 && abs(g.d - d) < 2.2 && g.h < 0.8) {
        e.hit = true;
        g.v *= 0.54;
        g.slip = 0.42;
        g.push = -e.side * 2;
        emit("Log strike");
      }
    }
    g.herd = [];
    for (const e of nw.elk) {
      if (s > e.z + 60) continue;
      if (!e.warn && s >= e.z - (g.opts.early ? 220 : 165)) {
        e.warn = true;
        emit(e.count > 1 ? "Elk herd!" : "Wildlife!");
      }
      if (!e.start && s >= e.z - 135) e.start = t;
      if (!e.start || s > e.z + 60) continue;
      const age = (t - e.start) / 60;
      for (let k = 0; k < e.count; k++) {
        const z = e.z + k * 3.4,
          d = e.side * (width(z) + 2 - (age - 0.22 * k) * 4.1);
        if (abs(d) > width(z) + 3) continue;
        if (
          !(e.fled & (1 << k)) &&
          !e.hit &&
          abs(s - z) < 12 &&
          abs(d - g.d) < 2.1 &&
          g.h < 1
        ) {
          g.v = min(g.v, 25);
          e.hit = true;
          emit("Yield to elk");
        }
        if (
          [g, ...g.rivals, ...g.traffic].some(
            (a) => abs(a.s - z) < 11 && abs(a.d - d) < 2.7,
          )
        )
          e.fled = (e.fled || 0) | (1 << k);
        g.herd.push({
          s: z,
          d: e.fled & (1 << k) ? e.side * (width(z) + 3) : d,
          age,
          side: e.side,
          bull: k === 0 && e.count > 1,
        });
      }
    }
  }
  function liftQueue(g, field) {
    const closed = bridgeState(g).raised;
    for (const a of field) {
      if (!a.wait && (a.s > lift + 3 || a.s < lift - 80)) continue;
      if (closed && a.s >= lift - 3 && a.beforeLift) a.wait = true;
      if (a.wait) {
        if (closed) {
          a.s = min(a.s, lift - 3);
          a.v = 0;
          if (a === g) {
            g.stuck = 0;
            g.flight = g.h = 0;
          }
        } else {
          a.wait = false;
          a.v = 24;
        }
      }
    }
  }
  // Stations use the same clock and lane envelope in both renderers and replays.
  const shows = pnw
    ? [
        [835, "timber", 1, "Falling redwood"],
        [4090, "flood", 1, "Water across road"],
        [4890, "floatplane", -1, "Seaplane landing"],
        [6330, "fans", -1],
      ]
    : vegas
      ? [
          [680, "fans", 1],
          [1870, "plane", -1, "Stunt flight"],
          [4600, "dice", 1, "Runaway dice"],
          [5730, "parade", -1, "VIP convoy"],
          [5880, "fireworks", 1],
        ]
      : canyon
        ? [
            [2480, "dust", -1, "Dust devil"],
            [4040, "fans", 1],
            [5170, "collapse", 1, "Shoulder collapsing"],
          ]
        : [
            [800, "fans", 1],
            [2460, "chopper", 1, "Low flyover"],
            [3800, "roller", -1, "Runaway roller"],
            [8130, "trailer", 1, "Jackknife"],
            [10680, "fans", -1],
          ];
  function live(g) {
    const frames = [];
    for (const e of g.shows) {
      const { z, type, side } = e,
        delta = z - g.s;
      if (delta > 350 || delta < -120) continue;
      const age = e.start ? (g.t - e.start) / 60 : 0;
      const u = smooth(hill(age, 0.16, 1.65)),
        w = width(z);
      let d = w + 4,
        h = 0,
        angle = 0,
        yaw = 0,
        edge = Infinity,
        depth = 3;
      switch (type) {
        case "timber":
          d = w + 3.7;
          h = 0.48;
          angle = u * 1.53;
          edge = d - 5.4 * sin(angle);
          break;
        case "flood":
          d = w + 3 - u * 1.18;
          edge = d - 3.2;
          depth = 6;
          break;
        case "plane":
        case "floatplane":
          d = type === "plane" ? 62 - 30 * age : 51 - 12 * min(2.5, age);
          h =
            type === "plane"
              ? 14 + 5 * cos(age * 2.4)
              : max(-0.7, 23 - 7.6 * age);
          yaw =
            type === "plane" ? 1.57 : 1.3 * (1 - smooth(hill(age, 1.6, 2.55)));
          angle = type === "plane" && !g.opts.motion ? age * 3 : 0;
          break;
        case "dice":
          d = w + 4 - u * 4.5 + 0.55 * sin(age * 3);
          angle = age * 2.4;
          h = 1.6 + 0.55 * abs(sin(angle * 2));
          edge = d - 1.5;
          break;
        case "dust":
          d = w + 4 - u * 3.25 + 0.68 * sin(age * 3);
          edge = d - 1.65;
          yaw = age * 4;
          break;
        case "collapse":
          d = w + 0.65;
          edge = d - 2.55 * u;
          depth = 6;
          angle = -u * 0.55;
          break;
        case "roller":
          d = w + 4 - u * 4.9;
          edge = d - 1.4;
          yaw = -1.42;
          break;
        case "trailer":
          d = w + 1.8;
          yaw = u * 0.76;
          edge = d - 4.2 * sin(yaw) - 1.18 * cos(yaw);
          depth = 6;
          break;
        case "fireworks":
          h = 28;
          d = 13;
          break;
        case "fans":
          d = w + 4.55;
          break;
        default:
          continue;
      }
      frames.push({
        e,
        type,
        z,
        side,
        d: d * side,
        h,
        age,
        angle: angle * side,
        yaw: yaw * side,
        edge,
        depth,
        u,
      });
    }
    return frames;
  }
  function showStep(g, field, crash, emit) {
    for (const e of g.shows) {
      const dist = e.z - g.s;
      if (!e.start && dist >= 0 && dist <= 195) {
        e.start = g.t;
        if (e.type === "fans") emit("Drift past the crowd!");
        else if (e.msg)
          emit(
            e.msg +
              ([
                "timber",
                "flood",
                "dust",
                "collapse",
                "dice",
                "trailer",
                "roller",
              ].includes(e.type)
                ? e.side > 0
                  ? " • keep left"
                  : " • keep right"
                : ""),
          );
      }
    }
    for (const { e, type, z, side, edge, depth } of live(g)) {
      if (type === "fans" && !e.won && abs(g.s - z) < 24 && g.slide && !g.off) {
        e.won = true;
        g.boost += 18;
        emit("Crowd favorite! +18 boost");
      }
      if (!Number.isFinite(edge)) continue;
      for (const a of field) {
        if (a.route || abs(z - a.s) > depth || (a.h || 0) > 1.6) continue;
        const over = side * a.d - (edge - 1.06);
        if (over <= 0) continue;
        const soft = type === "dust" || type === "flood";
        if (!soft) a.d -= side * over;
        if (a === g) {
          if (e.hit) continue;
          e.hit = true;
          if (soft) {
            g.slip = 0.62;
            g.v *= 0.88;
            emit(type === "dust" ? "Crosswind!" : "Hydroplaning!");
          } else crash("scrape", -side, false, 0.62);
          g.push = -side * 6;
        } else if (a.showHit !== z) {
          a.showHit = z;
          a.v *= soft ? 0.88 : 0.85;
          a.push = -side * 4;
        }
      }
    }
  }
  function create(opts = {}) {
    const seed = opts.daily ? Number(opts.daily) % 997 : 1;
    const modifier =
      hard && opts.daily ? Number(opts.daily) % challenges.length : -1;
    const runSeed = pnw || vegas ? (opts.daily || opts.seed || 0) >>> 0 : 0;
    return {
      s: 0,
      d: 0,
      v: 0,
      h: 0,
      t: 0,
      track: id,
      shows: shows.map(([z, type, side, msg]) => ({ z, type, side, msg })),
      golden: (runSeed || seed) % 13 === 7,
      car: Number.isInteger(opts.car) && garage[opts.car] ? opts.car : 0,
      modifier,
      nw: pnw ? northwest(runSeed, modifier) : null,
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
      scrub: 0,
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
      armed: 0,
      roll: 0,
      flipping: false,
      lean: 0,
      balanced: false,
      stuntLock: 0,
      rebound: 0,
      tricks: 0,

      rivals: drivers.map(({ name, style }, i) => ({
        style,
        move: "grid",
        hold: 0,
        defendAfter: 0,
        counter: 0,
        ready: 0,
        burst: 0,
        limit: Infinity,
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
    s: pnw ? 4040 : vegas ? 5770 : canyon ? 4610 : 4100,
    d: pnw ? 10.5 : vegas ? 8.7 : canyon ? 8.5 : 12,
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
    const heading =
      a.route && a.route === b.route
        ? roadYaw(a, (a.s + b.s) * 0.5)
        : yaw((a.s + b.s) * 0.5);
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
        roadYaw(car) -
        heading +
        (car === g ? bodyAngle(g) : -(car.parkAngle || 0));
      const u = abs(cos(angle)),
        v = abs(sin(angle));
      const halfWidth = car.boulder
        ? 1.3
        : car === g && g.effect === "flip" && g.spin
          ? 1.91
          : 1.11;
      const halfLength = car.boulder
        ? 1
        : car.truck
          ? 3
          : car.van
            ? 2.66
            : car === g
              ? (garage[g.car].halfLength ?? 2.41)
              : 2.41;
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
      const fork = forkAt(z);
      outside = max(
        outside,
        side * x(z) + width(z) + 6 + across + (fork?.side === side ? 23 : 0),
      );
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
  function room(car, side) {
    if (!car.route) return width(car.s) + 1.35 - side * car.d;
    const { mid, clear } = bounds(branch(car.route, car.s));
    return max(0, clear - side * (car.d - mid));
  }
  function separate(g, crash) {
    const cars = [g, ...g.traffic, ...g.rivals];
    for (const a of cars) {
      if (a.route) continue;
      const limit = width(a.s) + (a === g ? 2.4 : a.v < 0 ? 2.2 : 1.35);
      a.d = clamp(a.d, -limit, limit);
    }
    if (cars.some((a) => abs(a.s - patrol.s) < 8)) cars.push(patrol);
    for (const rock of rocks)
      if (cars.some((a) => abs(a.s - rock.s) < 8)) cars.push(rock);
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
          if (a.fixed && b.fixed) continue;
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
              front.ai
                ? 65 * (hard ? 1.05 : 1.08)
                : front === g
                  ? (garage[g.car].boostSpeed ?? 81.25)
                  : 69,
              front.v + impulse,
            );
            rear.v = max(0, front.v - min(2, closing * 0.09));
          }
          if (other?.boulder) {
            crash(g.v > 35 ? "flip" : "scrape", 0);
          } else if (other) {
            clearWake(g);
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
              // Keep the horizontal collision hull active throughout the launch.
              if (
                front.ai &&
                rear === g &&
                !lateral &&
                !g.spin &&
                !g.flight &&
                closing > 18 &&
                (g.nitro || g.mini || closing > 29)
              ) {
                front.launch = 1;
                front.kick = clamp(closing * 0.33, 6, 10);
                front.push = side * min(7, closing * 0.2);
                g.events.push(["Rival airborne!"]);
              }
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
            // A narrow shoulder may have no room on the near side of a
            // rock. Slide toward the open lane, even during crash immunity.
            const sign = across < 0 ? -1 : 1;
            if (a.boulder || b.boulder) {
              const rock = a.boulder ? a : b;
              const car = rock === a ? b : a;
              const sideOfRock = rock === a ? sign : -sign;
              if (room(car, sideOfRock) < side + 0.016) {
                const open = -Math.sign(rock.d);
                car.d +=
                  open *
                  (side +
                    0.016 +
                    (2 * abs(across)) / cos(yaw((a.s + b.s) * 0.5)));
                car.push = open * 2;
                continue;
              }
            }
            const distance = (side + 0.016) * sign;
            const roomA = room(a, -sign),
              roomB = room(b, sign);
            if ((a.route || b.route) && roomA + roomB < abs(distance)) {
              rear.s -= end + 0.02;
              rear.v = min(rear.v, front.v);
              continue;
            }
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
            if (
              pnw &&
              front.beforeLift &&
              (front.wait || front.s + gap * 0.28 > lift - 3) &&
              bridgeState(g).raised
            ) {
              rear.s -= gap;
              front.v = 0;
              rear.v = 0;
            } else {
              rear.s -= gap * 0.72;
              front.s += gap * 0.28;
            }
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
    const placed = [patrol, ...parking, ...rocks];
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
  // Sample the field before anyone moves. IDs keep the replay state acyclic.
  const draftReady = 0.62;
  function clearWake(a) {
    a.draft = a.sling = a.wake = a.grace = 0;
    a.tow = null;
    a.passUntil = 0;
  }
  function airborneOrStopped(a) {
    return (
      a.v < 24 || a.spin || a.flight || a.h > 0.2 || a.finish || a.wait || a.off
    );
  }
  function slipstream(g, a, cars, turn, drive) {
    if (!drive || airborneOrStopped(a) || a.slide) {
      clearWake(a);
      return;
    }
    if (a.sling > 0) {
      a.sling--;
      return;
    }
    let leader,
      nearest = 44;
    for (const b of cars) {
      if (a === b || a.route?.kind !== b.route?.kind || airborneOrStopped(b))
        continue;
      const distance = b.s - a.s;
      if (distance < 5 || distance >= nearest || abs(b.d - a.d) > 1.95)
        continue;
      leader = b;
      nearest = distance;
    }
    const prior =
      a.tow === -1
        ? g
        : a.tow == null
          ? null
          : g.rivals.find((b) => b.i === a.tow);
    if (
      prior &&
      (prior.route?.kind !== a.route?.kind || airborneOrStopped(prior))
    )
      clearWake(a);
    const gap = prior ? prior.s - a.s : 0;
    const offset = prior ? a.d - prior.d : 0;
    if (
      prior &&
      a.grace > 0 &&
      gap > 2 &&
      gap < 44 &&
      !airborneOrStopped(prior) &&
      prior.route?.kind === a.route?.kind &&
      abs(offset) > 1.6 &&
      turn * offset > 0.18 &&
      a.draft >= draftReady
    ) {
      a.sling = Math.round(a === g ? 84 + 42 * a.draft : 48 + 36 * a.draft);
      a.slingDuration = a.sling;
      a.draft = a.wake = a.grace = 0;
      if (a === g) {
        g.passUntil = g.t + 210;
        g.passId = a.tow;
        g.events.push(["Slingshot!"]);
      }
      return;
    }
    if (!leader) {
      a.grace = max(0, (a.grace || 0) - 1);
      a.wake = 0;
      if (!a.grace) a.draft = 0;
      return;
    }
    const alignment = 1 - hill(abs(a.d - leader.d), 0.6, 1.95);
    const flow =
      alignment *
      (1 - hill(nearest, 16, 44)) *
      hill(min(a.v, leader.v), 24, 45);
    const id = leader === g ? -1 : leader.i;
    if (a.tow !== id) {
      a.draft = 0;
    }
    a.tow = id;
    a.grace = 14;
    a.wake = flow;
    const wasReady = a.draft >= draftReady;
    a.draft = clamp((a.draft || 0) + flow / (a === g ? 43 : 66), 0, 1);
    if (a === g && !wasReady && a.draft >= draftReady)
      g.events.push(["Draft ready"]);
  }
  function towForce(a) {
    return a.sling > 0
      ? min(1, a.sling / 22) * (a.ai ? 2.1 : 2.6)
      : (a.wake || 0) * (0.28 + 0.72 * (a.draft || 0));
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
      if (car.launch) {
        const age = car.launch++ / 60;
        car.lift = max(0, age * (car.kick - 9.81 * age));
        if (!car.lift) car.launch = 0;
      }
      if (pnw) car.beforeLift = car.s <= lift - 3;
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
      g.d = g.route
        ? branch(g.route, g.s).center
        : clamp(g.d, -width(g.s) + 1, width(g.s) - 1);
      g.turn = 0;
      g.push = 0;
      g.v = max(g.v, 13);
      emit("Recovered");
    }

    g.time -= dt;
    for (const k of ["immune", "spin", "lock", "slip", "mini"])
      g[k] = max(0, g[k] - dt);
    const steer = (((bits >> 5) - 8) / 8) * (1 - hill(g.rebound, 0, 15)),
      gas = bits & 1,
      brake = bits & 2;
    if (g.rebound) g.rebound--;
    // Bit 4 marks automatic gas so tapping the pedal still works on touch.
    if (
      (bits & 17) === 1 &&
      (g.prev & 17) !== 1 &&
      !g.flight &&
      !g.spin &&
      !brake
    ) {
      if (g.t - g.lastGas < 17 && !g.lock) {
        g.mini = 0.55;
        g.armed = g.t + 52;
        g.lock = 2;
        emit("Wheelie!");
      }
      g.lastGas = g.t;
    }
    g.prev = bits;
    const climate = hard ? weather(g) : null;
    const grade = g.route
      ? (roadY(g, g.s + 8) - roadY(g)) / 8
      : hard
        ? (driveElevation(g.s + 8) - driveElevation(g.s)) / 8
        : 0;
    const grip =
      pnw || vegas
        ? climate.grip
        : climate?.snow
          ? 0.75
          : climate?.dust
            ? 0.92
            : 1;
    const w = width(g.s),
      edge = abs(g.d) - w;
    const entry = forkAt(g.s);
    if (
      !g.route &&
      entry &&
      g.gate === entry.gate &&
      g.usedRoute !== entry.index &&
      g.s < entry.start + 58 &&
      g.d * entry.side >= w + 0.65 &&
      !g.spin &&
      !g.flight
    ) {
      enterFork(g, entry);
      emit(entry.name);
    }
    const cut = g.route;
    const lane = cut && branch(cut, g.s);
    if (pnw) g.nw.route = cut?.side || 0;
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
    const racers = [g, ...g.rivals];
    slipstream(g, g, racers, steer || g.turn, gas && !brake);
    for (const a of g.rivals)
      slipstream(g, a, racers, a.line - a.d, a.s > launchEnd(a.i));
    // Drag savings rise with speed squared, up to highway pace.
    const tow = towForce(g) * min(1, (g.v / 60) ** 2);
    // Let the car carry its earned speed as the wake falls away.
    g.towCap = max(
      tow * 5.6,
      (g.towCap || 0) - (g.spin || brake ? 14 : 5) * dt,
    );
    const spiral = canyon && g.s >= bridgeStart && g.s < bridgeEnd;
    const curve =
      (roadYaw(g, g.s + 12) - roadYaw(g)) / 12 + (spiral ? 0.011 : 0);
    const assist =
      opts.assist === "strong" ? 0.4 : opts.assist === "off" ? 1 : 0.77;
    // Ease into steering and let it unwind a little longer on release.
    const response = g.slip ? 0.045 : steer ? 0.18 : 0.16;
    g.turn += (steer - g.turn) * response * (spec.response ?? 1) * grip;
    // Shift weight onto the outside tires, then unwind on pavement to score.
    const balance =
      g.slide && !g.off && g.v > 32 && abs(g.turn) > 0.69 && g.t > g.stuntLock;
    const tilt = balance ? Math.sign(g.turn) : 0;
    g.lean += clamp(tilt - g.lean, -0.074, 0.074);
    if (abs(g.lean) > 0.92 && !g.balanced) {
      g.balanced = true;
      emit("Two wheels!");
    }
    if (g.off || g.flight || g.spin) g.balanced = false;
    if (g.balanced && abs(g.lean) < 0.05) {
      g.balanced = false;
      g.tricks++;
      g.stuntLock = g.t + 120;
      g.boost += 16;
      emit("Balanced! +16 boost");
    }
    // Tire scrub grows with sustained steering angle and speed. Use the
    // filtered wheel angle so taps and ordinary corrections stay free.
    const lock = hill(abs(g.turn), 0.53, 1);
    g.scrub =
      g.flight || g.spin
        ? 0
        : (lock ** 1.5 *
            (spec.scrubFactor ?? 1) *
            hill(g.v, 18, 52) *
            (g.v / 60) ** 2 *
            (g.slide ? 8 : 13)) /
          grip;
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
      else if (acc > 0) acc += tow * 4.2;
      if (g.slide) acc -= 3;
      acc -= g.scrub;
      if (cut) acc -= (1 - cut.traction) * 7;
      if (g.off) acc -= g.v * 0.16 + 1;
      if (opts.brake && g.s > 11285 && g.s < 11480 && g.v > 42) acc = -20;
      g.v = clamp(
        g.v + acc * dt,
        0,
        g.nitro || g.mini
          ? (spec.boostSpeed ?? 81.25)
          : max(
              min(
                spec.boostSpeed ?? 81.25,
                g.towCap +
                  (pnw
                    ? min(
                        spec.speed + clamp(-grade * 48, 0, 3.25),
                        // Keep the approach speed through Seattle. Rain affects grip.
                        ([53, 60, 51, 59, 60, 60][segment(g.s)] * spec.speed) /
                          65,
                      ) *
                      (1 - climate.fog * 0.045) *
                      (g.nw.vista > g.t ? 1.02 : 1)
                    : vegas
                      ? min(
                          spec.speed + clamp(-grade * 48, 0, 3.25),
                          g.s < 370
                            ? 36
                            : g.s > 5850
                              ? 46
                              : spec.speed + clamp(-grade * 48, 0, 3.25),
                        ) *
                        (1 - climate.intensity * (climate.rain ? 0.02 : 0.03))
                      : spec.speed + clamp(-grade * 48, 0, 3.25)),
              ),
              g.v - 14 * dt,
            ),
      );
      const pull =
        steer || opts.assist === "off"
          ? 0
          : ((cut ? lane.center : round(g.d / 3.7) * 3.7) - g.d) *
            (opts.assist === "strong" ? 2 : 0.55);
      g.d +=
        dt *
        min(1, g.v / 10) *
        (g.turn *
          spec.handling *
          // Extra lock builds progressively, preserving fine corrections.
          (pnw ? 1 + 0.24 * abs(g.turn) : 1) *
          (g.slide ? 12 : 9.3) *
          (g.off ? 0.7 : 1) *
          grip *
          (cut ? cut.traction : 1) +
          pull -
          curve * g.v * g.v * 0.32 * assist * (g.slide ? 0.36 : 1));
    }
    advance(g, g, dt, crash);
    function crash(
      type,
      f,
      vehicle = false,
      energy = type === "flip" ? 1 : 0.39,
      side = -f || Math.sign(g.turn) || 1,
    ) {
      if (g.immune || g.h > 1) return;
      clearWake(g);
      g.armed = 0;
      g.mini = 0;
      g.flipping = false;
      g.roll = 0;
      g.lean = 0;
      g.balanced = false;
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
    if (pnw && g.s >= 3400 && g.s <= 4600 && !cut && abs(g.d) > w + 1.45) {
      crash("scrape", -side);
      g.d = side * (w + 0.95);
      g.push = -side * 4;
    }
    if (
      !cut &&
      rockFace(g.s, side) &&
      abs(g.d) > width(g.s) + rockOffset - 1.15
    ) {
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
      const side = Math.sign(g.d);
      const bounce = !g.immune && g.h < 1 && g.v > 20;
      crash(g.v > 45 && abs(g.turn) > 0.6 ? "flip" : "scrape", -side);
      if (bounce) {
        g.push = -side * clamp(g.v * 0.28, 6, 14);
        g.rebound = 24;
        g.turn = -side * 0.36;
      }
      g.d = Math.sign(g.d) * (w + 0.55);
    }
    // Ballistic motion in world height, with the moving road as the landing surface.
    if (pnw && old < 2820 && g.s >= 2820) emit("Bridge out • 72 mph");
    const slope = cut
      ? (roadY(g, g.s + 2) - roadY(g, g.s - 2)) / 4
      : slopeAt(g.s);
    if (
      !g.flight &&
      (!g.spin || (crossing && old < crossing[0] && g.s >= crossing[0]))
    ) {
      const lip = cut
        ? cut.jump && old < cut.start + 205 && g.s >= cut.start + 205
        : jumps.find((z) => old < z && g.s >= z);
      const rise = (roadY(g, old) - roadY(g, old - 5)) / 5;
      const crest = (rise - slope) * g.v;
      if (crossing && lip === crossing[0] && g.v < (pnw ? 32 : 40)) {
        crash("flip", 0);
        g.s = crossing[1] + 2;
        g.h = 0;
        g.flight = 0;
        g.vertical = 0;
        emit("Splash!");
      } else if ((lip && g.v > 31) || crest > 5.2) {
        g.flight = 1;
        g.vertical =
          lip === 7260
            ? g.v * 0.148
            : max(
                g.v * rise,
                g.v * (cut ? slope : slopeAt(g.s + 4)) + g.v * 0.092,
              );
        g.flipping = !!lip && g.t <= g.armed && g.v >= 38 && !g.spin;
        g.armed = 0;
        g.lean = 0;
        g.balanced = false;
        if (g.flipping) {
          g.vertical = max(g.vertical, g.v * slope + 8.4);
          g.mini = 0;
        }
        g.airDrift = g.turn * 4.6;
        g.bank = g.turn * 0.12;
        emit(g.flipping ? "Backflip!" : "Air time!");
      }
    }
    if (g.flight) {
      g.air += dt;
      if (g.flipping) g.roll = min(1, g.flight / 64);
      g.h += roadY(g, old) - roadY(g) + g.vertical * dt - 4.905 * dt * dt;
      g.vertical -= 9.81 * dt;
      g.pitch = clamp(Math.atan2(g.vertical, max(15, g.v)), -0.27, 0.27);
      if (g.h <= 0 || g.flight > 165) {
        const impact = max(0, slope * g.v - g.vertical);
        const rollover = g.effect === "flip" && g.immune > 0;
        const clean =
          !rollover &&
          (!g.flipping || g.roll === 1) &&
          !g.spin &&
          abs(g.bank) < 0.225 &&
          (cut
            ? abs(g.d - branch(cut, g.s).center) < lane.half - 1.2
            : abs(g.d) < width(g.s) - 0.25) &&
          impact < 12.5;
        g.flight = 0;
        g.h = 0;
        g.vertical = 0;
        g.pitch = 0;
        g.compression = clamp(impact / 9, 0.25, 1);
        if (clean) {
          g.boost += g.flipping ? 36 : 12;
          if (g.flipping) g.tricks++;
          g.landings++;
          emit(g.flipping ? "Backflip landed! +36 boost" : "Clean landing!");
        } else if (!rollover) {
          g.slip = 0.53;
          g.push = clamp(g.bank * 16, -6, 6);
          g.v *= 0.89;
          emit("Hard landing!");
        }
        g.flipping = false;
        g.roll = 0;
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
        }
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
    if (pnw) pnwStep(g, old, emit);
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
      if (pnw) {
        const truck = (j === 1 && i % 4 === 1) || (j === 4 && i % 6 === 0),
          bus = (j === 2 || j === 5) && i % 7 === 3;
        const oncoming = j === 3 && i % 5 === 1;
        const frac = oncoming ? -0.5 : ((lane + 0.5) / n) * 2 - 1;
        if (z < total - 80 && abs(z - 5300) > 130 && abs(z - lift) > 65)
          g.traffic.push({
            s: z,
            i,
            d: frac * width(z),
            frac,
            v: oncoming ? -23 : truck || bus ? 24 : 28 + (i % 10),
            truck,
            bus,
            van: !truck && !bus && i % 5 === 0,
            taxi: j === 5 && i % 7 === 0,
          });
        g.next += [92, 80, 57, 92, 69, 48][j];
        continue;
      }
      if (vegas) {
        const city = z > 5350,
          convoy = z >= 5520 && z < 5660,
          taxi = !convoy && city && i % 4 === 0,
          bus = !convoy && city && i % 5 === 1,
          limo = convoy || (city && i % 5 === 2 && !taxi);
        const truck =
          bus ||
          limo ||
          (!city && z > 500 && (i % 5 === 1 || (j === 1 && i % 3 === 0)));
        const delivery = z < 360 && i === 1;
        const frac = convoy
          ? -0.72
          : delivery
            ? 0.52
            : ((lane + 0.5) / n) * 2 - 1;
        if (z < total - 45)
          g.traffic.push({
            s: convoy ? 5550 + (z - 5520) * 0.44 : z,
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
      const target = pnw
        ? clamp(
            a.frac * width(a.s) +
              (a.logger || a.v < 0 ? 0 : 1.65 * sin(g.t / 96 + a.i * 4)),
            1.25 - width(a.s),
            width(a.s) - 1.25,
          )
        : canyon
          ? a.v < 0
            ? -1.8
            : a.frac * width(a.s) +
              (a.truck || a.s > 5300 ? 0 : 1.9 * sin(g.t / 90 + a.i * 13))
          : a.frac * width(a.s) + (a.i % 7 === 2 ? 1.7 * sin(a.s / 70) : 0);
      a.d += clamp(target - a.d, -1.55 * dt, 1.55 * dt);
      if (a.truck && abs(a.d - g.d) < 1.6 && a.s - g.s > 6 && a.s - g.s < 27)
        g.boost += dt * 9;
    }
    const field = [g, ...g.rivals, ...g.traffic];
    for (const a of g.rivals) {
      const gap = g.s - a.s;
      const factor =
        g.s > total - 600 || g.spin
          ? 1
          : 1 + clamp(gap / 150, -1, 1) * (hard ? 0.03 : 0.06);
      const top =
        (59.35 - a.i * 0.54 + 2 * sin(a.s / 160 + a.i)) *
        factor *
        (hard ? 1.03 * (0.78 + 0.22 * grip) : 1);

      // Match the track's launch curve with individual throttle response,
      // then blend each driver back into normal racing at their own pace.
      const blend = hill(a.s, launchEnd(a.i), launchEnd(a.i) + 155);
      const throttle = 0.93 + ((a.i * 7) % 11) * 0.014;
      const launchTop = 61 + ((a.i * 7) % 9) * 0.45;
      const p = drivers[a.i];
      // Fight back from a parallel lane even when no lane change is needed.
      const alongside =
        gap > -5 &&
        gap < 20 &&
        abs(g.d - a.d) < 5.4 &&
        abs(g.d - a.d) > 2.3 &&
        !g.spin;
      // Spend a short burst to win a contested opening. Cooldown runs on
      // simulation ticks, independent of frame rate or the player's rank.
      if (
        blend === 1 &&
        g.t >= a.ready &&
        a.v > 35 &&
        !a.wait &&
        (a.move === "pass" || alongside) &&
        field.some(
          (b) =>
            (b === g || b.ai) &&
            b !== a &&
            b.s - a.s > -3 &&
            b.s - a.s < 19 &&
            abs(b.d - a.d) > 2.4 &&
            abs(b.d - a.d) < 5.8 &&
            abs(b.v - a.v) < 6,
        )
      ) {
        a.burst = g.t + Math.round(70 + 50 * p.attack);
        a.ready = g.t + Math.round(580 - 130 * p.attack);
      }
      const surge = g.t < a.burst ? 3.2 : 0;
      const urge =
        g.t < a.counter
          ? p.response * 4
          : alongside
            ? p.attack * 3.5
            : a.move === "pass"
              ? p.attack * 2
              : 0;
      if (!blend) launchLine(a, field);
      else {
        if (a.passed && gap > 1 && gap < 9 && !a.responded) {
          a.counter = g.t + 210;
          a.responded = true;
        }
        if (gap < -8) a.responded = false;
        if (a.move === "grid" || (g.t + a.i * 3) % 8 === 0)
          planMove(g, a, field, top + (urge + towForce(a) * 2) * blend);
      }
      const sprint = hill(a.s, total - 850, total - 300) * p.kick * 3;

      let desired =
        vegas && a.s < 370
          ? min(41 + a.i * 0.27, top)
          : top + (launchTop - top) * (1 - blend);
      desired = min(
        a.limit,
        desired + blend * (sprint + urge + surge + 2 * towForce(a)),
      );
      const launchAccel = (10.8 + (hard ? 7.8 : 0) - a.v * 0.119) * throttle;
      const accel = launchAccel * (1 - blend) + (8 + a.i * 0.25) * blend;
      a.v = clamp(
        a.v + clamp(desired - a.v, -15 * dt, accel * dt),
        0,
        65 * (hard ? 1.05 : 1.08),
      );

      const fork = rivalFork(g, a, field);
      const target = a.route
        ? bounds(branch(a.route, a.s + 13)).mid
        : fork
          ? fork.side * (width(a.s) + (a.s < fork.start ? -0.55 : 1.8))
          : clamp(a.line, 1 - width(a.s), width(a.s) - 1);
      const step =
        (fork
          ? 5.6
          : 2.7 + (a.move === "apex" ? 0 : 0.9 + 2 * p.attack) * blend) *
        dt *
        min(1, a.v / 12);
      a.d += clamp(target - a.d, -step, step);
      advance(g, a, dt);
    }
    if (pnw) liftQueue(g, field);
    if (gas && !g.wait && !brake && !g.spin && !g.flight && g.s - old < 0.055)
      g.stuck++;
    else g.stuck = 0;
    if (g.stuck >= 75) {
      g.d = g.route ? branch(g.route, g.s).center : 0;
      g.v = 12;
      g.turn = 0;
      g.stuck = 0;
      g.immune = 1;
      g.push = 0;
      emit("Recovered");
    }
    showStep(g, field, crash, emit);
    separate(g, crash);
    for (const a of field)
      if (a.route) {
        const { mid, clear } = bounds(branch(a.route, a.s));
        a.d = clamp(a.d, mid - clear, mid + clear);
      }
    for (const a of g.rivals) if (a.s >= total && !a.finish) a.finish = g.t;
    for (const a of [...g.traffic, ...g.rivals]) {
      const delta = a.s - g.s,
        dx = g.d - a.d,
        r = 2.22;
      if (g.passUntil >= g.t && a.ai && g.passId === a.i) {
        if (a.route?.kind !== g.route?.kind) g.passUntil = 0;
        else if (delta < -5) {
          g.passUntil = 0;
          g.boost += 15;
          g.slingPasses = (g.slingPasses || 0) + 1;
          emit("Slingshot pass!");
        }
      }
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
    live,
    crossing,
    overWater,
    camber,
    deckY,
    world,
    bridgeAngle,
    bridgeStart,
    bridgeEnd,
    id,
    parking,
    pnwTrack: pnw,
    seeded: pnw || vegas,
    coffee,
    lift,
    bridgeState,
    vegasTrack: vegas,
    rockFace,
    rockOffset,
    mountain,
    props,
    draftReady,
    rocks,
    version: pnw ? 9 : vegas ? 10 : canyon ? 11 : 13,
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
    routes,
    routeDriver,
    branch,
    bounds,
    forkAt,
    roadY,
    roadYaw,
    cuts,
    jumps,
    obstacles,
    clamp,
  };
}
const Rush = makeTrack("coast");
Rush.canyon = makeTrack("canyon");
Rush.pnw = makeTrack("pnw");
Rush.vegas = makeTrack("vegas");
if (typeof module !== "undefined") module.exports = Rush;

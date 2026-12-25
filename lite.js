import { buildShow } from "./living.js?v=rush4.10.0";
import { apron, forestSection } from "./forest.js?v=rush4.10.0";
import { roadsideParts } from "./roadside.js?v=rush4.10.0";
// Canvas renderer for browsers without a usable WebGL context.
// All race state, controls, collisions and scores still come from sim.js.

const { sin, cos, abs, floor, max, min } = Math;
const photos = {};
for (const id of [
  "pnw",
  "gorge",
  "rainier",
  "coast",
  "canyon",
  "finish",
  "memorial",
]) {
  const im = (photos[id] = new Image());
  im.src = id + ".webp";
}
const ink = "#1b142e";
let c;
function poly(color, ...p) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.fill();
}
function rect(color, ...p) {
  c.fillStyle = color;
  c.fillRect(...p);
}
function oval(color, X, Y, w, h) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(X, Y, w, h, 0, 0, 7);
  c.fill();
}
function gradient(top, bottom, ...stops) {
  const fill = c.createLinearGradient(0, top, 0, bottom);
  stops.forEach((s, i) => fill.addColorStop(i / (stops.length - 1), s));
  return fill;
}
const paints = [
  "#29cacf",
  "#ffb62b",
  "#c18aff",
  "#55c592",
  "#f85390",
  "#dbe4f5",
  "#7d95df",
  "#fe843c",
  "#42d3bb",
];
function vehicle(a, g, look) {
  const player = a === g,
    big = a.truck || a.van;
  const paint = player
    ? Rush.garage[g.car].color
    : a.fixed
      ? ink
      : paints[a.i % 9];
  oval("#1b112a9c", 0, 0, 1.13, 0.24);
  if (a.lift) c.translate(0, -a.lift);
  if (player) {
    c.translate(0, -g.h * 0.42);
    if (!g.opts.motion) {
      c.translate(
        0,
        -0.45 * abs(g.lean) - 0.38 * sin((Math.PI * g.mini) / 0.55),
      );
      c.rotate(-g.lean * 0.53);
      if (g.flipping) {
        c.translate(0, -0.72);
        c.rotate(g.roll * Math.PI * 2);
        c.translate(0, 0.72);
      }
    }
    c.scale(1, [1, 0.915, 1.1, 1.06, 0.82][g.car]);
    if (!g.opts.motion)
      c.rotate(
        (g.effect === "flip" ? g.spin * 4.19 * g.damageSide : g.bank) -
          g.turn * 0.047,
      );
  }
  for (const f of [-1, 1]) rect(ink, f * 0.84 - 0.135, -0.48, 0.27, 0.48);
  poly(
    gradient(-1.5, 0, "#ffebba", paint, paint, ink),
    -0.93,
    -0.12,
    -1,
    -0.73,
    -0.83,
    -0.98,
    -0.56,
    -1.42,
    0.56,
    -1.42,
    0.83,
    -0.98,
    1,
    -0.73,
    0.93,
    -0.12,
  );
  poly(
    gradient(-1.4, -0.91, "#51456b", ink),
    -0.73,
    -0.97,
    -0.51,
    -1.35,
    0.51,
    -1.35,
    0.73,
    -0.97,
  );
  if (player && g.car === 1) rect(ink, -1, -1.15, 2, 0.09);
  if (player && g.car === 3) {
    rect(ink, -0.77, -1.46, 1.54, 0.105);
    rect("#ff3349", -0.28, -1.38, 0.56, 0.024);
    rect(ink, -0.76, -0.79, 1.52, 0.104);
    rect("#ff2646", -0.76, -0.75, 1.52, 0.027);
  }
  if (player && g.car === 4) {
    for (let j = 0; j < 5; j++)
      rect(ink, -0.61, -1.12 + j * 0.048, 1.22, 0.035);
  }
  rect(ink, -0.81, -0.9, 1.62, 0.052);
  rect(ink, -0.82, -0.32, 1.64, 0.18);
  rect("#ffdca3", -0.2, -0.59, 0.4, 0.124);
  if (big) {
    const h = a.truck ? 2.93 : 2.04;
    rect(paint, -1, -h, 2, h - 0.38);
    rect("#cec4c9", -0.91, -h + 0.1, 1.82, h - 0.6);
    rect("#625563", -0.02, -h + 0.1, 0.04, h - 0.6);
  }
  for (const f of [-1, 1]) {
    c.save();
    c.scale(f, 1);
    if (player && g.car === 4) {
      for (const x of [0.414, 0.716]) {
        oval(ink, x, -0.731, 0.154, 0.154);
        oval(g.prev & 2 ? "#ffbc6b" : "#ff263a", x, -0.731, 0.11, 0.11);
        oval(ink, x, -0.731, 0.064, 0.064);
      }
    } else {
      poly(
        look !== a.v < 0
          ? "#fff4c3"
          : player && g.prev & 2
            ? "#ffad57"
            : "#ff1341",
        0.3,
        -0.75,
        0.94,
        -0.8,
        0.9,
        -0.62,
        0.58,
        -0.63,
      );
      rect("#ffede1", 0.52, -0.74, 0.36, 0.024);
    }
    if (player)
      for (const t of g.car === 4
        ? [0.105]
        : g.car === 3
          ? [0.65]
          : [0.56, 0.73]) {
        oval("#dad2cd", t, -0.21, 0.076, 0.076);
        oval(ink, t, -0.21, 0.057, 0.057);
      }
    c.restore();
  }
  if (player && g.damage > 0) {
    c.globalAlpha = g.damage;
    c.scale(g.damageSide, 1);
    for (let i = 0; i < 4; i++) {
      c.rotate(0.013);
      rect("#e7ded0", 0.41, -0.6 + i * 0.024, 0.46, 0.012);
    }
    if (g.damage > 0.3)
      for (let i = 0; i < 7; i++) {
        c.save();
        c.translate(0.32, -1.14);
        c.rotate(i * 0.89);
        rect("#dce5f2", 0, 0, 0.17, 0.009);
        c.restore();
      }
    c.globalAlpha = 1;
  }
  if (a.ai) {
    rect(ink, -1, -1.06, 2, 0.065);
    poly("#ffdd3b", -0.25, -2, 0.25, -2, 0, -1.83);
  }
}
export function render(g, view, look, intro, ghost) {
  const vegas = g.track === "vegas",
    canyon = g.track === "canyon",
    pnw = g.track === "pnw",
    R = pnw ? Rush.pnw : vegas ? Rush.vegas : canyon ? Rush.canyon : Rush;
  const { x, y, yaw, width, lanes, segment, gates, obstacles, cuts } = R;
  const climate = pnw || vegas || canyon ? R.weather(g) : {};
  if (!c) {
    // WebGL and 2D cannot share a canvas after context creation.
    const canvas = document.createElement("canvas");
    document.querySelector("canvas").replaceWith(canvas);
    c = canvas.getContext("2d");
  }
  const W = (720 * innerWidth) / innerHeight,
    C = W / 2;
  if (c.canvas.width !== innerWidth || c.canvas.height !== innerHeight) {
    c.canvas.width = innerWidth;
    c.canvas.height = innerHeight;
  }
  c.setTransform(innerHeight / 720, 0, 0, innerHeight / 720, 0, 0);
  const dir = look ? -1 : 1,
    s = g.s,
    tunnel = R.tunnelAt(s) || !!(g.route && R.branch(g.route, s).covered),
    sea = g.seg >= 6 && s < 11540;
  const high = view === 1 && !look && !g.route;
  const back = look || view === 2 ? 1 : high ? 12 : 7.16;
  const height = look || view === 2 ? 1.5 : high ? 5.9 : 2.75;
  const horizon = high ? 211 : 282,
    focal = min(680, W * 0.85);
  const cameraY = R.roadY(g),
    slope = (R.roadY(g, s + 15 * dir) - cameraY) / 15;
  const heading = Math.tan(R.roadYaw(g));
  const bend = R.bridgeAngle(s);
  function project(z) {
    const distance = (z - s) * dir,
      k = focal / max(0.3, distance + back);
    return [
      C +
        (x(z) -
          x(s) -
          heading * (z - s) -
          g.d +
          distance *
            R.clamp((R.bridgeAngle(z) - bend) * dir, -1.4, 1.4) *
            0.44) *
          k *
          dir,
      horizon + (height + cameraY + slope * distance - y(z)) * k,
      k,
    ];
  }
  rect(
    tunnel
      ? "#36213d"
      : gradient(
          0,
          horizon,
          climate.night || s > 10000 ? "#242253" : "#5253ad",
          "#f06b83",
          climate.night ? "#243254" : climate.dust ? "#bc754b" : "#ffcc80",
        ),
    0,
    0,
    W,
    720,
  );
  const photo = pnw
    ? s > 4750
      ? photos.rainier
      : s > 1050
        ? photos.gorge
        : photos.pnw
    : vegas
      ? photos.canyon
      : canyon
        ? s > 7030
          ? photos.finish
          : s > 6380
            ? photos.memorial
            : photos.canyon
        : photos.coast;
  if (
    !((vegas || pnw) && climate.night) &&
    photo.naturalWidth &&
    (!tunnel || (canyon && s > 7150))
  ) {
    const L = max(W, 1350);
    c.drawImage(
      photo,
      C - L * 0.5,
      horizon - L * (s > 6380 && canyon ? 0.366 : 0.26),
      L,
      L * 0.5,
    );
    if (climate.night && s < 6380) rect("#010929c5", 0, 0, W, 720);
    if (tunnel) {
      rect("#171324", 0, 0, W, 88);
      rect("#171324", 0, 0, W * 0.14, 720);
      rect("#171324", W * 0.86, 0, W * 0.14, 720);
    }
  } else if (!tunnel) {
    if (!climate.night)
      oval("#fff6ad", C - W * 0.2 - heading * 200, 146 + s * 0.008, 66, 66);
    for (let i = -30; i < W + 30; i += 20) {
      const h = 50 + 28 * sin(i * 0.018 + heading * 4) + 15 * sin(i * 0.034);
      rect("#724468", i, horizon - h, 21, h + 35);
    }
    if (sea) rect("#4896ae", 0, horizon, W, 720);
  }
  const objects = [],
    limit = climate.dust ? 260 : s > 9140 && s < 9380 ? 110 : 345;
  let far = project(s + limit * dir);
  for (let i = limit - 1; i >= -back + 0.3; i--) {
    const z = s + i * dir,
      p = project(z),
      [X, Y, k] = p,
      [A, B, t] = far,
      w = width(z),
      n = lanes(z),
      j = segment(z),
      u = floor(z);
    function strip(l, r, color) {
      const bank = abs(l) < 40 && abs(r) < 40 ? R.camber(z) * dir : 0;
      poly(
        color,
        A + l * t,
        B - 1 - l * t * bank,
        A + r * t,
        B - 1 - r * t * bank,
        X + r * k,
        Y - r * k * bank,
        X + l * k,
        Y - l * k * bank,
      );
    }
    const route = pnw
      ? R.routes.find((r) => z >= r.start - apron && z < r.end + apron)
      : R.forkAt(z);
    if (pnw && !tunnel) {
      const river = j === 0 || j === 3 || j === 5 || (z >= 4730 && z <= 5010);
      strip(-380, 380, j === 5 ? "#15223c" : "#344e41");
      if (river) strip(-380, -w, "#27607a");
    }
    if (!R.overWater(z)) {
      strip(
        -w - 3,
        w + 3,
        pnw
          ? "#596260"
          : climate.snow
            ? "#8896ac"
            : climate.night
              ? "#383439"
              : "#b07b56",
      );
      strip(-w, w, floor(u / 5) % 2 ? "#433d52" : "#403a50");
      for (const f of [-1, 1]) {
        strip(f * (w - 0.17), f * w, f === -dir ? "#ffca46" : "#fff1da");
        if (
          pnw
            ? route?.side !== f * dir
            : !cuts.some(([a, b, d]) => z > a && z < b && f === dir * d)
        )
          strip(
            f * (w + 2.5),
            f * (w + 2.8),
            u % 8 < 4 ? "#ea8240" : "#fff4d1",
          );
      }
      if (R.jumps.some((jump) => jump - u > 0 && jump - u <= 10 && u % 4 === 0))
        strip(-w, w, "#ffba27");
      if (u % 10 < 4)
        for (let lane = 1; lane < n; lane++) {
          const d = w * ((2 * lane) / n - 1);
          strip(d - 0.065, d + 0.065, "#efe9db");
        }
    } else strip(-w - 3, w + 3, "#358dae");
    if (route) {
      function crossSection(at) {
        if (!pnw) return R.branch(route, at);
        const { lane, inside, outside } = forestSection(R, route, at);
        lane.center = route.side * (inside + outside) * 0.5;
        lane.half = (outside - inside) * 0.5;
        return lane;
      }
      const a = crossSection(z),
        b = crossSection(z + dir);
      const cx = X + dir * a.center * k,
        cy = Y - a.height * k;
      const dx = A + dir * b.center * t,
        dy = B - b.height * t;
      function lane(l, r, h, color) {
        const taper = pnw ? b.half / a.half : 1;
        poly(
          color,
          dx + l * taper * t,
          dy - h * t - 1,
          dx + r * taper * t,
          dy - h * t - 1,
          cx + r * k,
          cy - h * k,
          cx + l * k,
          cy - h * k,
        );
      }
      const h = a.half,
        kind = route.kind,
        garage = kind === "garage",
        loose = kind !== "old" && route.traction < 0.9;
      const paint = garage ? "#69f1ff" : "#fcd577";
      if (pnw) {
        // Fill the bank between the elevated trail and the highway shoulder.
        const f = route.side * dir;
        const inner = Math.max(w, Math.abs(a.center) - a.half);
        const innerFar = Math.max(width(z + dir), Math.abs(b.center) - b.half);
        poly(
          kind === "old" ? "#515958" : "#425238",
          A + f * width(z + dir) * t,
          B - 1,
          A + f * innerFar * t,
          dy - 1,
          X + f * inner * k,
          cy,
          X + f * w * k,
          Y,
        );
        lane(f * h, f * (h + 0.55), -0.04, "#584f41");
      }
      lane(
        -h,
        h,
        0,
        loose
          ? kind === "lake"
            ? "#c39d6f"
            : kind === "fire"
              ? "#70513a"
              : "#845e43"
          : a.covered
            ? "#2a2839"
            : "#464953",
      );
      for (const side of [-1, 1]) {
        if (side !== route.side * dir && abs(a.center) < w + h + 2.3) continue;
        lane(side * (h - 0.16), side * h, 0.01, paint);
        const top = a.covered ? 6 : 0.78;
        poly(
          a.covered ? "#474155" : "#796f64",
          dx + side * b.half * t,
          dy,
          dx + side * b.half * t,
          dy - t * top,
          cx + side * h * k,
          cy - k * top,
          cx + side * h * k,
          cy,
        );
        lane(
          side * (h - 0.18),
          side * h,
          0.72,
          garage ? "#ff63ac" : u % 12 < 5 ? paint : "#999788",
        );
        if (a.covered && u % 12 < 4)
          lane(side * (h - 0.66), side * h, 5.5, paint);
      }
      if (a.obstacle) {
        const edge = a.obstacle * dir;
        lane(
          edge * h,
          edge * (h - a.inset),
          1.2,
          u % 4 < 2 ? "#ffbf49" : "#5a4733",
        );
      }
      if (a.covered) lane(-h, h, 6, "#1f202d");
      if (kind === "rail")
        for (const d of [1, 2.4]) lane(h + d, h + d + 0.14, 0.19, "#553723");
      if (pnw) {
        for (const side of [-1, 1]) {
          if (loose)
            lane(
              side * 0.64,
              side * 1.06,
              0.02,
              u % 7 < 2 ? "#503d31" : "#584235",
            );
          else lane(side * 0.06, side * 0.16, 0.02, "#d9ac52");
        }
      } else if (u % 10 < 4)
        lane(-0.07, 0.07, 0.03, loose ? "#b89469" : "#dfdecd");
      if (route.jump && z - route.start > 190 && z - route.start < 205)
        lane(-h, h, 0.05, u % 5 < 2 ? paint : "#3a3240");
      if (u % 24 === 0)
        objects.push([
          i,
          () => {
            const f = route.side * dir;
            c.save();
            c.translate(cx + f * k * (h + (pnw && loose ? 4 : 2)), cy);
            c.scale(f * k, k);
            if (kind === "fuel") {
              rect("#c41424", 0, -5, 14, 1);
              rect("#fef0c8", 1, -4, 1, 4);
              rect("#c51839", 2, -2, 1, 2);
            } else if (kind === "works") {
              rect("#f1ad29", 1, -15, 0.85, 15);
              rect("#ffac1f", -4, -15, 15, 0.7);
            } else if (garage) {
              rect("#251f3e", 1, -25, 14, 25);
              rect("#ff449c", 1, -24, 0.4, 23);
            } else if (kind === "fire" || kind === "timber") {
              const h = 16 + 2 * sin(u);
              rect("#534029", 2.2, -h, 0.6, h);
              for (let j = 0; j < 4; j++) {
                const y = -h + j * 2.4;
                poly(
                  j % 2 ? "#194637" : "#123a36",
                  2.5,
                  y,
                  0.6 - j,
                  y + 6,
                  4.4 + j,
                  y + 6,
                );
              }
              if (kind === "timber" && u % 48 === 0) {
                for (const [x, y] of [
                  [0, 0],
                  [0.7, 0],
                  [0.35, -0.57],
                ]) {
                  oval("#432a1f", x, y - 0.32, 0.36, 0.36);
                  oval("#c18852", x, y - 0.32, 0.275, 0.275);
                }
              }
            } else if (
              kind === "coastal" ||
              kind === "old" ||
              kind === "lake"
            ) {
              if (kind === "old") {
                rect("#232e30", -0.16, -3.65, 0.54, 0.7);
                rect("#ffe3a1", -0.1, -3.59, 0.42, 0.54);
              }
              rect("#413932", 0, -3, 0.2, 3);
              rect(paint, 0, -3, 0.68, 0.3);
            } else
              oval(
                kind === "ravine" ? "#584d4e" : "#a0684a",
                7,
                0,
                6,
                kind === "bore" ? 13 : 5,
              );
            c.restore();
          },
        ]);
    }
    if (u % 18 === 0)
      for (const f of [-1, 1])
        objects.push([
          i,
          () => {
            if (route?.side === f * dir) return;
            const px = X + f * k * (w + 5);
            if (tunnel) {
              rect("#ffbf68", X + f * w * k, Y - 5 * k, k, k * 0.3);
            } else if (pnw) {
              if (z >= 4730 && z < 5010) {
                rect("#417376", px - k, Y - 11 * k, k, 11 * k);
                rect(
                  "#47817d",
                  X - (w + 5) * k,
                  Y - 11 * k,
                  (w + 5) * 2 * k,
                  0.8 * k,
                );
              } else if (f < 0 && [0, 3, 5].includes(j)) return;
              else if (j === 2 || j === 5) {
                const h = 22 + 13 * sin(u),
                  l = px + (f < 0 ? -13 * k : 0);
                rect(
                  j === 5 ? "#162038" : "#526272",
                  l,
                  Y - h * k,
                  13 * k,
                  h * k,
                );
                for (let t = 3; t < h; t += 3)
                  rect(
                    j === 5 ? "#efb76a" : "#8eaabc",
                    l + k,
                    Y - t * k,
                    11 * k,
                    0.8 * k,
                  );
              } else if (z < 5020 || z > 5450) {
                const h = 15 + 6 * sin(u);
                rect("#52402b", px - 0.35 * k, Y - h * k, 0.7 * k, h * k);
                for (let v = 0; v < 4; v++)
                  poly(
                    v % 2 ? "#13534b" : "#193f33",
                    px,
                    Y - (h - v * 2) * k,
                    px - (v + 2) * k,
                    Y - (h - v * 2 - 6) * k,
                    px + (v + 2) * k,
                    Y - (h - v * 2 - 6) * k,
                  );
              }
            } else if (vegas) {
              if (u < 370 || u > 5550 || (u >= 4560 && u < 4830)) {
                const city = u > 370,
                  h = city ? 34 + 15 * sin(u) : 10;
                const neon = ["#fc3198", "#40ebff", "#ffbd42", "#b660ff"][
                  (u / 18 + (f > 0 ? 2 : 1)) % 4
                ];
                const edge = px + (f < 0 ? -13 * k : 0);
                rect(
                  city ? "#201535" : "#8c4633",
                  edge,
                  Y - h * k,
                  13 * k,
                  h * k,
                );
                for (let row = 4; row < h; row += 3)
                  rect(
                    city ? (row % 2 ? neon : "#ffc982") : "#243248",
                    edge,
                    Y - row * k,
                    13 * k,
                    k * 0.76,
                  );
                if (!city) {
                  rect("#4b3120", px, Y - 7 * k, k * 0.36, 7 * k);
                  oval("#416335", px, Y - 8 * k, 3 * k, 3 * k);
                }
                if (u > 6560 && f > 0) {
                  const time = g.opts.flash || g.opts.motion ? 0 : g.t / 90;
                  for (let n = -6; n <= 6; n++) {
                    const a = n * 0.19;
                    rect(
                      g.opts.softNeon
                        ? "#92558b"
                        : sin(time + n + u * 0.06) > 0
                          ? neon
                          : "#734dd5",
                      X + (11 * sin(a) - 1.2) * k,
                      Y - (5 + 11 * Math.cos(a)) * k,
                      2.6 * k,
                      1.98 * k,
                    );
                  }
                }
              } else {
                if (u % 54 === 0) {
                  rect("#58482a", px, Y - 4 * k, 0.39 * k, 4 * k);
                  oval("#727240", px, Y - 4 * k, 1.35 * k, k);
                }
                if (u === 3276 && f > 0)
                  rect("#ff401c", px, Y - 34 * k, 2 * k, 34 * k);
              }
            } else if (canyon) {
              const h = (0.74 + sin(u) * 0.27) * k;
              if (j < 2 && (j || f > 0))
                poly(
                  "#9a4e32",
                  px,
                  Y,
                  px + 4 * k * f,
                  Y - 12 * h,
                  px + 13 * k * f,
                  Y - 12 * h,
                  px + 16 * k * f,
                  Y,
                );
              if ((j === 2 || j >= 4) && u < 7140) {
                rect("#352b24", px - 0.15 * k, Y - 6 * h, 0.3 * k, 6 * h);
                for (let l = 0; l < 4; l++)
                  poly(
                    l % 2 ? "#132c2c" : "#244337",
                    px - (2 - l * 0.3) * k,
                    Y - (2 + l) * h,
                    px + (2 - l * 0.3) * k,
                    Y - (2 + l) * h,
                    px,
                    Y - (6 + l) * h,
                  );
              }
              if (j === 3) rect("#6c4e30", px, Y - 2 * h, k * 0.26, 2 * h);
            } else if (j < 2 || j === 3 || j === 7) {
              const h = (j === 0 ? 37 : 10) * (1 + 0.52 * sin(u));
              rect(
                "#754966",
                px + (f < 0 ? -11 * k : 0),
                Y - h * k,
                11 * k,
                h * k,
              );
              for (let v = 2; v < h; v += 3)
                rect(
                  "#ffb772",
                  px + (f < 0 ? -10 : 1) * k,
                  Y - v * k,
                  9 * k,
                  0.52 * k,
                );
            } else {
              rect("#46233e", px - 0.15 * k, Y - 8 * k, 0.3 * k, 8 * k);
              for (let m = 0; m < 6; m++)
                poly(
                  "#245452",
                  px,
                  Y - 8 * k,
                  px + cos(m) * 3 * k,
                  Y - (8 + sin(m) * 2) * k,
                  px + cos(m + 0.64) * 1.6 * k,
                  Y - (8 + sin(m + 0.64)) * k,
                );
            }
          },
        ]);
    far = p;
  }
  function add(z, d, fn, elevation = 0) {
    const i = (z - s) * dir;
    if (i < 0 || i > limit) return;
    const [X, Y, k] = project(z);
    objects.push([
      i,
      () => {
        c.save();
        c.translate(X + d * k * dir, Y - elevation * k);
        c.scale(k, k);
        fn();
        c.restore();
      },
    ]);
  }
  if (pnw) {
    const lift = R.bridgeState(g);
    if (lift.raised || lift.warning)
      add(R.lift, 0, () => {
        for (let i = -10; i < 10; i++)
          rect(
            i % 2 ? "white" : "#ff3022",
            i,
            lift.raised ? -1.3 : -7,
            1,
            0.45,
          );
      });
    for (const z of R.coffee)
      if (!g.nw.cups.includes(z))
        add(z, width(z) - 0.54, () => {
          rect("#ffc637", -0.8, -0.08, 1.6, 0.13);
          rect("#fff4d7", -0.44, -1.85, 0.88, 1.25);
          rect("#145348", -0.5, -1.99, 1, 0.32);
          c.fillStyle = "#ffd358";
          c.font = "1px Bar";
          c.fillText("+50", -0.66, -2.25);
        });
    add(165, -38, () => oval("#514d44", 0, 0, 16, 33));
    add(4200, 19, () => {
      for (let i = 0; i < 14; i++)
        rect(i % 2 ? "#d9faff" : "#a9deef", i * 0.6, -32, 0.66, 32);
    });
    add(6580, -43, () => {
      rect("#d6e2e3", -13, -4, 26, 4);
      rect("#266f79", -14, -2, 28, 0.8);
    });
    add(6880, -28, () => {
      rect("#d6e2e3", -1, -70, 2, 70);
      oval("#ffcd61", 0, -57, 9, 3);
    });
  }
  for (const a of [...g.rivals, ...g.traffic, ...R.parking, R.patrol])
    add(
      a.s,
      a.d,
      () => vehicle(a, g, look),
      R.roadY(a) - y(a.s) + R.camber(a.s) * a.d,
    );
  for (const { e, type, z, d, h, angle, yaw: heading, side, u } of R.live(g)) {
    add(
      z,
      d,
      () => {
        c.rotate(-angle * dir);
        if (type === "collapse") c.scale(max(0.01, u), 1);
        if (type === "flood") c.scale(side, 1);
        if (type === "fireworks" && !g.opts.flash && !g.opts.motion) {
          const pulse = 0.12 + abs(sin(g.t * 0.031));
          c.scale(pulse, pulse);
        }
        buildShow(
          type,
          g.golden || g.tricks >= 3,
          (shape, color, x, y, z, w, h, l, ry = 0, rz = 0) => {
            const a = heading + ry;
            const dx = (x * cos(a) + z * sin(a)) * dir;
            const size = abs(w * cos(a)) + abs(l * sin(a));
            const fill = "#" + color.toString(16).padStart(6, "0");
            c.save();
            c.translate(dx, -y);
            c.rotate(-rz * dir);
            if (shape === "round") oval(fill, 0, 0, size, h);
            else if (shape === "pine")
              poly(fill, -size, h / 2, 0, -h / 2, size, h / 2);
            else rect(fill, -size / 2, -h / 2, size, h);
            c.restore();
          },
        );
      },
      h + R.camber(z) * d,
    );
    if (type === "fans")
      add(z + 35, d, () => {
        rect(ink, -4, -6, 8, 2);
        c.fillStyle = e.won ? "#7fff89" : "#ffe465";
        c.textAlign = "center";
        c.font = "bold 1px sans-serif";
        c.fillText(e.won ? "CROWD +18" : "DRIFT HERE", 0, -4.7, 7);
      });
  }
  for (const a of g.debris)
    add(a.s, a.d, () =>
      a.type === "log"
        ? rect("#95512d", -1.65, -0.76, 3.3, 0.8)
        : oval(a.type === "rock" ? "#625249" : "#a77838", 0, -0.94, 0.82, 0.8),
    );
  for (const a of g.herd)
    add(a.s, a.d, () => {
      if (g.opts.cones) {
        rect("#ff5829", -0.5, -1, 1, 1);
        return;
      }
      oval("#905638", 0, -1, 0.95, 0.55);
      oval("#b98058", -a.side * 0.9, -1.42, 0.34, 0.38);
      for (const f of [-1, 1]) rect("#462d25", f * 0.57, -0.88, 0.15, 0.88);
    });
  if (ghost && !ghost.done && abs(ghost.s - s) > 7)
    add(
      ghost.s,
      ghost.d,
      () => {
        c.globalAlpha = 0.35;
        vehicle(ghost, ghost, look);
      },
      R.roadY(ghost) - y(ghost.s),
    );
  for (const p of R.props)
    if (!g.broken.has(p.id))
      add(p.s, p.d, () => {
        roadsideParts(p, (color, x, y, z, w, h, l, angle = 0, shape) => {
          c.save();
          c.translate(x, -y);
          c.rotate(-angle);
          const hex = "#" + color.toString(16).padStart(6, "0");
          if (shape === "cone")
            poly(hex, -w / 2, h / 2, 0, -h / 2, w / 2, h / 2);
          else rect(hex, -w / 2, -h / 2, w, h);
          c.restore();
        });
      });
  if (!g.opts.motion)
    for (const p of g.fragments)
      if (!p.spark || !g.opts.flash)
        add(p.s, p.d, () => {
          c.globalAlpha = Math.min(1, p.life * 3);
          c.translate(0, -p.h);
          c.rotate(p.angle);
          rect(
            p.spark ? "#ffcf56" : "#" + p.color.toString(16).padStart(6, "0"),
            -0.12,
            0,
            0.24,
            p.spark ? 0.04 : 0.145,
          );
        });
  for (const [z, d, type] of obstacles)
    if (type === "rock" || type === "water")
      add(z, d, () => {
        if (type === "water") oval("#79d2ee", 0, 0, 2, 0.3);
        else oval("#362938", 0, -0.65, 1.1, 0.9);
      });
  for (const [i, z] of gates.entries())
    add(z, 0, () => {
      const w = width(z) + 1;
      for (const f of [-1, 1]) rect(ink, f * w, -8, 0.25, 8);
      rect(ink, -w, -8, w * 2, 2.2);
      c.fillStyle = "#ffdf3c";
      c.textAlign = "center";
      c.font = "1.4px Race";
      c.fillText(
        i === 5
          ? "FINISH"
          : pnw || canyon || vegas
            ? "CP " + (i + 1) + "  +22 SEC"
            : "CHECKPOINT",
        0,
        -6.4,
        w * 1.9,
      );
    });
  objects.sort((a, b) => b[0] - a[0]).forEach((a) => a[1]());
  if (!look && view !== 2) {
    const k = focal / back;
    c.save();
    c.translate(C, horizon + height * k);
    c.scale(k, k);
    c.translate(0, -R.camber(s) * g.d);
    c.rotate(-Math.atan(R.camber(s)));
    vehicle(g, g, false);
    c.restore();
  }
}

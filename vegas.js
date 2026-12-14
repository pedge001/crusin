import * as T from "./engine.js?v=rush32";
// Geometry is batched per road chunk by the shared renderer. The arch uses
// continuous world coordinates, so its light ribbons cross chunk boundaries.
const newDie = new T.BoxGeometry(),
  led = new T.BoxGeometry(),
  brick = new T.BoxGeometry(),
  crowd = new T.SphereGeometry(0.5, 6, 5);
const sphere = new T.SphereGeometry(1, 12, 9),
  ring = new T.TorusGeometry(1, 0.038, 6, 48);
const uniforms = {
  clock: { value: 0 },
  glow: { value: 1 },
  night: { value: 0 },
};
function material(code) {
  return new T.ShaderMaterial({
    uniforms,
    vertexShader: `
 varying vec3 p,tint;
 void main(){
 p=(instanceMatrix*vec4(position,1.)).xyz;
 tint=instanceColor;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 varying vec3 p,tint;
 uniform float clock,glow,night;
 void main(){
 vec3 c;
 ${code}
 float fade=smoothstep(155.,420.,distance(p,cameraPosition));
 gl_FragColor=vec4(mix(c,mix(vec3(.78,.53,.35),vec3(.015,.01,.065),night),fade),1.);
 #include <colorspace_fragment>
 }`,
  });
}
export const vegasMaterials = new Map([
  [
    led,
    material(`
 float u=p.x*.24;
 float z=p.z*.108+clock;
 float wave=u+1.48*sin(z)+.66*sin(u*2.-z*.72);
 float band=sin(wave*3.14);
 float grid=sin(p.z*28.)*sin(p.x*28.);
 c=mix(vec3(.016,.005,.24),mix(vec3(1.,.008,.27),vec3(.004,.7,1.),.5+.5*cos(wave+z)),.52+.48*band);
 c+=vec3(.49,.38,.47)*pow(abs(cos(wave*3.14)),32.);
 c*=glow*(.87+.13*grid);
 `),
  ],
  [
    brick,
    material(`
 vec2 uv=vec2((p.x+p.z)*2.54,p.y*6.8);
 uv.x+=.5*mod(floor(uv.y),2.);
 vec2 grout=smoothstep(vec2(.01),vec2(.085),fract(uv));
 c=tint*(.53+.19*cos(dot(floor(uv),vec2(3.4,17.1)))+.18*grout.x*grout.y)*(1.-.7*night);
 `),
  ],
]);
export function vegasLights(g, dark) {
  uniforms.clock.value = g.opts.flash || g.opts.motion ? 0 : g.t / 90;
  uniforms.glow.value = g.opts.softNeon || g.opts.flash ? 0.55 : 1;
  uniforms.night.value = dark;
}
const shops = [
  "CITRUS & CO.",
  "REDWOOD BOOKS",
  "ORANGE GROVE",
  "STATE STREET",
  "BLOSSOM CAFÉ",
  "COPPER PRESS",
];
const casinos = [
  "STARDUST BAY",
  "LUCKY COMET",
  "VIOLET SKY",
  "SOLARIS",
  "MOONLIT PALMS",
  "THE VELVET",
  "ELECTRIC ROSE",
  "MIDNIGHT CLUB",
];
const colors = [0xff147a, 0x21f6ff, 0xffae28, 0xb655ff, 0xff3650, 0x44ffb8];
const ink = 0x100f26;
export function vegasBlock(tools) {
  const {
    s,
    X,
    Y,
    Z,
    w,
    part,
    box,
    light,
    sign,
    plant,
    palm,
    brush,
    stone,
    rock,
    tower,
    pole,
    slab,
  } = tools;
  const seed = Math.abs(Math.sin(s * 7.134)),
    index = Math.abs(s / 5);
  function people(f, y = 0) {
    if (tools.quiet) return;
    const groupSize = tools.mobile ? 2 : 4;
    for (let n = 0; n < groupSize; n++) {
      const r = Math.sin(index * 5 + n * 3 + f);
      const d = X + f * (w + 5.28 + 0.44 * r),
        z = Z + n * 0.95,
        h = 0.95 + r * 0.09;
      const shirt = colors[(index + n) % 6],
        skin = [0xc78660, 0xe7ad81, 0x965436][(index + n) % 3];
      const limb = (c, dx, height, a, b, l, angle = 0) =>
        part(crowd, c, d + dx, Y + y + height * h, z, a, b * h, l, 0, angle);
      limb(shirt, 0, 1.14, 0.54, 0.82, 0.39);
      limb(skin, 0, 1.66, 0.3, 0.38, 0.33);
      limb(n % 2 ? ink : 0x764327, 0, 1.78, 0.33, 0.2, 0.36);
      for (const k of [-1, 1]) {
        limb(ink, k * 0.135, 0.48, 0.19, 1, 0.24, -k * 0.07);
        const wave = (n === 1 || y > 0) && k === f;
        limb(
          shirt,
          k * 0.314,
          wave ? 1.55 : 1.15,
          0.15,
          0.68,
          0.18,
          k * (wave ? -0.48 : 0.25),
        );
        limb(skin, k * 0.406, wave ? 1.89 : 0.85, 0.13, 0.18, 0.14);
      }
    }
  }
  function post(f, h = 7) {
    const d = X + f * (w + 3.1);
    part(pole, ink, d, Y + h / 2, Z, 0.075, h, 0.075);
    box(ink, d - f * 0.88, Y + h, Z, 1.9, 0.09, 0.13);
    light(d - f * 1.72, Y + h - 0.075, Z, 0.78, 0.12, 0.4, 0xffebba);
  }
  if (s < 370) {
    for (const f of [-1, 1]) {
      slab(f * (w + 4.1), 0.035, 3.5, 0.17, 0xb5a28d);
      if (s % 15 === 0) {
        const n = (Math.abs(s / 15) + (f > 0 ? 3 : 0)) % 6,
          d = X + f * 15.5,
          h = 8.5 + seed * 3;
        part(
          brick,
          n % 2 ? 0xa54226 : 0x893c28,
          d,
          Y + h / 2 - 0.3,
          Z,
          12,
          h + 0.6,
          15.1,
        );
        box(0xf4d5a6, d, Y + h, Z, 12.6, 0.46, 15.1);
        box(0xd3aa76, d, Y + 4.5, Z, 12.4, 0.28, 15.1);
        for (let i = -2; i <= 2; i++) {
          box(0xe9c68a, d - f * 6.09, Y + 6.52, Z + i * 2.72, 0.24, 2.55, 1.82);
          box(0x212d36, d - f * 6.24, Y + 6.54, Z + i * 2.72, 0.15, 2.21, 1.52);
          box(0x2b3d46, d - f * 6.05, Y + 1.63, Z + i * 2.72, 0.16, 2.95, 2.5);
        }
        box(
          n % 2 ? 0x18534d : 0x9d322c,
          d - f * 6.77,
          Y + 3.23,
          Z,
          1.9,
          0.29,
          14.6,
          0,
          f * 0.28,
        );
        sign(
          s + 1,
          f * 9.1,
          4.05,
          6.8,
          1.32,
          shops[n],
          "#272831",
          "#ffdea0",
          -f * 0.99,
        );
        if (s % 30 === 0) people(f);
        const trunk = X + f * (w + 3.15);
        part(pole, 0x63452d, trunk, Y + 3.7, Z, 0.25, 7.7, 0.25);
        for (let q = 0; q < 10; q++) {
          const u = q * 2.4;
          part(
            stone,
            [0x365432, 0x56722f, 0x788a33][q % 3],
            trunk + Math.cos(u) * 3,
            Y + 8.7 + 2 * Math.sin(q * 4),
            Z + Math.sin(u) * 3,
            2.8,
            2.29,
            3.72,
            u,
          );
        }
      }
      if (s % 30 === 5) post(f, 5.4);
      if (s % 10 === 5)
        box(
          0xdec99d,
          X + f * 5.85,
          Y + 0.084,
          Z,
          3.88,
          0.036,
          0.088,
          -f * 0.32,
        );
      if (s === 200 && f < 0) {
        part(sphere, 0x40ac9b, X - 14, Y + 11, Z, 5, 5, 5);
        part(pole, 0xe2b867, X - 14, Y + 16, Z, 0.14, 4, 0.14);
        sign(
          s,
          -9,
          4,
          8,
          1.78,
          "CITRUS LIBRARY",
          "#334748",
          "#ffda83",
          -f * 0.82,
        );
      }
    }
    if (s === 65) sign(s, -6.6, 5.7, 5.5, 1.35, "STATE STREET");
    if (s === 125) {
      box(0x915330, X + 8, Y + 0.63, Z, 2, 1, 3);
      for (let k = 0; k < 24; k++)
        part(
          sphere,
          0xff8511,
          X + 7.3 + (k % 4) * 0.32,
          Y + 1.23,
          Z + Math.floor(k / 4) * 0.34,
          0.17,
          0.17,
          0.17,
        );
    }
    return;
  }
  if ([475, 640, 810].includes(s)) {
    box(0x9c9285, X, Y + 7, Z, 98, 1.3, 11, 0, 0, 0.046);
    for (const f of [-1, 1])
      part(pole, 0xab9f96, X + f * (w + 6), Y + 3, Z, 1.24, 9, 1.24);
    sign(
      s - 6,
      0,
      6.9,
      13,
      2.1,
      s === 475
        ? "I-10   •   WEST"
        : s === 640
          ? "I-215   •   NORTH"
          : "I-15   •   LAS VEGAS",
    );
  }
  if (s < 5550 && !(s >= 4560 && s < 4830)) {
    for (const f of [-1, 1]) {
      const d = X + f * (w + 6 + seed * 7);
      if (s % 10 === 0) plant(brush, d, Y - 0.2, Z, 1.25 + seed, 2.6);
      if (s % 35 === 0) {
        const hills = s < 1810 || (s >= 3500 && s < 4410);
        part(
          stone,
          hills ? 0x885f43 : 0xba794e,
          X + f * (hills ? 47 : 116),
          Y - 6,
          Z,
          hills ? 26 : 58,
          (hills ? 25 : 14) + 27 * seed,
          42,
          seed,
        );
      }
      if (s % 45 === 0 && s > 1450) {
        part(pole, 0x65412b, d, Y + 2, Z, 0.21, 4.3, 0.21);
        for (const k of [-1, 0, 1]) {
          part(
            pole,
            0x6b4e38,
            d + k * 0.78,
            Y + 3.16,
            Z,
            0.13,
            2.4,
            0.14,
            0,
            -k * 0.69,
          );
          part(rock, 0x6f7737, d + k * 1.48, Y + 4.12, Z, 0.77, 0.74, 0.77);
        }
      }
    }
    if (s > 1940 && s < 2190 && s % 15 === 0)
      for (let k = 0; k < 3; k++) {
        box(
          [0x94452b, 0x486060, 0xdfaa42][(index + k) % 3],
          X + 18 + k * 4,
          Y + 2,
          Z,
          3.7,
          3.6,
          14.5,
        );
        box(ink, X + 18 + k * 4, Y + 0.39, Z, 3.4, 0.6, 14.7);
      }
    if (s === 2570 || s === 5240 || s === 3760)
      sign(
        s,
        w + 4,
        4,
        7,
        2.1,
        s === 2570 ? "ZZYZX  ↗" : s === 5240 ? "STRIP   ↑" : "HALLORAN SUMMIT",
      );
    if (s === 3270) {
      box(ink, X + 16, Y + 20, Z, 3.8, 41, 3.4);
      for (let i = 0; i < 34; i++)
        light(
          X + 16,
          Y + i + 1,
          Z + 1.82,
          2.2,
          0.8,
          0.12,
          i > 26 ? 0xff9536 : 0xff271c,
        );
      sign(s - 2, 16, 38, 7, 4, "114°F", "#291020", "#ffeb70");
    }
    if (s > 4900 && s % 50 === 0)
      for (let k = 0; k < 4; k++)
        part(
          tower,
          0x302645,
          X + (k % 2 ? 1 : -1) * (55 + 19 * k),
          Y + 7,
          Z,
          18,
          21 + seed * 34,
          18,
        );
    if (s === 5380) {
      for (const f of [-1, 1]) box(ink, X + f * 6.7, Y + 4.4, Z, 0.5, 9, 0.5);
      sign(
        s,
        0,
        9,
        17,
        3.45,
        "✦  WELCOME TO LAS VEGAS  ✦",
        "#231138",
        "#ffca38",
      );
      for (const f of [-1, 1])
        light(X, Y + 9 + f * 1.88, Z, 17.3, 0.21, 0.32, 0xff248a);
    }
    return;
  }
  // A distinct skyline on each side of the street.
  for (const f of [-1, 1]) {
    const n = index + (f < 0 ? 9 : 0),
      c = colors[Math.floor(n / 4) % colors.length];
    const wall = w + 10;
    slab(f * (w + 6), 0.02, 8, 0.19, 0x39334b);
    if (s % 20 === 0) {
      const h = 24 + Math.abs(Math.sin(n * 53.3)) * 64;
      const d = X + f * (wall + 10);
      part(tower, 0x29233c, d, Y + h / 2 - 0.5, Z, 19, h + 2, 19.7);
      part(tower, 0x201d39, d + f * 22, Y + h * 0.5, Z - 10, 20, h * 1.45, 23);
      box(ink, X + f * (wall + 1), Y + 4.3, Z, 7, 9, 20);
      for (const u of [-1, 1]) {
        light(d - f * 9.62, Y + h * 0.5, Z + u * 9.6, 0.35, h, 0.42, c);
        light(d, Y + h + u * 0.6, Z, 19.6, 0.33, 20.1, c);
        light(X + f * (wall - 2.6), Y + 3.2 + u * 0.28, Z, 0.26, 0.18, 19.9, c);
      }
      for (let k = -3; k <= 3; k++) {
        light(
          X + f * (wall - 2.72),
          Y + 1.55,
          Z + 2.67 * k,
          0.18,
          2.4,
          1.7,
          k % 2 ? 0xffb36e : c,
        );
        light(
          X + f * (wall - 2.78),
          Y + 8.62,
          Z + 2.7 * k,
          0.19,
          0.33,
          0.52,
          0xffe18a,
        );
      }
      if (s % 40 === (f > 0 ? 0 : 20)) {
        const label = casinos[(Math.floor(n / 8) + 3) % casinos.length];
        sign(
          s - 2,
          f * (wall - 1.4),
          7.4,
          14,
          3.52,
          label,
          "#16082a",
          "#" + c.toString(16).padStart(6, "0"),
          -f * 0.82,
        );
      }
      if (s % 60 === 0 && s < 6590) {
        const u = X + f * (wall - 3.9);
        if ((s / 60 + (f > 0 ? 1 : 0)) % 3 === 0) {
          const angle = f * 0.38;
          part(newDie, 0xdc1246, u, Y + 16, Z, 6, 6, 1, 0, angle, 0, true);
          for (const [dx, dy] of [
            [0, 0],
            [-1.7, 1.7],
            [1.7, -1.7],
            [-1.7, -1.7],
            [1.7, 1.7],
          ])
            part(
              sphere,
              0xfff6c8,
              u + dx * Math.cos(angle) - dy * Math.sin(angle),
              Y + 16 + dx * Math.sin(angle) + dy * Math.cos(angle),
              Z + 0.57,
              0.54,
              0.54,
              0.15,
              0,
              0,
              0,
              true,
            );
        } else {
          part(ring, c, u, Y + 17, Z, 5, 5, 5, 0, 0, 0, true);
          for (let k = 0; k < 12; k++) {
            const a = (k * Math.PI) / 6;
            light(
              u + 4.45 * Math.cos(a),
              Y + 17 + 4.45 * Math.sin(a),
              Z + 0.2,
              0.38,
              0.38,
              0.38,
              0xffecb0,
            );
          }
          part(ring, 0xffce65, u, Y + 17, Z, 3.87, 3.87, 3.87, 0, 0, 0, true);
          sign(
            s - 1,
            f * (wall - 3.9),
            17,
            7,
            3,
            n % 2 ? "★ 777 ★" : "★ ACE ★",
            "#271032",
            "#fff2cc",
          );
        }
      }
    }
    if (s % 15 === 0) people(f);
    if (s % 30 === 10 && s < 6590) palm(X + f * (w + 5.8), Y, Z, 8 + 3 * seed);
    if (s % 25 === 0) post(f);
  }
  if (s === 4750) sign(s, -w - 5, 4, 8, 2.3, "NEVADA");
  if ([5740, 6050, 6350, 6530].includes(s)) {
    box(ink, X, Y + 6.95, Z, 48, 0.9, 4.5);
    for (let k = -1; k <= 1; k++)
      light(
        X,
        Y + 7 + k * 0.3,
        Z + 2.32,
        42,
        0.136,
        0.11,
        k ? 0xff3c9c : 0x58edff,
      );
    for (const f of [-1, 1]) {
      box(ink, X + f * (w + 4), Y + 3.7, Z, 0.68, 7.6, 2.7);
      people(f, 7.4);
    }
  }
  if (s >= 6570 && s <= 7000) {
    for (let k = -4; k <= 4; k++) {
      const a = k * 0.27;
      part(
        led,
        0xffffff,
        X + 11 * Math.sin(a),
        Y + 4.4 + 11 * Math.cos(a),
        Z,
        3.13,
        0.17,
        5.28,
        0,
        -a,
      );
    }
    for (const f of [-1, 1]) {
      light(
        X + f * 9.96,
        Y + 8.5,
        Z,
        0.27,
        0.28,
        5.3,
        f < 0 ? 0xff1baa : 0x19efff,
      );
      if (s % 15 === 0) {
        box(ink, X + f * 10, Y + 4.3, Z, 0.48, 9, 0.49);
        light(X + f * 9.7, Y + 4.3, Z, 0.18, 8.6, 0.18, 0xffd26c);
      }
    }
  }
}

import { vehicle, vehicleLighting } from "./vehicles.js?v=mobile3";
import * as T from "./engine.js";
const { x, y, width, yaw, lanes, segment, gates, posts, clamp } = Rush;
const { sin, cos, atan, PI, abs, floor } = Math;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(65, 1, 0.09, 650);
const canvas = document.querySelector("canvas");
const gl = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
// Avoid very large Retina drawing buffers exhausting the GPU.
let scale = 1;
gl.debug.onShaderError = () => {
  throw Error("Shader compilation failed");
};
function resize() {
  gl.setPixelRatio(
    Math.min(
      1.5,
      devicePixelRatio,
      Math.sqrt(3600000 / (innerWidth * innerHeight)),
    ) * scale,
  );
  gl.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
scene.fog = new T.Fog(0xffc598, 95, 405);
const sun = new T.DirectionalLight(0xffdeaf, 2.12);
sun.position.set(-120, 90, -60);
scene.add(new T.HemisphereLight(0xfff7ff, 0xbca0d3, 1.87), sun);
const sky = new T.Mesh(
  new T.SphereGeometry(540, 32, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { phase: { value: 0 } },
    vertexShader:
      "varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;uniform float phase;
void main(){
vec3 n=normalize(v);float h=max(n.y,0.);
vec3 top=mix(vec3(.19,.52,.88),vec3(.15,.08,.38),phase);
vec3 edge=mix(vec3(1.,.8,.57),vec3(1.,.36,.49),phase);
vec3 sky=mix(edge,top,smoothstep(.0,.53,h));
float r=distance(n,normalize(vec3(-.19,.27-phase*.265,-1.)));
sky+=vec3(1.,.51,.12)*.34*exp(-6.*r);
if(r<.075&& (h>.09||fract(h*120.)>.21))sky=vec3(1.,.97,.62);
gl_FragColor=vec4(sky,1.);}`,
  }),
);
scene.add(sky);
const cube = new T.BoxGeometry(),
  rock = new T.IcosahedronGeometry(1),
  pole = new T.CylinderGeometry(1, 1, 1, 9);
const matte = new T.MeshLambertMaterial({ flatShading: true }),
  lit = new T.MeshBasicMaterial();
const dummy = new T.Object3D(),
  color = new T.Color();
let batches;
function part(geo, c, X, Y, Z, w, h, l, ry = 0, rz = 0, rx = 0, glow = false) {
  dummy.position.set(X, Y, Z);
  dummy.scale.set(w, h, l);
  dummy.rotation.set(rx, ry, rz, "YXZ");
  dummy.updateMatrix();
  const k = (glow ? "L" : "M") + geo.id;
  const b = (batches[k] ??= { geo, glow, items: [] });
  b.items.push([dummy.matrix.clone(), c]);
}
function group(build) {
  batches = {};
  const root = new T.Group();
  build();
  for (const { geo, glow, items } of Object.values(batches)) {
    const mesh = new T.InstancedMesh(geo, glow ? lit : matte, items.length);
    items.forEach(([m, c], i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(c));
    });
    root.add(mesh);
  }
  return root;
}
function box(...args) {
  part(cube, ...args);
}
function light(X, Y, Z, w, h, l, c) {
  part(cube, c, X, Y, Z, w, h, l, 0, 0, 0, true);
}
const ink = 0x19182b;
const beams = group(() => {
  for (const f of [-1, 1])
    part(rock, 0xfbd69d, f * 1.12, 0.08, -8, 1.54, 0.022, 6.2, 0, 0, 0, true);
});
scene.add(beams);
const player = vehicle(0xf41e2d, "hero");
scene.add(player);
const palette = [
  0x27bcca, 0xffaf24, 0x9255d9, 0x37ae76, 0xf9568f, 0xe4e6f0, 0x47599e,
  0xff731a, 0x24ced4,
];
const drivers = palette.map((c, i) => vehicle(c, "rival", i % 3)),
  pool = {};
drivers.forEach((o) => scene.add(o));
const signs = new Map();
function sign(s, d, h, w, H, msg, bg = "#09655c", fg = "#fff8d9", angle = 0) {
  const key = msg + bg;
  if (!signs.has(key)) {
    const el = document.createElement("canvas");
    el.width = 768;
    el.height = Math.floor((768 * H) / w);
    let ctx = el.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, el.height);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 752, el.height - 16);
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold " + Math.min(115, el.height * 0.67) + "px sans-serif";
    ctx.fillText(msg, 384, el.height * 0.52, 703);
    const t = new T.CanvasTexture(el);
    t.colorSpace = T.SRGBColorSpace;
    signs.set(key, new T.MeshBasicMaterial({ map: t }));
  }
  const obj = new T.Mesh(plane, signs.get(key));
  obj.scale.set(w, H, 1);
  obj.position.set(x(s) + d, y(s) + h, -s);
  obj.rotation.y = -yaw(s) + angle;
  scene.add(obj);
  current.push(obj);
}
const plane = new T.PlaneGeometry();
const chunks = new Map();
let current;
function chunk(start) {
  current = [];
  const root = group(() => {
    function palm(X, Y, Z, h) {
      part(pole, 0x734141, X, Y + h / 2, Z, 0.18, h, 0.18);
      for (let j = 0; j < 7; j++) {
        let a = j * 0.9;
        part(
          rock,
          j % 2 ? 0x195447 : 0x33835b,
          X + sin(a) * 1.45,
          Y + h - 0.25,
          Z + cos(a) * 1.45,
          0.76,
          0.44,
          2.5,
          a,
          0,
          j % 2 ? 0.41 : -0.1,
        );
      }
    }
    for (let s = start; s < start + 200; s += 5) {
      const m = s + 2.5,
        X = x(m),
        Y = y(m),
        Z = -m,
        w = width(m),
        n = lanes(m),
        j = segment(m),
        sea = j >= 6 && m < 11520;
      const ang = -yaw(m),
        pitch = atan((y(s + 5) - y(s)) / 5),
        len = 5.04 / cos(pitch);
      const slab = (d, h, W, H, c, l = len) => {
        box(c, X + d, Y + h, Z, W, H, l, 0, 0, pitch);
        const items = batches["M" + cube.id].items;
        items[items.length - 1][0].elements[8] = Math.tan(ang) * l;
      };
      const gap = s >= 7260 && s < 7295,
        tunnel = m >= 11700 && m < 11830;
      if (!gap) {
        slab(0, -0.19, w * 2 + 0.2, 0.38, s % 10 ? 0x47465b : 0x49485e);
        for (let f of [-1, 1]) {
          slab(f * (w + 1.5), -0.13, 3, 0.22, 0xb98b63);
          slab(f * (w - 0.16), 0.02, 0.15, 0.028, f < 0 ? 0xffc854 : 0xfff5cb);
          if (!Rush.cuts.some(([a, b, k]) => s >= a && s < b && k === f)) {
            slab(f * (w + 2.65), 0.43, 0.28, 0.68, j < 4 ? 0xa8999b : 0x756577);
            slab(f * (w + 2.65), 0.79, 0.33, 0.065, 0xfac781);
          }
        }
        if (s % 10 === 0)
          for (let i = 1; i < n; i++)
            slab(2 * w * (i / n - 0.5), 0.02, 0.145, 0.026, 0xe5dbce, 3.35);
      }
      if (m < 7160 || m > 7390)
        slab(
          sea ? 100 : 0,
          -0.52,
          sea ? 224 : 450,
          0.78,
          [
            0xbca0a0, 0x976d68, 0x725266, 0xc09268, 0xb98a56, 0x769849,
            0x9a7157, 0xb88762, 0x584057,
          ][j],
          5.4,
        );
      else slab(0, -4, 370, 0.4, 0x339cbc);
      if (sea) {
        slab(-133, -2.8, 245, 0.3, 0x358eab);
        slab(-17 - (s % 40), -2.63, 5, 0.08, 0xffdfbc, 1.2);
      }
      if (tunnel) {
        slab(0, 8, 25, 1, 0x322638);
        for (let f of [-1, 1]) {
          slab(7 * f, 3.6, 1, 8, 0x47354c);
          light(X + 4 * f, Y + 6.9, Z, 1, 0.25, 3.4, 0xffae44);
        }
        if (s === 11700) sign(s - 1, 0, 8.2, 12, 1.9, "GAVIOTA  TUNNEL");
      }
      if (j === 6 && s % 45 === 0) palm(X - w - 4, Y, Z, 10 + 3 * sin(s));
      if (s === 7255 || s === 5615 || s === 2655) {
        for (let k = 0; k < 3; k++)
          for (let f of [-1, 1])
            box(
              0xffcc23,
              X + f * 1.2,
              Y + 0.07,
              Z + k * 1.7,
              3,
              0.05,
              0.43,
              f * -0.44,
              0,
              pitch,
            );
      }
      if (s % 25 === 0) {
        const side = s % 50 ? 1 : -1;
        if (j < 4 || j === 7 || s % 100 === 0)
          palm(X + side * (w + 5), Y, Z, 8 + abs(sin(s)) * 6);
        if (j < 4 || j === 7) {
          part(pole, ink, X - side * (w + 3), Y + 5, Z, 0.098, 10, 0.098);
          box(ink, X - side * (w + 1.6), Y + 10, Z, 3, 0.12, 0.13);
          light(X - side * w, Y + 9.86, Z, 1, 0.15, 0.45, 0xffedad);
        }
        for (let f of [-1, 1]) {
          if (f < 0 && sea) continue;
          if (j === 0 || j === 1 || j === 3 || j === 7) {
            const H =
                (j === 0 ? 62 : j === 1 ? 24 : 8) * (0.35 + abs(sin(s + f))),
              D = X + f * (31 + 14 * cos(s * 0.51) ** 2);
            box(
              [0x78677d, 0xbd8282, 0x535775, 0xffcc93][
                j === 7 ? 3 : abs(s / 25) % 3
              ],
              D,
              Y + H / 2 - 1,
              Z,
              19,
              H + 2,
              19,
            );
            for (let a = 3; a < H; a += 4)
              box(j === 7 ? ink : 0x3f425f, D, Y + a, Z + 9.55, 16, 1.8, 0.2);
            box(j === 7 ? 0xb94a35 : ink, D, Y + H + 1, Z, 20, 1.7, 20);
            if (j === 0)
              box(0x555577, D + f * 29, Y + H * 0.56, Z - 8, 22, H * 1.3, 24);
          } else if (j === 5) {
            for (let a = 0; a < 7; a++)
              box(
                a % 2 ? 0x365e38 : 0xabc04d,
                X + f * (18 + a * 7),
                Y + 0.25,
                Z,
                5,
                0.8,
                25,
              );
          } else {
            part(
              rock,
              j === 4 ? 0xa46c44 : j === 8 ? 0x49344d : 0x805675,
              X + f * (53 + 11 * cos(s * 0.72)),
              Y - 3,
              Z,
              30,
              17 + abs(sin(s * 0.13)) * 31,
              32,
            );
            part(rock, 0x435338, X + f * (w + 6), Y + 1, Z, 2, 2, 3);
          }
        }
      }
      if ([75, 240, 815, 2140, 2410, 3135, 3880].includes(s) || s === 145) {
        box(0x948193, X, Y + 8, Z, 130, 1.7, 11, 0, 0, s === 145 ? 0.09 : 0);
        for (let f of [-1, 1])
          box(0x807481, X + f * (w + 6), Y + 4, Z, 3, 11, 7);
      }
      if (s % 200 === 0 && s !== 11800 && s > 0 && s < 11900) {
        const d = w + 4;
        box(ink, X + d, Y + 2.6, Z, 0.23, 5.2, 0.24);
        sign(s, d, 5, 5, 2, "↑  101  NORTH");
      }
    }
  });
  scene.add(root);
  current.push(root);
  chunks.set(start, current);
}
const landmarks = [
  [460, "DOWNTOWN  LA"],
  [1030, "HOLLYWOOD  •  101"],
  [1520, "SUNSET CITY"],
  [1990, "CAHUENGA PASS"],
  [2530, "CREST  ↑"],
  [3290, "VALLEY  MALL"],
  [3960, "DONUT PANIC"],
  [4770, "CONEJO GRADE"],
  [5480, "JUMP  ↑"],
  [6490, "FRESH BERRIES"],
  [7100, "BRIDGE GAP • 90 MPH"],
  [7200, "FULL SPEED  ↑"],
  [8000, "PACIFIC OCEAN"],
  [8910, "SURF RENTALS"],
  [9960, "SANTA BARBARA"],
  [11100, "ROCKFALL"],
  [11300, "SHARP TURN  ››"],
  [11600, "LIGHTS ON"],
];
current = [];
const detail = group(() => {
  for (const [s, msg] of landmarks) {
    const d = width(s) + 10;
    box(ink, x(s) + d, y(s) + 4, -s, 0.6, 8, 0.6);
    sign(s, d, 9, 16, 4, msg, s % 3 ? "#992959" : "#26306b", "#ffeda8", -0.32);
  }
  for (const [i, s] of gates.entries()) {
    const d = width(s) + 1;
    for (let f of [-1, 1]) box(ink, x(s) + f * d, y(s) + 4, -s, 0.65, 8, 0.74);
    sign(
      s,
      0,
      7.6,
      d * 2 + 1,
      2.45,
      i === 5
        ? "FINISH • GAVIOTA"
        : "CP " + (i + 1) + "   +" + Rush.bonus[i] + " SEC",
      "#271634",
      "#ffdd44",
    );
    for (let k = -floor(d); k < d; k++)
      for (let j = 0; j < 2; j++)
        box(
          (k + j) % 2 ? ink : 0xffffff,
          x(s) + k + 0.5,
          y(s) + 0.045,
          -s + j,
          1,
          0.04,
          1,
        );
  }
  for (const [s, d, k] of Rush.obstacles) {
    const X = x(s) + d,
      Y = y(s);
    if (k === "rock") part(rock, 0x503a43, X, Y + 0.7, -s, 1.3, 1, 1);
    else if (k === "water") box(0x559ebb, X, Y + 0.04, -s, 4, 0.04, 9);
    else {
      part(pole, 0xf85716, X, Y + 0.6, -s, 0.48, 1.2, 0.48);
      light(X, Y + 0.7, -s, 0.92, 0.22, 0.94, 0xffeedd);
    }
  }
  for (const [a, b, f] of Rush.cuts) {
    sign(a, f * (width(a) + 2), 3, 4, 1.3, "CUT  ↑", "#ebaf20", "#211732");
    for (let s = a; s < b; s += 5)
      box(
        0xeeb34c,
        x(s) + f * (width(s) + 1.75),
        y(s) + 0.018,
        -s,
        3.4,
        0.04,
        4,
      );
  }
  for (let j = 0; j < 6; j++)
    part(
      rock,
      0xffdcac,
      x(1710) + 29,
      y(1710),
      -1710 + j,
      17 - j * 2,
      15 - j * 2,
      1,
    );
  for (let s of [2780, 10400]) {
    let X = x(s) + 23,
      Y = y(s);
    part(pole, 0xffecc1, X, Y + 14, -s, 3, 28, 3);
    part(pole, 0xac4830, X, Y + 28, -s, 4, 2, 4);
    if (s === 2780) part(pole, 0xbb9a83, X, Y + 26, -s, 6, 8, 6);
    else part(rock, 0xc14534, X, Y + 29, -s, 5, 6, 5);
  }
  for (let i = 0; i < 18; i++)
    part(
      rock,
      0xfa7980,
      x(3970) + 20 + 5 * cos(i * 0.35),
      y(3970) + 16 + 5 * sin(i * 0.35),
      -3970,
      2,
      2,
      2,
    );
  for (let s of [8470, 9030, 9670]) {
    box(ink, x(s) - 87, 2, -s, 21, 3, 11);
    for (let f of [-1, 1]) box(ink, x(s) - 87 + f * 7, 2, -s, 1, 16, 1);
    box(ink, x(s) - 87, 12, -s, 2, 19, 2);
  }
});
scene.add(detail);
const patrol = vehicle(0x23202a, "patrol");
const parked = Rush.patrol;
patrol.position.set(x(parked.s) + parked.d, y(parked.s), -parked.s);
patrol.rotation.y = -yaw(parked.s);
scene.add(patrol);
const heli = group(() => {
  part(rock, ink, 0, 0, 0, 1.5, 1.35, 3);
  box(ink, 0, 0.27, 4, 0.44, 0.44, 6);
  box(ink, 0, 1, 6, 0.2, 2, 0.7);
  light(0, -0.4, -2.87, 0.44, 0.36, 0.3, 0xffcc00);
});
const rotor = group(() => box(ink, 0, 1.51, 0, 12, 0.08, 0.2));
heli.add(rotor);
scene.add(heli);
const phantom = vehicle(0x66efff, "ghost");
const glass = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
});
phantom.children.forEach((m) => (m.material = glass));
scene.add(phantom);
let frames = 0,
  stamp = performance.now();
export function render(g, view, look, intro, ghost) {
  phantom.visible =
    !!ghost &&
    !ghost.done &&
    Math.abs(ghost.s - g.s) > 7 &&
    ![...g.traffic, ...g.rivals, parked].some((car) =>
      Rush.contact(ghost, ghost, car),
    );
  if (phantom.visible) {
    phantom.position.set(x(ghost.s) + ghost.d, y(ghost.s) + ghost.h, -ghost.s);
    phantom.rotation.y = -yaw(ghost.s);
  }
  const s = g.s,
    D = g.d,
    X = x(s) + D,
    Y = y(s),
    a = yaw(s),
    o = g.opts;
  const phase = clamp((s - 1800) / 9800, 0, 1);
  const tunnel = s > 11702 && s < 11830;
  const fog = s > 9140 && s < 9380;
  sky.material.uniforms.phase.value = phase;
  scene.fog.color.set(tunnel ? 0x36213a : fog ? 0xc2bcd2 : 0xffcf96);
  if (!fog && !tunnel) scene.fog.color.lerp(color.set(0xc55e96), phase);
  scene.fog.near = tunnel ? 12 : fog ? 5 : 95;
  scene.fog.far = tunnel ? 106 : fog ? 112 : 392;
  sun.intensity = tunnel ? 0.12 : 2.12 - phase * 0.97;
  vehicleLighting(phase, tunnel, scene.fog);
  const base = floor(s / 200) * 200;
  for (let z = base - 400; z <= base + 400; z += 200)
    if (!chunks.has(z)) chunk(z);
  for (const [k, arr] of chunks)
    if (abs(base - k) > 400) {
      arr.forEach((obj) => {
        scene.remove(obj);
        obj.traverse((m) => {
          if (m.isInstancedMesh) m.dispose();
        });
      });
      chunks.delete(k);
    }
  heli.visible = s < 2950;
  heli.position.set(x(s + 49) + 10 * sin(s / 120), Y + 16, -s - 49);
  rotor.rotation.y = g.t * 0.63;
  const used = {};
  for (const car of [...g.rivals, ...g.traffic]) {
    const z = car.s;
    if (abs(s - z) > 400) {
      if (car.ai) drivers[car.i].visible = false;
      continue;
    }
    let obj;
    if (car.ai) obj = drivers[car.i];
    else {
      const type = car.truck ? "truck" : car.van ? "van" : "road";
      const key = type + (car.i % 4);
      const list = (pool[key] ??= []);
      const idx = used[key] ?? 0;
      used[key] = idx + 1;
      if (!list[idx]) {
        list[idx] = vehicle(
          [0x95d2e4, 0xd1b8a7, 0x727896, 0xfce5c1][car.i % 4],
          type,
          car.i % 2,
        );
        scene.add(list[idx]);
      }
      obj = list[idx];
    }
    // A tall vehicle behind the player can enclose the chase camera.
    // Only cull the obstructing body, never remove it from the simulation.
    const behind = s - z;
    const obstructs =
      !look &&
      view !== 2 &&
      behind > 2.6 &&
      behind < (view === 1 ? 15 : 10.5) &&
      abs((x(z) + car.d - X) * cos(a) + behind * sin(a)) < 1.7;
    obj.visible = !obstructs;
    obj.position.set(x(z) + car.d, y(z), -z);
    obj.rotation.set(
      atan((y(z + 4) - y(z)) / 4),
      -yaw(z) + (car.v < 0 ? PI : 0),
      0,
      "YXZ",
    );
    obj.userData.drive(abs(z - s), z / 0.35);
  }
  for (const key in pool)
    for (let i = used[key] || 0; i < pool[key].length; i++)
      pool[key][i].visible = false;
  beams.visible = tunnel;
  beams.position.set(X, Y, -s);
  beams.rotation.y = -a;
  const spin = o.motion ? 0 : g.spin;
  player.visible = view !== 2 && !look;
  player.position.set(
    X,
    Y + g.h + (g.effect === "flip" ? sin(spin * 2.094) * 2.7 : 0),
    -s,
  );
  player.rotation.set(
    atan((y(s + 4) - Y) / 4) + (g.mini ? 0.19 : 0),
    -a - Rush.bodyAngle(g, spin),
    g.effect === "flip" ? spin * 4.19 : -g.turn * 0.035,
    "YXZ",
  );
  player.userData.drive(
    0,
    s / 0.35,
    !!(g.prev & 2),
    g.h < 0.15 && !g.spin && !g.mini,
  );
  const dist = look ? -1.6 : view === 2 ? -0.72 : view === 1 ? 12 : 7.16;
  const height = look
    ? 1.5
    : view === 2
      ? 1.36
      : view === 1 && !tunnel
        ? 6.1
        : 2.54;
  const dir = look ? -1 : 1;
  const far = s + dir * 31;
  cam.position.set(
    X - dist * sin(a) + intro * 12,
    Y + height + g.h * 0.73 + intro * 12,
    -s + dist * cos(a) + intro * 8,
  );
  cam.lookAt(
    x(far) + D * 0.82,
    Y + height + (y(far) - Y) * 0.86 - (view === 1 ? 8 : view === 2 ? 2 : 3.9),
    -far,
  );
  cam.fov =
    (cam.aspect < 1 ? 80 : 62) +
    (o.motion ? 0 : g.v * 0.06 + (g.nitro ? 7 : 0));
  cam.updateProjectionMatrix();
  sky.position.copy(cam.position);
  gl.render(scene, cam);
  if (++frames === 90) {
    const fps = 90000 / (performance.now() - stamp);
    if (fps < 39 && scale > 0.6) {
      scale -= 0.15;
      resize();
    }
    stamp = performance.now();
    frames = 0;
  }
}

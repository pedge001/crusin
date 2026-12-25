import { buildShow } from "./living.js?v=rush4.10.0";
import { apron, forestSection } from "./forest.js?v=rush4.10.0";
import {
  vegasBlock,
  vegasMaterials,
  vegasLights,
} from "./vegas.js?v=rush4.10.0";
import { trails, roadside } from "./effects.js?v=rush4.10.0";
import { cockpit } from "./cockpit.js?v=rush4.10.0";
import { plants, foliage } from "./foliage.js?v=rush4.10.0";
const palmLeaves = foliage("palm"),
  fir = foliage("pine"),
  frost = foliage("snow"),
  brush = foliage("brush");
import { vehicle, vehicleLighting } from "./vehicles.js?v=rush4.10.0";
import * as T from "./engine.js?v=rush4.10.0";
import {
  sky,
  lighting,
  pavement,
  drawWorld,
  surface,
  photos,
} from "./world.js?v=rush4.10.0";
let vegas = false,
  quiet = false,
  R = Rush,
  canyon = false;
let { x, y, width, yaw, lanes, segment, gates, posts, clamp } = Rush;
const { sin, cos, atan, PI, abs, floor } = Math;
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(65, 1, 0.09, 1250);
const canvas = document.querySelector("canvas");
const gl = new T.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: "high-performance",
});
// Avoid very large Retina drawing buffers exhausting the GPU.
let scale = 1,
  quality,
  pendingResize = false;
let checkFrame = true,
  direct = false,
  lastRace;
// WebGL may report success while resolving an offscreen framebuffer to black.
// Check a narrow strip on startup and after buffer changes, before compositing.
function visibleFrame() {
  const ctx = gl.getContext(),
    w = ctx.drawingBufferWidth,
    h = ctx.drawingBufferHeight;
  if (ctx.isContextLost()) return false;
  if (!w || !h || document.hidden) return true;
  const pixels = new Uint8Array(h * 4);
  ctx.readPixels(
    Math.floor(w * 0.5),
    0,
    1,
    h,
    ctx.RGBA,
    ctx.UNSIGNED_BYTE,
    pixels,
  );
  let low = 765,
    high = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const sum = pixels[i] + pixels[i + 1] + pixels[i + 2];
    low = Math.min(low, sum);
    high = Math.max(high, sum);
    if (high - low > 24) return true;
  }
  return false;
}

gl.debug.onShaderError = () => {
  throw Error("Shader compilation failed");
};
function resize() {
  checkFrame = true;
  if (!innerWidth || !innerHeight) return;
  gl.setPixelRatio(
    Math.min(
      1.5,
      devicePixelRatio,
      Math.sqrt(
        (quality === "cinematic" ? 3600000 : 2100000) /
          (innerWidth * innerHeight),
      ),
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
const fill = new T.HemisphereLight(0xd4dfff, 0xb19483, 1.4);
scene.add(fill, sun);
scene.add(sky);
// Break the straight edges of individual strata.

const cube = new T.BoxGeometry(),
  rock = new T.IcosahedronGeometry(1),
  pole = new T.CylinderGeometry(1, 1, 1, 9);
const tower = new T.BoxGeometry(),
  mesa = new T.CylinderGeometry(0.72, 1, 1, 31, 6),
  pine = new T.CylinderGeometry(0.01, 1, 1, 8),
  stone = new T.IcosahedronGeometry(1, 2);
for (const geo of [mesa, stone]) {
  const a = geo.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const px = a.getX(i),
      py = a.getY(i),
      pz = a.getZ(i);
    const delta =
      0.09 * sin(18 * px + 6 * pz + 2 * py) +
      0.043 * cos(41 * pz + py * 6) * sin(px * 63 - 3 * py);
    a.setXYZ(
      i,
      px * (1 + delta),
      py + 0.09 * cos(9 * pz + px * 3),
      pz * (1 + delta),
    );
  }
  geo.computeVertexNormals();
}
// The inside edge at tyre height follows the same boundary as the sim.
const cliff = new T.BoxGeometry(1, 1, 1, 1, 7, 4);
const points = cliff.attributes.position;
for (let i = 0; i < points.count; i++) {
  const x = points.getX(i),
    y = points.getY(i),
    z = points.getZ(i);
  const slope = Math.max(0, y + 0.24);
  points.setXYZ(
    i,
    x + Math.sign(x) * (-0.52 * slope + 0.09 * slope * sin(y * 34 + z * 5)),
    y,
    z,
  );
}
cliff.computeVertexNormals();
const facade = surface(true),
  terrain = surface(false);
const matte = new T.MeshLambertMaterial({ flatShading: true }),
  lit = new T.MeshBasicMaterial();
const dummy = new T.Object3D(),
  color = new T.Color();
let batches;
const bridgeTurn = new T.Matrix4();
function wrap(obj) {
  if (!canyon || -obj.position.z <= R.bridgeStart) return;
  const s = -obj.position.z;
  const [X, Z] = R.world(s, obj.position.x - x(s));
  obj.position.x = X;
  obj.position.z = Z;
  obj.rotation.y -= R.bridgeAngle(s);
}
function part(geo, c, X, Y, Z, w, h, l, ry = 0, rz = 0, rx = 0, glow = false) {
  dummy.position.set(X, Y, Z);
  dummy.scale.set(w, h, l);
  dummy.rotation.set(rx, ry, rz, "YXZ");
  dummy.updateMatrix();
  if (canyon && -Z > R.bridgeStart) {
    const [px, pz] = R.world(-Z, X - x(-Z));
    dummy.matrix.premultiply(bridgeTurn.makeRotationY(-R.bridgeAngle(-Z)));
    dummy.matrix.setPosition(px, Y, pz);
  }
  const k = (glow ? "L" : "M") + geo.id;
  const b = (batches[k] ??= { geo, glow, items: [] });
  b.items.push([dummy.matrix.clone(), c]);
}
function group(build) {
  batches = {};
  const root = new T.Group();
  build();
  for (const { geo, glow, items } of Object.values(batches)) {
    const mesh = new T.InstancedMesh(
      geo,
      vegasMaterials.get(geo) ??
        plants.get(geo) ??
        (geo === tower
          ? facade
          : geo === cliff || geo === mesa || geo === stone || geo === rock
            ? terrain
            : glow
              ? lit
              : matte),
      items.length,
    );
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
const players = Rush.garage.map((spec, i) => vehicle(spec.color, "hero", i));
let player = players[0];
scene.add(player);
const palette = [
  0x27bcca, 0xffaf24, 0x9255d9, 0x37ae76, 0xf9568f, 0xe4e6f0, 0x47599e,
  0xff731a, 0x24ced4,
];
const drivers = palette.map((c, i) => vehicle(c, "rival", i % 3)),
  pool = {};
drivers.forEach((o) => scene.add(o));
const signs = new Map();
function sign(
  s,
  d,
  h,
  w,
  H,
  msg,
  bg = "#09655c",
  fg = "#fff8d9",
  angle = 0,
  onFork = false,
  moving = false,
) {
  const r = R.forkAt(s);
  if (
    !onFork &&
    r &&
    d * r.side > width(s) &&
    msg !== "B2" &&
    msg !== "SUNSET FUEL"
  )
    return;
  const key = msg + bg + fg;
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
    if (bg === "#16082a" || bg === "#231138" || bg === "#271032") {
      ctx.shadowColor = fg;
      ctx.shadowBlur = 19;
      ctx.strokeStyle = fg;
      ctx.lineWidth = 4;
      ctx.strokeRect(14, 14, 740, el.height - 28);
      ctx.font =
        "bold " + Math.min(134, el.height * 0.73) + "px Bar,sans-serif";
      ctx.fillText(msg, 384, el.height * 0.52, 696);
      ctx.fillStyle = "#fff3ef";
      ctx.shadowBlur = 8;
    }
    ctx.fillText(msg, 384, el.height * 0.52, 703);
    const t = new T.CanvasTexture(el);
    t.colorSpace = T.SRGBColorSpace;
    signs.set(key, new T.MeshBasicMaterial({ map: t }));
  }
  const obj = new T.Mesh(plane, signs.get(key));
  obj.scale.set(w, H, 1);
  obj.position.set(x(s) + d, y(s) + h, -s);
  obj.rotation.y = -yaw(s) + angle;
  wrap(obj);
  scene.add(obj);
  if (moving) return obj;
  current.push(obj);
}
const plane = new T.PlaneGeometry();
const chunks = new Map();
let current;
// Built in the same 200 m batches as the other tracks. Follow the road height
// for near scenery, keeping the horizon, water and landmark bases level.
function forestBlock(s, X, Y, Z, w, j, slab, plant) {
  const tunnel = R.tunnelAt(s),
    bridge = s >= 4730 && s < 5010,
    city = j === 2 || j === 5;
  const cityBridge = s >= 2960 && s < 3150,
    shore = j === 0 || j === 3 || j === 5;
  const steel = 0x376462;
  for (const f of [-1, 1]) {
    const river = bridge || cityBridge || (shore && f < 0);
    const edge = X + f * (w + 3.4);
    if (river) {
      slab(f * (w + 88), -2.5, 172, 0.5, j === 5 ? 0x15344e : 0x367785);
      for (let i = 1; i < 6; i++)
        box(
          j === 5 ? 0xffbb66 : 0xc7e3df,
          edge + f * (i * 8 + 6 * sin(s + i)),
          Y - 2.23,
          Z + sin(i * s),
          1 + i * 0.51,
          0.04,
          0.14,
        );
    } else slab(f * (w + 84), -0.78, 164, 1.2, city ? 0x525968 : 0x40533b);
    if (tunnel) {
      slab(f * (w + 3.5), 3, 1.3, 8, 0x434748);
      slab(f * (w + 2.1), 6, 2.65, 1.6, 0x777d7b);
      slab(f * (w + 2.7), 1.1, 0.2, 0.16, 0xe69632);
      if (s % 10 === 0)
        light(edge - f * 2, Y + 5.18, Z, 0.48, 0.1, 3.8, 0xffe5b0);
      continue;
    }
    if (bridge || cityBridge) {
      const col = bridge ? steel : 0x984536;
      const h = bridge ? 9 : 7 + 5 * sin((PI * (s - 2960)) / 190);
      slab(f * (w + 2.9), h, 0.54, 0.64, col);
      box(col, edge, Y + h * 0.5, Z, 0.46, h, 0.45);
      box(
        col,
        edge,
        Y + h * 0.5,
        Z,
        0.32,
        Math.hypot(5, h),
        0.38,
        0,
        0,
        Math.atan(5 / h) * (s % 10 ? 1 : -1),
      );
      if (s % 20 === 0) box(col, X, Y + h, Z, 2 * w + 7, 0.43, 0.54);
      if (bridge && (s === 4840 || s === 4910)) {
        box(steel, edge, Y + 16, Z, 3, 32, 4);
        box(steel, X, Y + 30, Z, 24, 3, 4);
        light(edge, Y + 32.1, Z, 0.74, 0.5, 0.74, 0xff2911);
        for (let i = 0; i < 7; i++)
          box(0x83a397, edge, Y + i * 4, Z + 2.1, 3.1, 0.28, 0.2);
      }
      continue;
    }
    if (city && s % 20 === 0) {
      part(pole, 0x4c555d, edge, Y + 4, Z, 0.09, 8, 0.09);
      box(0x49525c, edge - f, Y + 8, Z, 2, 0.13, 0.14);
      light(edge - f * 2, Y + 7.9, Z, 0.95, 0.15, 0.51, 0xffd98b);
    }
    if (river) {
      if (j === 5 && s % 20 === 0) {
        for (let i = 0; i < 5; i++)
          light(
            edge - 5 - i * 3,
            Y - 2.19,
            Z,
            0.32 + i * 0.25,
            0.03,
            0.23,
            0xe3ac75,
          );
      }
      if (j === 5) {
        box(0x594640, edge - 1, Y - 0.4, Z, 4.3, 0.55, 5.2);
        if (s % 25 === 0) {
          box(0x574838, edge - 7, Y - 0.4, Z, 17, 0.5, 4);
          for (let i = 1; i < 5; i++)
            part(pole, 0x604531, edge - i * 3, Y - 1, Z, 0.28, 3, 0.28);
        }
        if (s % 15 === 0)
          light(edge - 2, Y + 1.1, Z, 0.23, 0.2, 0.24, 0xffd281);
      }
      if (j === 3 && s % 20 === 0) {
        part(stone, 0x3a5e56, edge - 106, Y + 1, Z, 32, 28 + 19 * sin(s), 38);
        slab(f * (w + 2.8), 0.5, 0.42, 1.2, 0x8b8271);
      }
      if (s === 135 || s === 175 || s === 270) {
        const h = s === 175 ? 34 : 12;
        part(stone, 0x514d42, X - 52, Y + 1, Z, h * 0.61, h, h * 0.58);
        part(
          stone,
          0x697140,
          X - 52,
          Y + h * 0.91,
          Z,
          h * 0.28,
          h * 0.13,
          h * 0.29,
        );
      }
      continue;
    }
    if (city) {
      if (s % 20 === 0) {
        const h = 14 + 21 * (1 + sin(s * 2 + f));
        part(
          tower,
          j === 5 ? 0x345075 : 0xa1acb6,
          edge + f * 13,
          Y + h / 2 - 1,
          Z,
          18,
          h,
          19,
        );
        part(tower, 0x4a6988, edge + f * 42, Y + h * 0.6, Z, 24, h * 1.6, 24);
        box(0x232b36, edge + f * 5, Y + 4, Z, 3, 0.42, 18);
        light(
          edge + f * 3.4,
          Y + 3.84,
          Z,
          0.18,
          0.12,
          14,
          s % 60 ? 0xffcb70 : 0x25e7e4,
        );
        plant(fir, edge + f, Y, Z, 6, 4);
      }
    } else {
      const offset = 0;
      if (j === 3 && s >= 4150 && s <= 4240) {
        const h = 35 + 6 * sin(s);
        part(stone, 0x415340, edge + 24, Y + 4, Z, 14, h, 12);
        if (s >= 4175 && s <= 4210)
          for (let i = 0; i < 5; i++) {
            const run = sin(s + i);
            box(
              i % 2 ? 0xe6faff : 0x98c9d8,
              edge + 8 + run,
              Y + 15,
              Z + i - 2,
              0.42,
              34 + run,
              1.45,
              0,
              0.06 + 0.03 * run,
              0.04 * run,
            );
            box(
              0xd6e5e8,
              edge + 8 + run,
              Y + 2,
              Z + i - 2,
              0.82,
              5.6,
              1.4,
              0,
              -0.53,
              0,
            );
            part(stone, 0xd6eff1, edge + 7, Y + 1, Z + i - 3, 2, 1.6, 1.2);
          }
      } else if (s >= 5050 && s < 5440) {
        const h = 4 + 2 * sin(s * 0.1);
        plant(fir, edge + f * (19 + sin(s) * 4), Y - 1, Z, h + 3, 6);
        part(rock, 0x485446, edge + f * 10, Y - 0.6, Z, 4, 1.32 + sin(s), 3);
        if (s % 10 === 0) plant(brush, edge + f * 4, Y, Z, 2, 4);
      } else {
        const dense = j === 1 || j === 3;
        const h = (dense ? 17 : 8) + 6 * sin(s + f);
        if (dense || s % 15 === 0)
          plant(
            fir,
            edge + f * (offset + 3 + 2 * sin(s)),
            Y - 0.5,
            Z,
            h,
            h * 0.51,
          );
        plant(
          fir,
          edge + f * (offset + 13 + 4 * sin(s * 0.7)),
          Y - 1,
          Z,
          h + 12,
          13,
        );
        if (s % 10 === 0) {
          part(
            rock,
            0x495844,
            edge + f * (offset + 4),
            Y,
            Z,
            3,
            2.6 + sin(s),
            4,
          );
          plant(brush, edge + f * (offset + 1), Y - 0.2, Z, 2, 3);
          part(
            stone,
            0x355449,
            edge + f * 62,
            Y - 4,
            Z,
            31,
            18 + 10 * sin(s),
            32,
          );
        }
      }
    }
    if (!quiet && (city || j === 0) && s % 65 === 0) {
      box(0x387c81, edge + f * 0.3, Y + 0.92, Z, 0.44, 1.4, 0.36);
      part(rock, 0xbf936d, edge + f * 0.3, Y + 1.76, Z, 0.22, 0.24, 0.22);
    }
  }
  if (tunnel) {
    slab(0, 7.4, w * 2 + 8, 1.7, 0x313339);
    if (!R.tunnelAt(s - 5)) {
      part(stone, 0x4c614b, X, Y + 12, Z, 16, 4.6, 9);
      if (s === 1625) {
        // Carry the tunnel roof down to the hillside past the fire road.
        for (const side of [-1, 1]) {
          part(stone, 0x4a5144, X + side * 18, Y + 3, Z - 2, 9, 12, 10);
          part(stone, 0x34463a, X + side * 31, Y + 1, Z - 5, 14, 19, 17);
          for (let j = 0; j < 5; j++)
            plant(
              fir,
              X + side * (12 + j * 4),
              Y + 10,
              Z - 5 + j,
              11 + 4 * sin(j),
              6,
            );
          box(0x75766c, X + side * (w + 2.5), Y + 3, Z + 2.5, 1.6, 7.5, 1);
          light(
            X + side * (w + 2.5),
            Y + 4.85,
            Z + 3.08,
            0.46,
            0.22,
            0.08,
            0xffdf9a,
          );
        }
      }
    }
  }
  if (s === 6900) {
    for (const f of [-1, 1])
      box(0x98afbf, X - 28 + f * 3, Y + 32, Z, 0.9, 68, 1.4, 0, f * 0.09);
    for (const [y, r, h, c] of [
      [61, 8, 2, 0xe7f1ff],
      [64, 10, 3, 0xffbd54],
      [67, 8, 1, 0x67ecef],
      [76, 0.37, 18, 0xfff3ce],
    ])
      part(pole, c, X - 28, Y + y, Z, r, h, r, 0, 0, 0, true);
  }
  if (R.coffee.includes(s)) {
    box(0x713629, X + w + 7, Y + 1.8, Z, 6, 4, 6);
    box(0x206254, X + w + 7, Y + 4, Z, 7, 0.52, 7);
    sign(s - 3, w + 7, 3, 6, 1.6, "CEDAR CUP", "#235043");
    sign(s - 33, w + 3, 3, 5, 1.7, "COFFEE +50", "#633920");
    for (let i = 0; i < 3; i++)
      light(X + w - 0.54, Y + 0.066, Z + i * 2, 1.9, 0.06, 0.94, 0xffc449);
    part(
      pole,
      0xfff0cb,
      X + w - 0.46,
      Y + 1.3,
      Z,
      0.48,
      1.12,
      0.48,
      0,
      0,
      0,
      true,
    );
    part(pole, 0x32604d, X + w - 0.46, Y + 1.3, Z, 0.49, 0.44, 0.49);
    part(pole, 0x462e24, X + w - 0.46, Y + 1.9, Z, 0.54, 0.15, 0.54);
  }
  if (s === 1220 || s === 3460) {
    const f = s === 1220 ? 1 : -1;
    part(stone, 0x493225, X + f * (w + 4), Y + 1.32, Z, 0.85, 1.65, 0.64);
    box(0x493225, X + f * (w + 3), Y + 1.65, Z, 2, 0.39, 0.5);
    for (const a of [-1, 1])
      light(
        X + f * (w + 4) + a * 0.18,
        Y + 2.42,
        Z + 0.56,
        0.09,
        0.08,
        0.06,
        0xffcb55,
      );
  }
}
let gateArm, ferry, liftSpan;
function forestMotion(g) {
  if (gateArm) gateArm.visible = ferry.visible = liftSpan.visible = false;
  if (!R.pnwTrack) return;
  if (!gateArm) {
    gateArm = group(() => {
      for (let i = -10; i < 10; i++)
        light(i + 0.5, 0, 0, 1, 0.42, 0.22, i % 2 ? 0xff3431 : 0xfff6d4);
    });
    liftSpan = group(() => {
      box(0x465862, 0, 0, 0, 19, 0.9, 66);
      for (const f of [-1, 1]) box(0x48816f, f * 9, 1, 0, 0.7, 2, 66);
    });
    ferry = group(() => {
      box(0x244155, 0, 0, 0, 31, 3.2, 9);
      box(0xe4e6de, 0, 2.4, 0, 28, 2.3, 8);
      box(0x42a299, 0, 4, 0, 29, 0.64, 8);
      box(0xf9ffff, 0, 5.4, 0, 12, 2.4, 6);
      for (let i = -6; i <= 6; i++)
        light(i * 2, 2.6, 4.1, 1.4, 0.69, 0.14, 0xffda86);
    });
    scene.add(gateArm, liftSpan, ferry);
  }
  const b = R.bridgeState(g);
  gateArm.visible = b.raised || b.warning;
  gateArm.position.set(x(R.lift), y(R.lift) + (b.raised ? 1.2 : 6.9), -R.lift);
  liftSpan.visible = b.raised && g.s < R.lift - 2;
  liftSpan.position.set(
    x(R.lift),
    y(R.lift) + b.height * 10 - 0.5,
    -R.lift - 36,
  );
  ferry.visible = g.s > 6100;
  ferry.position.set(x(6580) - 56 + 16 * sin(g.t / 350), y(6580) - 1, -6580);
}

// Remove roadside props from the right of way before adding the fork.
// Keep the highway and ground, except where the casino ramp descends.
function reserveForks() {
  for (const batch of Object.values(batches)) {
    batch.items = batch.items.filter(([m]) => {
      const e = m.elements,
        z = -e[14];
      // Clear overhanging tree crowns beyond the ends of the paved apron.
      const margin = R.pnwTrack && plants.has(batch.geo) ? 30 : 22;
      const r = R.routes.find(
        (r) => z >= r.start - margin && z <= r.end + margin,
      );
      if (!r || (R.pnwTrack && R.tunnelAt(z))) return true;
      const offset = (e[12] - x(z)) * r.side;
      if (offset < width(z) + 0.4) return true;
      if (batch.geo === mesa) {
        e[12] += r.side * 33;
        return true;
      }
      if (Math.abs(e[0]) > 100) return r.kind !== "garage";
      return offset > width(z) + 31 + Math.hypot(e[0], e[8]) * 1.2;
    });
  }
}
function gorgeLookout(X, Y, Z) {
  // Ground the lookout on a rocky point above the water.
  part(stone, 0x45524d, X - 44, Y - 2.9, Z, 12, 4, 10);
  part(pole, 0x595a54, X - 44, Y - 1.75, Z, 6.5, 4.5, 6.5);
  part(pole, 0x324e47, X - 44, Y + 5, Z, 5.35, 0.37, 5.35);
  part(pole, 0x40524b, X - 44, Y + 10, Z, 0.095, 2, 0.095);
  light(X - 44, Y + 11, Z, 0.25, 0.28, 0.25, 0xff7044);
  part(pole, 0xd5b894, X - 44, Y + 1, Z, 5, 8, 5);
  part(pine, 0x3a7367, X - 44, Y + 7, Z, 6, 5, 6);
  for (let i = 0; i < 8; i++)
    box(
      0x2e4144,
      X - 44 + 4.8 * sin((i * PI) / 4),
      Y + 3,
      Z + 4.8 * cos((i * PI) / 4),
      1.2,
      2,
      1.2,
    );
}

// Keep the detail work instanced with the surrounding forest. The continuous
// road, bank and shoulder surfaces are part of pavement() in world.js.
function forestFork(r, s, lane, X, Y, Z, strip, plant) {
  const f = r.side,
    z = -Z,
    p = s - r.start;
  const river = r.kind === "old",
    timber = r.kind === "timber";
  const space = Math.abs(lane.center) - lane.half - width(z);
  const outer = X + f * lane.half;
  const post = river ? 0x686c65 : timber ? 0x795137 : 0x584334;
  const tape = river ? 0xffe0a5 : 0xffb12d;
  // Set the highway rail on the original deck, not on the raised trail.
  if (space > 3.5) {
    const edge = x(z) + f * (width(z) + 2.55);
    box(0x6f7876, edge, y(z) + 0.64, Z, 0.15, 0.31, 2.53);
    batches["M" + cube.id].items.at(-1)[0].elements[8] =
      x(s) - x(s + 2.5) + f * (width(s) - width(s + 2.5));
    if (s % 5 === 0) box(0x444849, edge, y(z) + 0.35, Z, 0.14, 0.74, 0.16);
  }
  for (const side of [-1, 1]) {
    if (side !== f && space < 3.5) continue;
    const edge = X + side * lane.half;
    if (river) {
      strip(side * 0.13, 0.18, 0.32, 0.43, 0x575955, false, side);
      strip(side * 0.13, 0.47, 0.35, 0.15, 0x898577, false, side);
      strip(side * 0.13, 0.86, 0.13, 0.12, 0x394541, false, side);
    } else {
      strip(side * 0.095, 0.48, 0.18, 0.21, post, false, side);
      strip(side * 0.095, 0.61, 0.2, 0.05, 0x988269, false, side);
    }
    if (s % 5 === 0) {
      box(post, edge + side * 0.12, Y + 0.42, Z, 0.235, 1.08, 0.23);
      if (s % 10 === 0) {
        box(0x292f30, edge + side * 0.12, Y + 0.93, Z, 0.26, 0.24, 0.25);
        light(
          edge + side * 0.12,
          Y + 0.93,
          Z + 0.13,
          0.176,
          0.104,
          0.026,
          tape,
        );
      }
    }
  }
  if (r.jump && p >= 190 && p < 205) {
    // Sleeper deck and black/yellow nosing on the existing jump.
    strip(0, 0.031, lane.half * 1.96, 0.054, p % 5 ? 0x7c563a : 0x957153);
    for (const side of [-1, 1]) {
      strip(side * 0.91, 0.07, 0.16, 0.04, 0x44392e);
      strip(
        -side * 0.33,
        0.07,
        0.33,
        0.04,
        p % 5 ? 0xffb434 : 0x292523,
        false,
        side,
      );
    }
  }
  if (s % 5 !== 0) return;
  // A forest-service plaque just beyond the fork, mounted outside the rail.
  if (p === 15) {
    for (const t of [-1, 1])
      box(post, outer + f * 2.55 + t * 1.26, Y + 0.87, Z, 0.15, 2.65, 0.15);
    sign(
      z,
      lane.center + f * (lane.half + 2.55),
      lane.height + 2,
      3.5,
      0.88,
      river ? "OLD RIVER HWY" : timber ? "TIMBER RIDGE" : "FIRE ROAD 12",
      river ? "#164c47" : "#583720",
      "#fff1cf",
      0,
      true,
    );
  }
  const ripple = sin(s * 1.731);
  if (space > 6) {
    const middle = (space + 2.7) * 0.5;
    const base = y(z) + lane.height * 0.43 - 0.22;
    const bank = x(z) + f * (width(z) + middle);
    plant(brush, bank, base, Z, 1.25 + 0.36 * ripple, 2.1);
    if (!river && space > 9 && s % 15 === 0)
      plant(fir, bank, base, Z, 6 + 2 * ripple, 3.1);
  }
  if (river) {
    if (s === 3675) gorgeLookout(x(z), y(z), Z);
    // Gorge parapet, cast-iron lamp standards and riprap below the deck.
    if (s % 35 === 0) {
      const lamp = outer + f * 0.77;
      part(pole, 0x263736, lamp, Y + 1.92, Z, 0.082, 4.35, 0.082);
      part(pole, 0x374846, lamp, Y + 0.3, Z, 0.19, 0.9, 0.19);
      box(0x243434, lamp, Y + 4.08, Z, 0.56, 0.09, 0.56);
      light(lamp, Y + 4.38, Z, 0.38, 0.54, 0.38, 0xffde91);
      part(pine, 0x2b4b48, lamp, Y + 4.82, Z, 0.49, 0.35, 0.49);
    }
    for (let k = 0; k < 3; k++) {
      const q = sin(s * 3.181 + k * 7);
      box(
        k === 0 ? 0x639799 : 0x467d88,
        outer + f * (8 + k * 6 + q * 2),
        y(z) - 2.22,
        Z + q * 2,
        1.9 + q,
        0.025,
        0.09,
      );
    }
    if (s % 10 === 0) {
      part(
        stone,
        0x485553,
        outer + f * (5.9 + ripple),
        y(z) - 2.36,
        Z,
        2.5,
        1.45 + 0.5 * ripple,
        2.45,
      );
      plant(brush, outer + f * 1.46, Y - 0.99, Z, 1.4, 1.7);
    }
    return;
  }
  const h = (timber ? 10 : 17) + 4 * ripple;
  plant(fir, outer + f * (6.8 + 1.35 * ripple), y(z) - 0.54, Z, h, h * 0.48);
  if (s % 10 === 0)
    plant(fir, outer + f * (14 - 3 * ripple), y(z) - 1, Z, h + 8, 10);
  plant(
    brush,
    outer + f * (1.58 + 0.41 * ripple),
    Y - 0.94,
    Z,
    1.68 + 0.53 * ripple,
    2.26,
  );
  if (s % 15 === 0)
    part(
      rock,
      0x465542,
      outer + f * 3.52,
      Y - 1.18,
      Z,
      1.44,
      1.53 + 0.52 * ripple,
      1.58,
    );
  if (timber && p % 45 === 25) {
    // Stacked cedar, with pale end grain and timber stakes.
    for (let row = 0; row < 3; row++)
      for (let col = 0; col < 3 - row; col++) {
        const bx = outer + f * (2.6 + col * 0.59 + row * 0.29),
          by = Y - 0.45 + row * 0.53;
        const length = 6.7 + 0.52 * sin(col * 7 + s + row);
        part(pole, 0x633d27, bx, by, Z, 0.3, length, 0.3, 0, 0, PI / 2);
        part(
          pole,
          0xc49460,
          bx,
          by,
          Z + length / 2,
          0.25,
          0.023,
          0.25,
          0,
          0,
          PI / 2,
        );
      }
    for (const t of [-2, 2])
      box(0x493424, outer + f * 2.19, Y - 0.19, Z + t, 0.15, 2.3, 0.15);
  }
}

// Taper the outside rail from the highway to the shortcut and back.
function approachRails(r, start) {
  for (const from of [r.start - apron, r.end]) {
    const at = (s) => {
      const { outside, taper } = forestSection(R, r, s);
      return x(s) + r.side * (outside - 0.4 + 0.5 * taper);
    };
    for (
      let s = Math.max(from, start);
      s < Math.min(start + 200, from + apron);
      s += 2.5
    ) {
      const X = (at(s) + at(s + 2.5)) * 0.5,
        Y = (y(s) + y(s + 2.5)) * 0.5,
        Z = -s - 1.25;
      box(0x757a76, X, Y + 0.62, Z, 0.16, 0.26, 2.53);
      const m = batches["M" + cube.id].items.at(-1)[0].elements;
      m[8] = at(s) - at(s + 2.5);
      m[9] = y(s) - y(s + 2.5);
      if (s % 5 === 0) {
        box(0x493f35, X, Y + 0.31, Z, 0.15, 0.78, 0.16);
        light(X - r.side * 0.095, Y + 0.65, Z, 0.05, 0.11, 0.19, 0xffc56d);
      }
    }
  }
}
function forkRoad(start, plant) {
  for (const r of R.routes) {
    if (R.pnwTrack) approachRails(r, start);
    const f = r.side,
      k = r.kind;
    const dirt = ["dirt", "fire", "timber", "lake", "rail", "ravine"].includes(
      k,
    );
    const paint = k === "garage" ? 0x56e4ff : dirt ? 0xe5c18a : 0xffca5d;
    const surface =
      k === "lake"
        ? 0xc1a482
        : dirt
          ? 0x8d6446
          : k === "garage"
            ? 0x464656
            : 0x404352;
    for (
      let s = Math.max(start, r.start);
      s < Math.min(start + 200, r.end);
      s += 2.5
    ) {
      const end = s + 2.5,
        z = s + 1.25,
        p = s - r.start,
        exit = r.end - s;
      const a = R.branch(r, s),
        b = R.branch(r, end),
        mid = R.branch(r, z);
      const X = x(z) + mid.center,
        Y = y(z) + mid.height,
        Z = -z;
      // Match both ends of every strip to the sampled branch tangent.
      function strip(d, h, w, t, c, luminous = false, edge = 0) {
        const left = x(s) + a.center + d + edge * a.half,
          right = x(end) + b.center + d + edge * b.half;
        const lo = y(s) + a.height,
          hi = y(end) + b.height;
        part(
          cube,
          c,
          (left + right) / 2,
          (lo + hi) / 2 + h,
          Z,
          w,
          t,
          2.515,
          0,
          0,
          0,
          luminous,
        );
        const m =
          batches[(luminous ? "L" : "M") + cube.id].items.at(-1)[0].elements;
        m[8] = left - right;
        m[9] = lo - hi;
      }
      const away = abs(mid.center) - width(z);
      const separated = away > mid.half + 2.3;
      const ramp = k === "garage";
      const cover = mid.covered;

      if (mid.obstacle) {
        const post = mid.obstacle;
        strip(
          (-post * mid.inset) / 2,
          0.65,
          mid.inset,
          1.3,
          ramp ? 0x93601f : 0x886345,
          false,
          post,
        );
        strip(
          -post * mid.inset,
          0.94,
          0.06,
          0.24,
          s % 5 ? 0xffb147 : 0x292428,
          true,
          post,
        );
        if (s % 5 === 0)
          light(
            X + post * (mid.half - 0.58),
            Y + 1.39,
            Z,
            0.62,
            0.13,
            0.45,
            0xffb32e,
          );
      }
      if (R.pnwTrack) {
        forestFork(r, s, mid, X, Y, Z, strip, plant);
        continue;
      }
      const outer = mid.half + 1;
      if (separated) {
        const inner = width(z) + 2.48;
        box(0x686661, x(z) + f * inner, y(z) + 0.51, Z, 0.32, 1.06, 2.75);
      }
      if (ramp) {
        // Open trench with retaining walls as the road drops below street level.
        const depth = mid.height;
        box(0x282336, x(z) + f * (width(z) + 54), y(z) - 10, Z, 105, 0.6, 2.6);
        if (away > mid.half + 1) {
          strip(0, (-depth - 1) / 2, 0.48, 1 - depth, 0x45404f, false, -f);
          strip(0, (-depth - 1) / 2, 0.48, 1 - depth, 0x45404f, false, f);
        }
      }
      strip(0, -0.18, mid.half * 2 + 0.22, 0.39, surface);
      if (!ramp && mid.height > 0.1)
        strip(
          0,
          -mid.height * 0.5 - 0.32,
          mid.half * 2,
          mid.height + 0.36,
          0x54493e,
        );
      for (const side of [-1, 1]) {
        if (side !== f && !separated) continue;
        strip(-side * 0.22, 0.032, 0.11, 0.02, paint, false, side);
        strip(0, 0.37, 0.21, 0.75, dirt ? 0x78604a : 0x858683, false, side);
        if (s % 10 === 0) {
          const bx = X + side * mid.half;
          box(0x383735, bx, Y + 0.68, Z, 0.16, 1.3, 0.19);
          light(bx, Y + 1.22, Z, 0.17, 0.15, 0.21, paint);
        }
        if (cover) {
          strip(
            side * 0.15,
            3,
            0.54,
            6.8,
            ramp ? 0x535169 : 0x6d6257,
            false,
            side,
          );
          strip(
            -side * 0.18,
            1.35,
            0.08,
            0.16,
            ramp ? 0xde2e80 : 0xff9c3c,
            true,
            side,
          );
          if (ramp) {
            strip(-side * 0.2, 1.82, 0.1, 0.21, 0xffc33d, true, side);
            strip(-side * 0.2, 5.22, 0.1, 0.15, 0x68eaff, true, side);
          }
          if (s % 15 === 0) {
            strip(-side * 0.25, 3.1, 0.38, 6.3, 0x32313a, false, side);
            light(
              X + side * (mid.half - 0.82),
              Y + 5.51,
              Z,
              0.36,
              0.14,
              2.1,
              ramp ? 0x63faff : 0xffe0a7,
            );
          }
        }
      }
      if (cover) {
        strip(0, 6.08, mid.half * 2 + 1.2, 0.79, 0x3e3943);
        if (ramp && s % 10 === 0)
          light(X, Y + 5.63, Z, mid.half * 1.2, 0.13, 0.38, 0xbdefff);
        if (ramp && s % 40 === 0)
          sign(
            z,
            mid.center + f * (mid.half - 0.33),
            3.9,
            1.4,
            1,
            "B2",
            "#792356",
          );
      }
      if (dirt)
        for (const t of [-1, 1])
          strip(
            t * 0.83,
            0.033,
            0.34,
            0.023,
            k === "lake" ? 0x907660 : 0x70513d,
          );
      else if (s % 10 === 0) strip(0, 0.034, 0.1, 0.024, 0xd4ccba);
      if (r.jump && p >= 190 && p < 205)
        strip(
          0,
          0.053,
          mid.half * 1.85,
          0.035,
          p % 5 === 0 ? 0xe1a042 : 0x3d3731,
        );
      if (k === "rail")
        for (const t of [-1, 1])
          strip(f * (outer + 1) + t * 0.79, 0.39, 0.11, 0.19, 0x55555c);
      if (s % 5 !== 0) continue;
      const verge = X + f * (outer + 1);
      if (k === "rail") {
        for (let n = 0; n < 4; n++)
          box(0x5a3a25, verge, Y + 0.14, Z + n * 1.25, 2.5, 0.22, 0.38);
        if (s % 55 === 0) {
          box(0x644631, verge + f * 2, Y + 3, Z, 0.24, 6, 0.24);
          box(0x594228, verge + f * 2, Y + 5, Z, 3, 0.2, 0.21);
        }
      } else if (k === "works") {
        box(p % 10 ? 0xdf6229 : 0xf9ead1, verge, Y + 0.63, Z, 1, 1.32, 4.8);
        if (s % 70 === 0) {
          const post = verge + f * 6;
          box(0xf4a736, post, Y + 11, Z, 1.1, 23, 1);
          box(0xe28e21, post, Y + 22, Z, 26, 1.1, 0.9);
          for (let j = 0; j < 6; j++)
            box(
              0x655858,
              post,
              Y + 2 + j * 3.4,
              Z + 0.6,
              0.15,
              3.7,
              0.12,
              0,
              j % 2 ? 0.32 : -0.32,
            );
          light(post, Y + 23, Z, 0.45, 0.45, 0.45, 0xff3522);
        }
      } else if (k === "fuel") {
        if (p % 100 === 0) {
          box(0xef4730, verge + f * 6, Y + 5, Z, 13, 0.8, 23);
          light(verge + f * 6, Y + 4.5, Z, 13, 0.22, 23, 0xffe9c2);
          for (const t of [-7, 0, 7]) {
            box(0xe3e3d9, verge + f * 3, Y + 2, Z + t, 0.6, 5, 0.6);
            box(0xc53220, verge + f * 2, Y + 0.91, Z + t, 1.25, 1.8, 1.1);
            light(verge + f * 1.35, Y + 1.3, Z + t, 0.08, 0.48, 0.72, 0xedffe9);
          }
          sign(
            z - 11.6,
            mid.center + f * (outer + 7),
            5,
            12,
            1.45,
            "SUNSET FUEL",
            "#9e2d21",
          );
        }
      } else if (k === "garage") {
        if (s % 15 === 0) {
          part(tower, 0x584562, verge + f * 9, y(z) + 14, Z, 14, 32, 14);
          light(
            verge + f * 1.93,
            y(z) + 7,
            Z,
            0.32,
            14,
            0.48,
            p % 30 ? 0xff3eaa : 0x59efff,
          );
          if (!cover) light(verge, Y + 3, Z, 0.28, 6, 0.28, 0xffbc4c);
        }
      } else if (k === "coastal") {
        box(0x367a87, verge + f * 30, Y - 2, Z, 60, 0.4, 5.5);
        for (let n = 1; n < 4; n++)
          box(
            0x87b4b7,
            verge + f * n * 6,
            Y - 1.78,
            Z + sin(s * n),
            3,
            0.04,
            0.22,
          );
        if (s % 20 === 0)
          part(stone, 0x585c59, verge + f * 9, Y - 2, Z, 4, 3 + sin(s), 4);
        if (s % 40 === 0) {
          part(pole, 0x445868, verge, Y + 2.7, Z, 0.12, 5.4, 0.12);
          light(verge, Y + 5.4, Z, 0.5, 0.44, 0.51, 0xffe195);
        }
      } else if (k === "lake") {
        box(0xbfa787, verge + f * 23, Y - 0.45, Z, 48, 0.38, 5.3);
        if (s % 35 === 0) {
          box(0x574636, verge, Y + 2, Z, 0.13, 4, 0.13);
          box(0xff703b, verge + f * 0.81, Y + 3.7, Z, 1.6, 0.49, 0.12);
        }
      } else {
        const h = k === "bore" ? 15 : k === "ravine" ? 10 : 3;
        part(
          stone,
          k === "ravine" ? 0x665445 : 0xa56644,
          verge + f * 6,
          Y - 1,
          Z,
          5,
          h + 2 * sin(s),
          5,
        );
        if (k === "bore" && cover) part(stone, 0x7b5444, X, Y + 13, Z, 8, 6, 7);
        if (s % 20 === 0) plant(brush, verge, Y, Z, 2, 2.3);
      }
    }
  }
}

function chunk(start) {
  current = [];
  const root = group(() => {
    function plant(geo, X, Y, Z, H, W) {
      for (const a of [0.31, 1.88])
        part(geo, 0xffffff, X, Y + H * 0.5, Z, W, H, 1, a);
    }
    function palm(X, Y, Z, h) {
      plant(palmLeaves, X, Y, Z, h, h * 0.65);
    }
    for (let s = start; s < start + 200; s += 5) {
      const m = s + 2.5,
        X = x(m),
        Y = y(m),
        Z = -m,
        w = width(m),
        n = lanes(m),
        j = segment(m),
        sea = !canyon && j >= 6 && m < 11520;
      const ang = -yaw(m),
        pitch = atan((y(s + 5) - y(s)) / 5),
        len = 5.04 / cos(pitch);
      const slab = (d, h, W, H, c, l = len) => {
        const tilt = R.camber(m);
        const roll = abs(d) <= w + 3.2 ? Math.atan(tilt) : 0;
        box(
          c,
          X + d,
          Y + h + tilt * clamp(d, -w - 3, w + 3),
          Z,
          W,
          H,
          l,
          0,
          roll,
          pitch,
        );
        if (canyon && m > R.bridgeStart) return;
        const items = batches["M" + cube.id].items;
        items[items.length - 1][0].elements[8] = Math.tan(ang) * l;
      };
      const bridge = canyon && s >= R.bridgeStart && s < R.bridgeEnd;
      const gap = R.overWater(s),
        tunnel = R.tunnelAt(m);
      if (R.crossing && s >= R.crossing[0] - 15 && s < R.crossing[0]) {
        for (const f of [-1, 1])
          box(
            0xffb31e,
            X + f * (w + 0.38),
            Y + 0.093,
            Z,
            0.54,
            0.14,
            5.05,
            0,
            0,
            pitch,
          );
      }
      // The exposed span is open below the ramp. Close the underside of
      // each approach and give the airborne camera a water surface to see.
      if (gap && s === R.crossing[0]) {
        const [takeoff, landing] = R.crossing,
          centre = (takeoff + landing) / 2;
        const level = y(centre) - 6;
        box(0x26596e, x(centre), level, -centre, 380, 0.4, 98);
        for (let i = 1; i <= 250; i++) {
          const n = Math.sin(i * 3.79);
          box(
            i % 5 ? 0x467987 : 0xe7a67c,
            x(centre) + n * 57,
            level + 0.23,
            -centre + Math.cos(i * 31) * 25,
            0.51 + 1.7 * Math.abs(n),
            0.024,
            0.095 + n * 0.045,
          );
        }
        for (const edge of R.crossing) {
          const z = edge === takeoff ? edge - 1 : edge + 1;
          box(0x514955, x(z), y(edge) - 0.86, -z, 2 * width(z) + 6, 1.53, 2.1);
          for (const f of [-1, 1]) {
            box(0x726169, x(z) + f * 5, y(edge) - 4, -z, 2.4, 8, 2);
            box(
              0xffb62f,
              x(edge) + f * (width(edge) + 1.4),
              y(edge) + 0.58,
              -edge,
              0.48,
              1.2,
              0.4,
            );
            light(
              x(edge) + f * (width(edge) + 1.4),
              y(edge) + 1.28,
              -edge,
              0.46,
              0.21,
              0.46,
              0xff5235,
            );
          }
        }
      }
      if (R.jumps.includes(s + 5) || R.jumps.includes(s + 10)) {
        // Paired takeoff lights and transverse launch bands on the ramp.
        for (const f of [-1, 1]) {
          slab(f * w * 0.72, 0.03, w * 0.46, 0.035, 0xf6ad24, 0.65);
          light(
            X + f * (w + 0.34),
            R.deckY(m, f * w) + 0.68,
            Z,
            0.2,
            0.18,
            3,
            0xff9324,
          );
        }
      }
      if (!gap) {
        for (let f of [-1, 1]) {
          slab(
            f * (w + 1.47),
            -0.14,
            3.14,
            0.25,
            canyon ? (j === 4 ? 0xbfc8d1 : 0x826553) : 0x565058,
          );
          if (
            !(vegas && (s < 380 || s > 5550 || R.rockFace(m, f))) &&
            !R.cuts.some(([a, b, k]) => s >= a && s < b && k === f)
          ) {
            slab(f * (w + 2.65), 0.63, 0.11, 0.32, 0x85838a);
            slab(f * (w + 2.65), 0.81, 0.14, 0.05, 0xb0a696);
            box(
              0x514d50,
              X + f * (w + 2.7),
              Y + R.camber(m) * f * (w + 2.7) + 0.36,
              Z,
              0.12,
              0.78,
              0.14,
            );
            if (s % 10 === 0)
              light(
                X + f * (w + 2.52),
                Y + R.camber(m) * f * (w + 2.52) + 0.71,
                Z,
                0.13,
                0.09,
                0.18,
                f < 0 ? 0xffb239 : 0xfffcee,
              );
          }
          if (R.pnwTrack) continue;
          if (bridge) {
            if (s % 15 === 0)
              box(0x514036, X + f * (w + 2), Y - 15, Z, 0.7, 30, 0.7);
            slab(f * (w + 2.52), 1.22, 0.16, 0.13, 0x735238, 5.8);
            if (s % 10 === 0)
              light(
                X + f * (w + 2.52),
                Y + 1.34,
                Z,
                0.16,
                0.14,
                0.18,
                0xffb239,
              );
          } else if (canyon && s > 6540 && s < 7040 && f > 0) {
            slab(0, -0.52, w * 2 + 5.5, 0.96, 0x443229);
            if (s % 10 === 0)
              for (const side of [-1, 1])
                box(0x4e433b, X + side * 4, Y - 17, Z, 0.84, 34, 0.84);
            // Keep the valley open inside the loop.
          } else if (!sea || f > 0) {
            if (!canyon || j !== 0 || f > 0)
              slab(
                f * (w + 76),
                canyon && j === 5 ? -23 : -0.71,
                147,
                canyon && j === 5 ? 45 : 0.88,
                vegas
                  ? s < 380 || s > 5550
                    ? 0x372538
                    : 0xb68a5a
                  : canyon
                    ? [
                        0xac6237, 0x9a5836, 0x495034, 0xab843f, 0xb6c3d6,
                        0x293c35,
                      ][j]
                    : 0x554942,
              );
          } else slab(-133, -2.8, 245, 0.3, 0x397794);
        }
      }
      if (R.pnwTrack) {
        forestBlock(s, X, Y, Z, w, j, slab, plant);
        continue;
      }
      if (vegas) {
        for (const side of [-1, 1])
          if (R.rockFace(m, side)) {
            const edge = (z) => x(z) + side * (width(z) + R.rockOffset);
            const h = 10 + 2.5 * sin(m * 0.08 + side) + 1.2 * sin(m * 0.43);
            part(
              cliff,
              0x945c3e,
              (edge(s) + edge(s + 5)) * 0.5 + side * 4,
              Y + h * 0.5 - 1,
              Z,
              8,
              h,
              5.1,
            );
            batches["M" + cliff.id].items.at(-1)[0].elements[8] =
              (edge(s) - edge(s + 5)) * 1.02;
          }
        vegasBlock({
          quiet,
          mobile: matchMedia("(pointer: coarse)").matches,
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
        });
        continue;
      }
      if (bridge) {
        // A safe radial offset on the spiral can still put a boulder or
        // tree across its straight approach or exit. Check both decks in
        // world space, including the deformed stone's maximum radius.
        function clearDecks(offset, radius) {
          const [cx, cz] = R.world(m, offset);
          const span = R.bridgeEnd - R.bridgeStart;
          for (let z = -cz - radius - 1; z <= -cz + radius + 1; z++) {
            const station = z <= R.bridgeStart ? z : z + span;
            if (abs(cx - x(station)) < width(station) + radius + 2)
              return false;
          }
          return true;
        }
        if (s % 20 === 0 && clearDecks(-48, 29)) {
          const h = 17 + 10 * sin(s);
          part(stone, 0x564f48, X - 48, Y - 7, Z, 23, h, 25);
        }
        slab(0, -0.43, w * 2 + 5.6, 0.78, 0x574638, 5.9);
        if (s % 10 === 0) {
          if (clearDecks(-18, 14))
            part(stone, 0x313735, X - 18, Y - 22, Z, 8, 16 + 6 * sin(s), 12);
          if (clearDecks(-13, 5)) plant(fir, X - 13, Y - 12, Z, 16, 9);
        }
        if (s === 6760) box(0x15221e, X + 47, Y - 32, Z, 320, 3, 320);
      }
      if (tunnel) {
        slab(0, 8, 26, 1, 0x534f4a);
        for (let f of [-1, 1]) {
          slab((w + 3.25) * f, 3.6, 1, 8, 0x797776);
          slab((w + 2.68) * f, 1.25, 0.07, 0.07, 0xe5b55d);
          if (s % 10 === 0) {
            box(0x49454b, X + f * (w + 2.69), Y + 4, Z, 0.29, 8, 0.42);
            light(X + f * (w + 2.46), Y + 1.6, Z, 0.12, 0.24, 0.16, 0xffd693);
          }
          light(X + 4 * f, Y + 6.9, Z, 1, 0.25, 3.4, 0xffae44);
        }
        if (canyon && [3070, 6450, 7150].includes(s))
          sign(
            s - 1,
            0,
            8.4,
            13,
            1.85,
            s === 3070
              ? "WOLF CREEK PASS"
              : s === 6450
                ? "NEEDLES HIGHWAY"
                : "IRON MOUNTAIN ROAD",
          );
        if (s === 11700) sign(s - 1, 0, 8.2, 12, 1.9, "GAVIOTA  TUNNEL");
      }
      if (canyon) {
        if ([1580, 2700, 4420, 6300].includes(s)) {
          box(ink, X - w - 3, Y + 1.8, Z, 0.19, 3.6, 0.19);
          sign(
            s,
            -w - 3,
            3.7,
            6,
            1.8,
            {
              1580: "NEW MEXICO",
              2700: "COLORADO",
              4420: "WYOMING",
              6300: "SOUTH DAKOTA",
            }[s],
          );
        }
        if (s === 2480) {
          const d = w + 15;
          box(0x302d31, X + d, Y + 3, Z, 16, 6, 18);
          light(X + d, Y + 6, Z, 16.3, 0.36, 18.3, 0xff4230);
          for (let k = -2; k < 3; k++)
            light(X + d + k * 2.8, Y + 2.5, Z + 9.1, 2, 2, 0.18, 0xffcb86);
          sign(s - 11, d, 8, 8, 2.6, "GAS   24H", "#552138", "#ffb079");
        }
        if (!tunnel && !bridge && s < 7145) {
          for (const f of [-1, 1]) {
            if (s >= 6530 && s < 7060 && f === 1) continue;
            const r = abs(sin(s * 14.173 + f * 2)),
              d = X + f * (w + 5 + 7 * r);
            if (j < 4 && !(j === 0 && f < 0)) {
              plant(
                brush,
                X + f * (w + 3.95 + 3 * r),
                Y - 0.32,
                Z,
                1.4 + r * 1.9,
                1.5 + r * 2.7,
              );
            }
            if (j < 2) {
              if (f === -1 && j === 0) continue;
              part(
                stone,
                0x9b5339,
                d + f * 4,
                Y - 0.25,
                Z,
                1 + r * 3,
                0.23 + r * r * 2,
                2.3,
              );
              if ((s % 65 === 0 || s % 85 === 0) && r > 0.12 && s > 35) {
                const h = 8 + 43 * r;
                for (let k = 0; k < 6; k++)
                  part(
                    mesa,
                    k % 2 ? 0xa65735 : 0xc3784d,
                    X + f * (45 + 12 * r + k * 1.35),
                    Y + h * (0.066 + k * 0.15) - 1,
                    Z,
                    26 - k * (3 + r),
                    h * 0.28,
                    23 - k * 2.9,
                    r,
                  );
              }
            } else if (j === 3) {
              if (s % 60 === 0) {
                part(pole, 0xd6d2cc, d + f * 36, Y + 14, Z, 0.36, 28, 0.36);
                for (let k = 0; k < 3; k++) {
                  const a = k * 2.094 + s;
                  box(
                    0xe8e3d9,
                    d + f * 36 + 7 * sin(a),
                    Y + 28 + 7 * cos(a),
                    Z,
                    1,
                    14,
                    0.22,
                    0,
                    -a,
                  );
                }
              }
              box(0x654630, d, Y + 0.6, Z, 0.18, 1.4, 0.18);
            } else {
              if (
                s % 20 === 0 &&
                s < 7050 &&
                !(j === 5 && s > 6510 && s < 6850)
              ) {
                const h = j === 5 ? 5 + 24 * r : 9 + 17 * r;
                part(
                  stone,
                  0x847975,
                  X + f * (j === 5 ? 19 : 36),
                  Y + 3,
                  Z,
                  j === 5 ? 6 : 17,
                  h,
                  15,
                );
              }
              for (let k = 0; k < 3; k++) {
                const H = 4 + 9 * abs(sin(s + f + k)),
                  px = d + f * k * 4;
                plant(j === 4 ? frost : fir, px, Y - 0.4, Z, H, H * 0.64);
              }
            }
          }
        }
        if (R.crossings.includes(s + 105)) {
          box(ink, X + w + 3, Y + 1.6, Z, 0.16, 3.4, 0.16);
          sign(
            s,
            w + 3,
            3.1,
            4,
            1.7,
            s < 6200 ? "ELK  XING" : "BISON  XING",
            "#fcb735",
            "#16151a",
          );
        }
        if (s === 1150 || s === 2140 || s === 5200) {
          const side = s === 1150 ? -1 : 1;
          for (let k = 0; k < 12; k++)
            part(
              mesa,
              s === 5200 ? 0x867669 : 0x9f5239,
              X + side * (75 + 12 * cos(k * 0.524)),
              Y + 17,
              Z + 12 * sin(k * 0.524),
              8,
              64 + (s === 5200 ? 2 : 14) * sin(k * 5),
              9,
              k,
            );
        }
        continue;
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
              D = X + f * (30 + 14 * cos(s * 0.51) ** 2);
            if (j < 2) {
              const tint = f > 0 ? 0xff5735 : 0x66deff;
              for (let k = 0; k < 4; k++) {
                const depth = 4 + k * 4;
                box(
                  0x232532,
                  D - f * 9.7,
                  Y + 1.1,
                  Z - 8 + depth,
                  0.72,
                  3.6,
                  0.36,
                );
                light(
                  D - f * 9.91,
                  Y + 1.55,
                  Z - 9.9 + depth,
                  0.28,
                  1.82,
                  2.96,
                  k === 1 ? tint : 0xffce8c,
                );
              }
              box(0x232532, D - f * 10, Y + 3.18, Z, 2.5, 0.35, 19);
              if (j === 0) {
                for (let k = 0; k < 3; k++)
                  box(
                    0x293140,
                    D + 4 * Math.sin(k + s),
                    Y + H + 2.8,
                    Z + k * 3,
                    5,
                    2,
                    2.6,
                  );
                part(pole, ink, D, Y + H + 6, Z, 0.12, 11, 0.12);
                light(D, Y + H + 11.6, Z, 0.33, 0.33, 0.33, 0xff270f);
                if (s % 100 === 0)
                  sign(
                    s - 10,
                    D - X,
                    9,
                    14,
                    3.5,
                    f > 0 ? "M O T E L" : "A U R O R A",
                    "#0c152b",
                    f > 0 ? "#ff725b" : "#72efff",
                  );
              }
            }
            part(tower, 0x57506a, D, Y + H / 2 - 1, Z, 19, H + 2, 19);
            for (let k = 0; k < 3; k++)
              light(
                D - f * 9.54,
                Y + 3 + k * 0.28,
                Z,
                0.12,
                0.11,
                18,
                f > 0 ? 0xff5239 : 0x72dcff,
              );
            if (j === 0)
              light(
                D - f * 9.58,
                Y + H * 0.52,
                Z + 9.55,
                0.32,
                H,
                0.22,
                f > 0 ? 0xff7851 : 0x93dfff,
              );
            box(j === 7 ? 0xb94a35 : ink, D, Y + H + 1, Z, 20, 1.7, 20);
            if (j === 0)
              part(
                tower,
                0x555577,
                D + f * 29,
                Y + H * 0.56,
                Z - 8,
                22,
                H * 1.3,
                24,
              );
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
            plant(brush, X + f * (w + 6), Y - 0.6, Z, 4, 5);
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
    reserveForks();
    forkRoad(start, plant);
  });
  scene.add(root);
  const asphalt = pavement(R, start);
  scene.add(asphalt);
  current.push(root, asphalt);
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
let details = [];
function buildDetails() {
  current = [];
  const detail = group(() => {
    if (R.pnwTrack) {
      sign(2860, 0, 6.4, 10, 1.46, "BRIDGE OUT   •   72 MPH", "#953d16");
      for (const f of [-1, 1])
        box(0x655040, x(2860) + f * 8, y(2860) + 3.3, -2860, 0.3, 6.9, 0.3);
      box(0x51453e, x(2860), y(2860) + 6.6, -2860.25, 16.3, 0.34, 0.3);
    }
    for (const [s, msg] of R.pnwTrack
      ? [
          [60, "CANNON BEACH"],
          [938, "US 26 EAST"],
          [1530, "EDWARDS TUNNEL"],
          [2200, "VISTA RIDGE"],
          [2730, "PORTLAND"],
          [3210, "I-84 EAST"],
          [3550, "CROWN POINT"],
          [4070, "MULTNOMAH FALLS"],
          [4650, "LIFT BRIDGE"],
          [5020, "WASHINGTON"],
          [5520, "I-5 NORTH"],
          [6070, "SEATTLE"],
          [6560, "SOUND VIEW PIER"],
        ]
      : vegas
        ? []
        : canyon
          ? [
              [220, "GRAND CANYON"],
              [960, "MONUMENT VALLEY"],
              [1610, "SHIPROCK"],
              [2590, "COLORADO"],
              [3275, "SUMMIT"],
              [4050, "HIGH PLAINS"],
              [4970, "DEVILS TOWER"],
              [5380, "BIGHORN RANGE"],
              [6300, "BLACK HILLS"],
              [6540, "CRAZY HORSE MEMORIAL"],
            ]
          : landmarks) {
      if (R.forkAt(s)?.side === 1) continue;
      const d = width(s) + 10;
      box(ink, x(s) + d, y(s) + 4, -s, 0.6, 8, 0.6);
      sign(
        s,
        d,
        9,
        16,
        4,
        msg,
        s % 3 ? "#992959" : "#26306b",
        "#ffeda8",
        -0.32,
      );
    }
    for (const [i, s] of gates.entries()) {
      const d = width(s) + 1;
      for (let f of [-1, 1])
        box(ink, x(s) + f * d, y(s) + 4, -s, 0.65, 8, 0.74);
      sign(
        s,
        0,
        7.6,
        d * 2 + 1,
        2.45,
        i === 5
          ? R.pnwTrack
            ? "FINISH • SEATTLE"
            : vegas
              ? "FINISH • LAS VEGAS"
              : canyon
                ? "FINISH • BLACK HILLS"
                : "FINISH • GAVIOTA"
          : "CP " + (i + 1) + "   +" + R.bonus[i] + " SEC",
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
    for (const [s, d, k] of R.obstacles) {
      const X = x(s) + d,
        Y = y(s);
      if (k === "rock") part(rock, 0x503a43, X, Y + 0.7, -s, 1.3, 1, 1);
      else if (k === "water") box(0x559ebb, X, Y + 0.04, -s, 4, 0.04, 9);
    }
    if (canyon || vegas || R.pnwTrack) return;
    for (let j = 0; j < 6; j++)
      part(
        rock,
        0xffdcac,
        x(1710) + R.branch(R.forkAt(1710), 1710).center + 25,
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
  details = [...current, detail];
}
const patrol = vehicle(0x23202a, "patrol");
let parked = R.patrol;
patrol.position.set(x(parked.s) + parked.d, y(parked.s), -parked.s);
patrol.rotation.y = -yaw(parked.s);
scene.add(patrol);
// Moving shapes use the ordinary lit material instead of static terrain coordinates.
const actorBall = new T.IcosahedronGeometry(1, 1);
const heli = group(() => {
  part(actorBall, ink, 0, 0, 0, 1.5, 1.35, 3);
  box(ink, 0, 0.27, 4, 0.44, 0.44, 6);
  box(ink, 0, 1, 6, 0.2, 2, 0.7);
  light(0, -0.4, -2.87, 0.44, 0.36, 0.3, 0xffcc00);
});
const rotor = group(() => box(ink, 0, 1.51, 0, 12, 0.08, 0.2));
heli.add(rotor);
scene.add(heli);
// Reuse the small set of moving scenery batches between races.
const actors = new Map();
function animateShows(g) {
  for (const o of actors.values()) o.visible = false;
  const quiet = g.opts.motion,
    t = quiet ? 0 : g.t / 60;
  for (const frame of R.live(g)) {
    const { e, z, d, type, side, h, angle, yaw: heading, u } = frame;
    const gold = g.golden || g.tricks >= 3;
    const count = type === "fireworks" && !g.opts.flash ? 4 : 1;
    for (let i = 0; i < count; i++) {
      const key = type + i + gold;
      if (!actors.has(key)) {
        const obj = group(() =>
          buildShow(
            type,
            gold,
            (shape, c, X, Y, Z, w, H, l, ry = 0, rz = 0) => {
              part(
                { pole, pine, round: actorBall }[shape] || cube,
                c,
                X,
                Y,
                Z,
                w,
                H,
                l,
                ry,
                rz,
                0,
                shape === "light",
              );
            },
          ),
        );
        if (type === "dust") {
          obj.children[0].material = new T.MeshBasicMaterial({
            transparent: true,
            opacity: 0.21,
            depthWrite: false,
          });
        }
        actors.set(key, obj);
        scene.add(obj);
      }
      const obj = actors.get(key);
      obj.visible = true;
      obj.position.set(x(z) + d, R.deckY(z, d) + h, -z);
      obj.rotation.set(0, -yaw(z) + heading, angle, "YXZ");
      obj.scale.set(1, 1, 1);
      if (type === "collapse") {
        obj.rotation.z = 0;
        obj.scale.x = Math.max(0.01, u);
        obj.rotation.x =
          atan((y(z + 5) - y(z - 5)) / 10) + 0.04 * u * sin(t * 6);
        obj.position.y += 0.09 * u;
      }
      if (type === "flood") {
        obj.scale.x = side;
        obj.scale.y = 1 + 0.12 * sin(t * 12);
      }
      if (type === "fireworks") {
        const phase = quiet || g.opts.flash ? 0.72 : (t * 0.61 + i * 0.27) % 1;
        obj.position.x += (i - 1.5) * 24;
        obj.position.y += i * 5 - 12 * phase * phase;
        obj.scale.setScalar(0.035 + sin(phase * PI) * (0.65 + 0.22 * i));
      }
      if (type === "fans") {
        obj.position.y += abs(sin(t * 6)) * (e.won ? 0.46 : 0.18);
        // A second, downstream display stays readable after scoring.
        const msg = e.won ? "CROWD +18" : "DRIFT HERE";
        const board = "panel" + msg + side;
        if (!actors.has(board)) {
          const panel = sign(
            z,
            d,
            5.4,
            11,
            2.4,
            msg,
            "#16082a",
            e.won ? "#83ff96" : "#ffdd49",
            0,
            false,
            true,
          );
          const bracket = group(() => {
            box(0x3f4956, 0, 0, -0.23, 11.1, 2.5, 0.4);
            box(0x5d6674, side * 5, -3.6, -0.24, 0.37, 7.3, 0.4);
          });
          bracket.scale.set(1 / 11, 1 / 2.4, 1);
          panel.add(bracket);
          actors.set(board, panel);
        }
        const panel = actors.get(board);
        panel.visible = true;
        panel.position.set(
          x(z + 35) + side * (width(z + 35) - 1),
          y(z + 35) + 6.5,
          -z - 35,
        );
        panel.rotation.y = -yaw(z + 35) - side * 0.29;
      }
    }
  }
}
const phantom = vehicle(0x66efff, "ghost");
const glass = new T.MeshBasicMaterial({
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
});
phantom.children.forEach((m) => (m.material = glass));
scene.add(phantom);
// One low-resolution rear view supplies moving scenery to the player's paint.
// Skip this extra pass when the adaptive renderer is reducing GPU work.
const probe = new T.PerspectiveCamera(114, 2, 0.25, 510);
const paintTarget = new T.WebGLRenderTarget(320, 160);
let reflectedRace,
  reflectedTick = -1;
function paintReflections(g) {
  const u = player.children[0].material.uniforms;
  u.live.value = 0;
  if (!player.visible || scale < 0.86 || direct || g.opts.motion) return;
  if (reflectedRace !== g || g.t - reflectedTick >= 4 || g.t < reflectedTick) {
    probe.position.copy(player.position);
    probe.position.y += 1.12;
    probe.rotation.set(0.08, player.rotation.y + PI, 0, "YXZ");
    probe.updateMatrixWorld();
    u.probeView.value.multiplyMatrices(
      probe.projectionMatrix,
      probe.matrixWorldInverse,
    );
    sky.position.copy(probe.position);
    player.visible = false;
    try {
      gl.setRenderTarget(paintTarget);
      gl.render(scene, probe);
    } finally {
      gl.setRenderTarget(null);
      player.visible = true;
    }
    reflectedRace = g;
    reflectedTick = g.t;
  }
  u.live.value = 1;
  u.scenery.value = paintTarget.texture;
}
let lastFrame = 0,
  frames = 0,
  stamp = performance.now();
export function render(g, view, look, intro, ghost) {
  if (lastRace !== g) {
    lastRace = g;
    checkFrame = true;
  }
  const selected = g.opts.quality || "auto";
  if (quality !== selected) {
    quality = selected;
    scale = direct ? 0.55 : quality === "performance" ? 0.69 : 1;
    frames = 0;
    pendingResize = true;
  }
  // setSize clears the drawing buffer. Resize before rendering, never after.
  if (pendingResize) {
    resize();
    pendingResize = false;
  }

  if (
    !details.length ||
    R.id !== g.track ||
    ((vegas || R.pnwTrack) && quiet !== !!g.opts.quietStreets)
  ) {
    for (const arr of chunks.values()) dispose(arr);
    chunks.clear();
    dispose(details);
    canyon = g.track === "canyon";
    vegas = g.track === "vegas";
    quiet = !!g.opts.quietStreets;
    R =
      g.track === "pnw"
        ? Rush.pnw
        : vegas
          ? Rush.vegas
          : canyon
            ? Rush.canyon
            : Rush;
    ({ x, y, width, yaw, lanes, segment, gates, posts, clamp } = R);
    buildDetails();
    parked = R.patrol;
    patrol.position.set(x(parked.s) + parked.d, y(parked.s), -parked.s);
    patrol.rotation.y = -yaw(parked.s);
  }
  phantom.visible =
    !!ghost &&
    !ghost.done &&
    Math.abs(ghost.s - g.s) > 7 &&
    ![...g.traffic, ...g.rivals, parked].some((car) =>
      R.contact(ghost, ghost, car),
    );
  if (phantom.visible) {
    phantom.position.set(
      x(ghost.s) + ghost.d,
      R.roadY(ghost) + R.camber(ghost.s) * ghost.d + ghost.h,
      -ghost.s,
    );
    phantom.rotation.y = -yaw(ghost.s);
    wrap(phantom);
  }
  const s = g.s,
    D = g.d,
    X = x(s) + D,
    Y = R.roadY(g),
    a = R.roadYaw(g),
    o = g.opts;
  const climate = R.seeded || canyon ? R.weather(g) : {};
  const phase = R.pnwTrack
    ? climate.phase
    : vegas
      ? climate.night
        ? 1
        : clamp((s - 3920) / 1660, 0, 1)
      : canyon
        ? g.modifier === 1
          ? 1
          : clamp((s - 3900) / 1400, 0, 1)
        : clamp((s - 1800) / 9800, 0, 0.6);
  const tunnel = R.tunnelAt(s) || !!(g.route && R.branch(g.route, s).covered),
    fog = s > 9140 && s < 9380;
  scene.fog.color.set(
    tunnel ? 0x292434 : climate.dust ? 0xcd8650 : fog ? 0xc2bcd2 : 0xf9b984,
  );
  if (!climate.dust && !tunnel)
    scene.fog.color.lerp(color.set(0x303d5e), phase);
  scene.fog.near = tunnel
    ? 65
    : climate.dust
      ? o.reducedWeather
        ? 145
        : 80
      : 110;
  scene.fog.far = tunnel
    ? 231
    : fog
      ? 148
      : climate.dust && !o.reducedWeather
        ? 250
        : 410;
  if (vegas) {
    const storm = climate.intensity * (o.reducedWeather ? 0.42 : 1);
    scene.fog.near = 100 - storm * 60;
    scene.fog.far = 452 - storm * 241;
    scene.fog.color
      .set(0xffc285)
      .lerp(color.set(0x301657), phase)
      .lerp(color.set(climate.rain ? 0x61718d : 0xc78951), storm);
    vegasLights(g, phase);
  }
  if (R.pnwTrack && !tunnel) {
    const density = climate.fog * (o.lightFog ? 0.24 : 1);
    scene.fog.color
      .set(0xacc5cc)
      .lerp(color.set(0xffb070), Math.max(0, 1 - abs(s - 5250) / 730))
      .lerp(color.set(0x132438), phase * phase);
    scene.fog.near = 90 - density * 61;
    scene.fog.far = 430 - density * 213 - climate.intensity * 38;
  }
  // Stream a longer approach on unobstructed descents only.
  const vista =
    !tunnel &&
    !look &&
    !climate.fog &&
    !climate.dust &&
    R.jumps.some((j) => s >= j - 100 && s < j + 330);
  if (vista) scene.fog.far = Math.max(scene.fog.far, scale > 0.7 ? 830 : 540);
  sun.intensity = tunnel ? 0.35 : 2.25 - phase * 1.97;
  fill.intensity = tunnel ? 0.88 : 1.39 - phase * (o.bright ? 0.29 : 0.95);
  if (g.route && tunnel) {
    fill.intensity = 1.72;
    sun.intensity = 0.88;
  }
  if (R.pnwTrack && tunnel && o.softTunnel !== false) {
    const [a, b] = R.tunnels.find(([a, b]) => s >= a && s < b);
    const fade = Math.min(1, (s - a) / 30, (b - s) / 30);
    sun.intensity = 1.95 - 1.6 * fade;
    fill.intensity = 1.29 - 0.41 * fade;
  }
  const dark = phase * (o.bright ? 0.66 : 1);
  vehicleLighting(
    dark,
    tunnel,
    scene.fog,
    R.pnwTrack
      ? photos.pnw
      : vegas
        ? climate.night
          ? photos.vegas
          : photos.canyon
        : canyon
          ? climate.night
            ? photos.finish
            : photos.canyon
          : photos.hero,
    vegas ? (s > 5510 ? 1 : 0) : !canyon && s < 2980 ? 1 : 0,
  );
  lighting(R, g, climate, dark, tunnel, scene.fog);
  animateShows(g);
  forestMotion(g);
  debris(g);
  roadside(scene, R, g);
  wildlife(g);
  lamps(g, climate, tunnel);
  const base = floor(s / 200) * 200;
  const ahead = vista ? (scale > 0.7 ? 1000 : 600) : 400;
  for (let z = base - 400; z <= base + ahead; z += 200)
    if (!chunks.has(z)) chunk(z);
  for (const [k, arr] of chunks)
    if (k < base - 400 || k > base + ahead) {
      dispose(arr);
      chunks.delete(k);
    }
  heli.visible = !R.pnwTrack && !vegas && !canyon && s < 2950;
  heli.position.set(
    x(s + 49) + 10 * sin(s / 120),
    y(s + 49) + 16 - 9 * clamp(1 - abs(s - 2460) / 240, 0, 1),
    -s - 49,
  );
  rotor.rotation.y = g.t * 0.63;
  const used = {};
  for (const car of [...g.rivals, ...g.traffic, ...R.parking]) {
    const z = car.s;
    if (abs(s - z) > 400) {
      if (car.ai) drivers[car.i].visible = false;
      continue;
    }
    let obj;
    if (car.ai) obj = drivers[car.i];
    else {
      const type = car.logger
        ? "logger"
        : car.bus
          ? "bus"
          : car.limo
            ? "limo"
            : car.taxi
              ? "taxi"
              : car.truck
                ? "truck"
                : car.van
                  ? "van"
                  : "road";
      const key = type + (car.i % 4);
      const list = (pool[key] ??= []);
      const idx = used[key] ?? 0;
      used[key] = idx + 1;
      if (!list[idx]) {
        list[idx] = vehicle(
          car.taxi
            ? 0xffac09
            : car.limo
              ? 0x202236
              : car.bus
                ? 0xb31868
                : [0x95d2e4, 0xd1b8a7, 0x727896, 0xfce5c1][car.i % 4],
          car.logger ? "truck" : type,
          car.i % 2,
        );
        if (car.logger)
          list[idx].add(
            group(() => {
              for (let i = -1; i <= 1; i++)
                part(
                  pole,
                  0x8f5226,
                  i * 0.64,
                  3.25,
                  0,
                  0.32,
                  6,
                  0.32,
                  0,
                  0,
                  PI / 2,
                );
            }),
          );
        scene.add(list[idx]);
      }
      obj = list[idx];
      if (car.logger) {
        if (!obj.userData.warning) {
          const lamps = group(() => {
            for (const f of [-1, 1])
              light(f * 0.94, 2.86, 3.05, 0.29, 0.32, 0.12, 0xffae00);
          });
          obj.userData.warning = lamps;
          obj.add(lamps);
        }
        obj.userData.warning.visible =
          g.t < car.flashUntil && (o.flash || g.t % 36 < 19);
      }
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
    obj.scale.z = car.limo ? 1.24 : 1;
    const lift = R.overWater(z)
      ? Math.sin((PI * (z - R.crossing[0])) / (R.crossing[1] - R.crossing[0])) *
        1.1
      : 0;
    obj.position.set(
      x(z) + car.d,
      R.roadY(car) + R.camber(z) * car.d + lift + (car.lift || 0),
      -z,
    );
    obj.rotation.set(
      atan((R.roadY(car, z + 4) - R.roadY(car)) / 4),
      -R.roadYaw(car) + (car.fixed ? car.parkAngle : car.v < 0 ? PI : 0),
      atan(R.camber(z)) + (o.motion ? 0 : (car.lift || 0) * 0.24),
      "YXZ",
    );
    wrap(obj);
    obj.userData.drive(
      abs(z - s),
      z / 0.35,
      car.v >= 0 && car.v < car.cruise - 2,
    );
  }
  for (const key in pool)
    for (let i = used[key] || 0; i < pool[key].length; i++)
      pool[key][i].visible = false;
  const spin = o.motion ? 0 : g.spin;
  if (player !== players[g.car]) {
    scene.remove(player);
    player = players[g.car];
    scene.add(player);
  }
  const trick = o.motion ? 0 : g.roll * 2 * PI;
  const wheelie = o.motion || g.flight ? 0 : 0.29 * sin((PI * g.mini) / 0.55);
  const lean = o.motion ? 0 : g.lean * 0.53;
  player.visible = view !== 2 && !look;
  player.position.set(
    X,
    Y +
      R.camber(s) * D +
      g.h +
      1.54 * wheelie +
      0.94 * abs(lean) +
      0.68 * (1 - cos(trick)) +
      (g.effect === "flip" ? sin((spin * Math.PI) / 1.5) * 0.97 : 0),
    -s,
  );
  player.rotation.set(
    g.flight && !o.motion
      ? g.pitch + trick
      : atan((R.roadY(g, s + 4) - Y) / 4) + wheelie,
    -a - R.bodyAngle(g, spin),
    atan(R.camber(s)) +
      (g.effect === "flip"
        ? spin * 4.19 * g.damageSide
        : o.motion
          ? 0
          : g.bank + lean),
    "YXZ",
  );
  wrap(player);
  player.userData.drive(
    0,
    s / 0.35,
    !!(g.prev & 2),
    g.h < 0.15 && !g.spin && !g.mini,
    g,
  );
  const dist = look ? -1.6 : view === 2 ? -0.72 : view === 1 ? 12 : 7.16;
  const height = look
    ? 1.5
    : view === 2
      ? 1.36
      : view === 1 && !tunnel && !g.route
        ? 6.1
        : 2.54;
  const dir = look ? -1 : 1;
  const far = s + dir * 31;
  cam.position.set(
    X - dist * sin(a) + intro * 12,
    Y +
      R.camber(s) * D +
      height +
      (R.pnwTrack && !o.motion && g.nw.vista > g.t
        ? 1.45 * sin((PI * (g.nw.vista - g.t)) / 180)
        : 0) +
      g.h * 0.73 +
      intro * 12,
    -s + dist * cos(a) + intro * 8,
  );
  cam.lookAt(
    x(far) +
      (g.route
        ? R.branch(g.route, far).center +
          (D - R.branch(g.route, s).center) * 0.82
        : D * 0.82),
    Y +
      height +
      (R.roadY(g, far) - Y) * 0.86 -
      (view === 1 ? 8 : view === 2 ? 2 : 3.9),
    -far,
  );
  if (canyon && s > R.bridgeStart - 40) {
    const angle = a + R.bridgeAngle(s);
    const [px, pz] = R.world(s, D);
    cam.position.x = px - dist * sin(angle);
    cam.position.z = pz + dist * cos(angle);
    const ahead = s + dir * 13;
    const [tx, tz] = R.world(ahead, D * 0.87);
    cam.lookAt(
      tx,
      Y +
        height +
        (y(ahead) - Y) * 0.84 -
        (view === 1 ? 3.9 : view === 2 ? 1 : 2.1),
      tz,
    );
  }
  if (!o.motion) cam.rotateZ(0.38 * atan(R.camber(s)));
  const drama =
    o.motion || view === 2 || look ? 0 : Math.max(0, (g.impact - 0.38) / 0.62);
  if (drama > 0) {
    cam.translateZ(drama * 2.45);
    cam.translateX(drama * g.damageSide * 0.95);
    cam.rotateZ(drama * g.damageSide * 0.094);
    cam.rotateY(drama * g.damageSide * 0.104);
  }
  const rush = o.motion || look ? 0 : clamp((g.v - 62.6) / 16, 0, 1);
  if (view !== 2 && !look && !o.motion) {
    cam.translateZ(rush * 0.92 + sin(PI * g.roll) * 2.35);
    cam.rotateZ(-0.12 * lean);
  }
  cam.fov =
    7 * rush +
    (cam.aspect < 1 ? 80 : 62) +
    (o.motion
      ? 0
      : Math.min(
          12,
          g.v * 0.105 +
            (g.nitro
              ? 5
              : g.sling
                ? 4 *
                  Math.min(
                    1,
                    g.sling / 24,
                    (g.slingDuration + 1 - g.sling) / 12,
                  )
                : 0),
        ));
  cam.updateProjectionMatrix();
  trails(scene, R, g, player);
  paintReflections(g);
  drawWorld(gl, scene, cam, R, g, scale);
  if (checkFrame && !document.hidden) {
    let visible = visibleFrame();
    if (!visible && !direct) {
      // Retain the 3D cars and scenery, skipping MSAA resolve, reflections and bloom.
      direct = true;
      scale = 0.55;
      resize();
      gl.setRenderTarget(null);
      drawWorld(gl, scene, cam, R, g, scale);
      console.warn("Retrying with direct 3D rendering");
      visible = visibleFrame();
    }
    if (!visible) throw Error("WebGL produced a blank frame");
    checkFrame = false;
  }
  if (view === 2 && !look) cockpit(gl, g, tunnel ? 1 : dark);
  const now = performance.now();
  if (now - lastFrame > 1100 || !frames) {
    stamp = now;
    frames = 0;
  }
  lastFrame = now;
  if (++frames === 30 || now - stamp >= 850) {
    const fps = (1000 * (frames - 1)) / (now - stamp);
    if (quality === "auto" && fps < 39 && scale > 0.6) {
      scale = Math.max(0.55, scale - 0.15);
      pendingResize = true;
    }
    stamp = performance.now();
    frames = 0;
  }
}
function dispose(items) {
  for (const obj of items) {
    scene.remove(obj);
    if (obj.layers.isEnabled(1)) obj.geometry.dispose();
    obj.traverse((m) => {
      if (m.isInstancedMesh) m.dispose();
    });
  }
}
const animals = new Map();
function wildlife(g) {
  for (const obj of animals.values()) obj.visible = false;
  g.herd.forEach(({ s, d, side, age, bison, bull }, i) => {
    const id = [i, bison, bull, g.opts.cones].join("/");
    if (!animals.has(id)) {
      const obj = group(() => {
        if (g.opts.cones) {
          part(pine, 0xff6623, 0, 0.78, 0, 0.72, 1.56, 0.72);
          light(0, 0.74, 0, 0.72, 0.19, 0.72, 0xffffff);
          return;
        }
        const fur = bull ? 0x8f5b36 : bison ? 0x633f29 : 0xbf8051;
        part(actorBall, fur, 0, 1, 0, 1.08, bison ? 0.78 : 0.45, 0.47);
        part(actorBall, fur, 0.74, 1.36, 0, 0.34, 0.65, 0.3, 0, -0.43);
        part(actorBall, fur, 1.04, 1.78, 0, 0.41, 0.28, 0.26);
        if (bison) part(actorBall, 0x513224, 0.55, 1.4, 0, 0.54, 0.64, 0.52);
        for (const f of [-1, 1]) {
          part(
            pole,
            0xf9cc99,
            0.94,
            2,
            f * 0.27,
            0.04,
            bison ? 0.4 : 0.79,
            0.04,
            0,
            -0.12,
            f * 0.6,
          );
          light(1.17, 1.82, f * 0.236, 0.068, 0.06, 0.04, 0xffdd87);
          if (!bison)
            part(
              pole,
              0xe3bb79,
              1.075,
              2.18,
              f * 0.34,
              0.03,
              0.39,
              0.03,
              0,
              -0.75,
              f * 0.38,
            );
          if (bull)
            for (let k = 0; k < 3; k++)
              part(
                pole,
                0xe3bb79,
                0.82 - k * 0.11,
                2.25 + k * 0.09,
                f * (0.33 + k * 0.09),
                0.032,
                0.46,
                0.032,
                0,
                0.47,
                f * 0.22,
              );
          part(
            actorBall,
            fur,
            0.86,
            1.96,
            f * 0.19,
            0.085,
            0.14,
            0.06,
            0,
            0.31,
          );
        }
      });
      obj.userData.legs = [];
      if (!g.opts.cones)
        for (const f of [-1, 1])
          for (const k of [-1, 1]) {
            const leg = group(() =>
              part(
                pole,
                bison ? 0x483125 : 0x996343,
                0,
                -0.47,
                0,
                bison ? 0.115 : 0.075,
                0.99,
                0.085,
              ),
            );
            leg.position.set(k * 0.65, 0.97, f * 0.24);
            obj.userData.legs.push(leg);
            obj.add(leg);
          }
      scene.add(obj);
      animals.set(id, obj);
    }
    const obj = animals.get(id);
    obj.scale.setScalar(bull && !g.opts.cones ? 1.16 : 1);
    obj.userData.legs.forEach(
      (leg, i) =>
        (leg.rotation.z =
          (i === 0 || i === 3 ? 1 : -1) *
          (bison ? 0.12 : 0.44) *
          sin(age * 10)),
    );
    obj.visible = true;
    obj.position.set(x(s) + d, y(s) + 0.05 * abs(sin(age * 10)), -s);
    obj.rotation.y = side > 0 ? PI : 0;
    wrap(obj);
  });
}

// Additive halos soften the rear lights and improve oncoming visibility.
const halos = [];
const glowTexture = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 96;
  const ctx = c.getContext("2d"),
    grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [t, alpha] of [
    [0, 0.94],
    [0.12, 0.54],
    [0.33, 0.18],
    [0.7, 0.044],
    [1, 0],
  ])
    grad.addColorStop(t, "rgba(255,255,255," + alpha + ")");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);
  return new T.CanvasTexture(c);
})();
function lamps(g, climate, tunnel) {
  let index = 0;
  function bloom(X, Y, Z, size, c, alpha) {
    let obj = halos[index++];
    if (!obj) {
      obj = new T.Sprite(
        new T.SpriteMaterial({
          map: glowTexture,
          blending: T.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      );
      halos.push(obj);
      scene.add(obj);
    }
    obj.visible = true;
    obj.position.set(X, Y, Z);
    if (canyon) {
      const [px, pz] = R.world(-Z, X - x(-Z));
      obj.position.set(px, Y, pz);
    }
    obj.layers.set(1);
    obj.material.color.set(c);
    obj.material.opacity = alpha * (g.opts.flash ? 0.3 : 0.68);
    obj.scale.set(size, size * 0.76, 1);
  }
  for (const car of [g, ...g.rivals, ...g.traffic]) {
    const delta = car.s - g.s;
    if (car !== g && (delta < 3 || delta > 180)) continue;
    const oncoming = car.v < 0,
      z = car.s - (car.truck ? 3.6 : 2.36);
    const a = yaw(car.s);
    for (const f of [-1, 1])
      bloom(
        x(z) + car.d + 0.76 * f,
        y(z) + 0.82 + (car.h || 0),
        -z + 0.76 * f * sin(a),
        oncoming ? 3.6 : car === g ? 1.02 : 1.9,
        oncoming ? 0xffeacb : 0xff1d08,
        oncoming
          ? 0.92
          : car === g && g.prev & 2
            ? 0.91
            : car === g
              ? climate.night || tunnel
                ? 0.52
                : 0.19
              : climate.night || tunnel
                ? 0.72
                : 0.48,
      );
  }
  for (let i = index; i < halos.length; i++) halos[i].visible = false;
}
const hazards = [];
function debris(g) {
  hazards.forEach((m) => (m.visible = false));
  for (const item of g.debris) {
    const { s, d, type, age } = item;
    const brush = type === "brush",
      i = type === "log" ? 2 : +brush;
    if (!hazards[i]) {
      const mesh = group(() => {
        if (type === "log") {
          part(pole, 0x854524, 0, 0, 0, 0.43, 3.3, 0.43, 0, PI / 2);
          for (const f of [-1, 1])
            part(pole, 0xf1c78c, 1.66 * f, 0, 0, 0.39, 0.04, 0.39, 0, PI / 2);
        } else if (brush) {
          for (let j = 0; j < 47; j++)
            box(
              0xbd9055,
              sin(j) * 0.29,
              cos(j) * 0.25,
              sin(j * 1.68) * 0.34,
              0.032,
              0.87,
              0.038,
              j,
              j * 8,
              j * 2,
            );
        } else {
          part(actorBall, 0x9c7f65, 0, 0, 0, 0.89, 0.92, 0.8);
          for (let j = 0; j < 9; j++)
            part(
              actorBall,
              0x9a6143,
              1.13 * sin(j * 8),
              0.87 * cos(j * 8),
              sin(j) * 1.5,
              0.14,
              0.23,
              0.22,
            );
        }
      });
      scene.add(mesh);
      hazards[i] = mesh;
    }
    const m = hazards[i];
    m.visible = true;
    m.position.set(x(s) + d, y(s) + 0.82 + 0.37 * abs(sin(age * 6)), -s);
    if (type === "log") {
      m.position.y = y(s) + 0.45;
      m.rotation.x = age * 5;
    } else m.rotation.z = age * 4;
  }
}

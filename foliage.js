// Bake needle clusters and individual fronds once. Crossed cutouts retain a
// silhouette on bends without thousands of tiny meshes per tree.
import * as T from "./engine.js?v=rush4.10.0";
let seed = 11;
const rand = () =>
  ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
export const plants = new Map();
export function foliage(type) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const c = canvas.getContext("2d");
  function line(x, y, a, b, w, color) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(a, b);
    c.stroke();
  }
  if (type === "palm") {
    for (let j = 0; j < 615; j++) {
      const x = 254 + Math.sin(j * 0.005) * 14;
      line(
        x - 9,
        768 - j,
        x + 10,
        767 - j,
        2,
        "hsl(22,22%," + (12 + rand() * 14) + "%)",
      );
    }
    for (let j = 0; j < 34; j++) {
      const f = j % 2 ? 1 : -1,
        w = f * (62 + rand() * 180),
        h = rand() * 190 - 75;
      const arch = rand() * 89 + 54;
      for (let i = 0; i < 95; i++) {
        const t = i / 95,
          x = 255 + w * t,
          y = 155 + t * h - arch * Math.sin(t * 2.7);
        line(x, y, x + f * 4, y + 3, 4, "#222c1b");
        for (const side of [-1, 1]) {
          const length = (15 + rand() * 45) * Math.sin(t * 3);
          line(
            x,
            y,
            x + length * f * (1 - t),
            y + length * (side * 0.6 + 0.95),
            2,
            "hsl(96,30%," + (7 + j * 0.33 + rand() * 7) + "%)",
          );
        }
      }
    }
  } else if (type === "brush") {
    for (let i = 0; i < 5200; i++) {
      const t = rand() * 6.28,
        r = Math.sqrt(rand()),
        x = 256 + 231 * r * Math.sin(t),
        y = 700 + 71 * r * Math.cos(t) - rand() * 385 * (1 - r * r * 0.8);
      line(
        x,
        y,
        x + rand() * 26 - 13,
        y - 24,
        5,
        "hsl(" + (30 + rand() * 40) + ",28%," + (18 + rand() * 27) + "%)",
      );
    }
  } else {
    line(256, 770, 254, 118, 21, "#3f3428");
    for (let j = 0; j < 144; j++) {
      const t = (144 - j) / 144,
        base = 17 + t * 596 + rand() * 24;
      const length = (j % 2 ? 1 : -1) * (26 + t * 210) * (0.42 + 0.58 * rand());
      const light = rand() * 12 + 11;
      for (let k = 0; k < 60; k++) {
        const u = k / 60,
          x = 254 + length * u,
          y = base + t * (78 * u + 26 * Math.sin(u * 4));
        for (let i = 0; i < 7; i++) {
          const a =
            x + Math.sign(length) * rand() * (14 + t * 42) * (1 - u * 0.62);
          const b = y + (rand() - 0.46) * (28 + t * 64);
          line(x, y, a, b, 2.5, "hsl(149,33%," + (light + rand() * 7) + "%)");
          if (type === "snow" && b < y && rand() > 0.55)
            line(a - 5, b, a + 8, b - 3, 4, "#a6bbca");
        }
      }
    }
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry();
  plants.set(
    geo,
    new T.MeshLambertMaterial({
      map: texture,
      side: T.DoubleSide,
      alphaTest: 0.36,
    }),
  );
  return geo;
}

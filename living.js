// Shared local geometry. The WebGL renderer batches by material, while
// Canvas projects the same silhouettes from the roadside.
export function buildShow(type, gold, draw) {
  const yellow = 0xffad21,
    white = 0xfff6e2,
    red = 0xe73543,
    black = 0x192235,
    blue = 0x2a8499;
  const box = (...a) => draw("box", ...a),
    round = (...a) => draw("round", ...a),
    glow = (...a) => draw("light", ...a);
  const paint = gold ? yellow : red;
  const sides = [-1, 1];
  switch (type) {
    case "timber":
      draw("pole", 0x71361b, 0, 2.65, 0, 0.48, 5.4, 0.48);
      draw("pole", 0xffbe69, 0, 5.36, 0, 0.46, 0.05, 0.46);
      for (let i = 0; i < 5; i++)
        draw(
          "pine",
          i % 2 ? 0x153f2e : 0x29674a,
          0,
          3.6 + i * 0.56,
          0,
          1.85 - i * 0.25,
          2,
          1.85 - i * 0.25,
        );
      for (let i = 0; i < 9; i++)
        box(
          0x462719,
          0.44 * Math.cos(i * 2.8),
          1.6,
          0.44 * Math.sin(i * 2.8),
          0.07,
          3,
          0.09,
        );
      break;
    case "flood":
      box(0x258a9e, 0, 0.05, 0, 6.4, 0.15, 10);
      for (let i = 0; i < 48; i++) {
        const fall = i < 22;
        round(
          i % 3 ? 0x87cfdd : white,
          fall ? 2.4 + 0.31 * Math.sin(i) : 2.4 - (5.2 * ((i * 7) % 26)) / 26,
          fall ? 4 : 0.2,
          4.5 * Math.sin(i * 7.9),
          fall ? 0.38 : 0.95,
          fall ? 4.3 : 0.16,
          0.33,
        );
      }
      break;
    case "plane":
    case "floatplane":
      round(paint, 0, 0, 0, 0.96, 1, 5.2);
      round(black, 0, 0.56, -1, 0.88, 0.65, 1.68);
      box(white, 0, 0.6, 0, 14, 0.19, 1.68);
      box(paint, 0, 0.58, 4.5, 5, 0.18, 1.3);
      box(white, 0, 1.16, 4.4, 0.18, 2.3, 1.4);
      for (const f of sides) {
        glow(f < 0 ? red : 0x76ff9f, f * 6.9, 0.64, 0, 0.24, 0.28, 1.65);
        if (type === "floatplane") {
          box(black, f * 1.55, -0.6, 0, 0.22, 2.4, 0.28);
          round(white, f * 1.55, -1.6, 0, 0.41, 0.48, 3.4);
        }
      }
      break;
    case "dice":
      box(paint, 0, 0, 0, 2.85, 2.85, 2.85);
      for (const f of sides) {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) {
            if ((!i && !j) || i * j)
              round(white, i * 0.8, j * 0.8, 1.42 * f, 0.22, 0.22, 0.055);
            if (i)
              round(white, 1.42 * f, i * 0.78, j * 0.78, 0.055, 0.21, 0.21);
          }
        round(white, 0, 1.42 * f, 0, 0.34, 0.06, 0.34);
      }
      break;
    case "dust":
      for (let i = 0; i < 112; i++) {
        const r = 0.34 + i * 0.026;
        round(
          i % 2 ? 0xc08454 : 0xe0ac77,
          Math.cos(i * 0.64) * r * 0.66 + 0.46 * Math.sin(i * 0.04),
          i * 0.115,
          Math.sin(i * 0.64) * r * 0.66,
          r * 0.85,
          0.34 + r * 0.25,
          r * 0.85,
        );
      }
      break;
    case "collapse":
      for (let i = 0; i < 13; i++)
        round(
          0x483239,
          1.2 * Math.cos(i * 3.4),
          0.34,
          5 * Math.sin(i * 6.87),
          0.75,
          0.6,
          0.5,
        );
      box(0x161522, 0, 0.056, 0, 5.1, 0.14, 11);
      for (let i = 0; i < 9; i++) {
        const v = Math.sin(i * 64);
        box(0x5d5260, v * 0.34, 0.22, i * 1.15 - 4.6, 4, 0.29, 1, 0, v * 0.17);
        box(
          yellow,
          -1.6 + v * 0.34,
          0.44,
          i * 1.15 - 4.6,
          0.16,
          0.09,
          0.86,
          0,
          v * 0.17,
        );
      }
      break;
    case "roller":
      box(yellow, 0, 1.22, 0, 2.45, 0.78, 4.25);
      box(black, 0, 2.24, 0.52, 1.96, 1.56, 1.78);
      box(yellow, 0, 3.1, 0.52, 2.3, 0.21, 2.12);
      glow(yellow, 0, 3.4, 0.52, 0.38, 0.38, 0.38);
      for (const f of sides) {
        draw(
          "pole",
          f < 0 ? 0x555262 : black,
          0,
          0.82,
          f * 1.61,
          0.86,
          2.62,
          0.86,
          0,
          Math.PI / 2,
        );
        box(yellow, 1.21 * f, 2.2, 0.52, 0.1, 1.45, 0.14);
      }
      break;
    case "trailer":
      box(white, 0, 2, 0, 2.42, 2.85, 8.4);
      box(red, 0, 1.45, -4.95, 2.44, 2.8, 1.7);
      box(black, 0, 2.15, -4.95, 2.48, 0.85, 1.76);
      for (const f of sides) {
        box(paint, f * 1.22, 2.1, 0, 0.05, 0.57, 8.4);
        for (const z of [-4.9, -2, 2.85, 3.75])
          draw("pole", black, f, 0.5, z, 0.5, 0.46, 0.5, 0, Math.PI / 2);
        glow(red, 0.9 * f, 0.88, 4.24, 0.34, 0.25, 0.09);
      }
      break;
    case "fans":
      box(black, 0, 0.42, 0, 3.6, 0.85, 17);
      glow(yellow, 0, 0.86, 8.6, 3.6, 0.12, 0.12);
      for (let i = 0; i < 32; i++) {
        const x = (i % 2) * 1.45 - 0.65,
          z = Math.floor(i / 2) - 7.5,
          y = 1.5 + (i % 2) * 0.35;
        const shirt = [red, white, blue, yellow, 0x965fe1][i % 5];
        box(shirt, x, y, z, 0.48, 1.21, 0.48);
        round(
          [0x8d5435, 0xffce94, 0xbd714d][i % 3],
          x,
          y + 0.81,
          z,
          0.22,
          0.24,
          0.22,
        );
        for (const f of sides)
          box(shirt, x + f * 0.3, y + 0.56, z, 0.17, 0.85, 0.16, 0, -f * 0.4);
      }
      for (const z of [-7, 7]) {
        box(white, 0, 2, z, 0.09, 4, 0.09);
        box(paint, 0.73, 3.7, z, 1.5, 0.8, 0.09);
      }
      break;
    case "fireworks":
      for (let i = 0; i < 76; i++) {
        const a = i * 2.4,
          b = Math.sin(14 * i),
          r = Math.sqrt(1 - b * b) * 14;
        glow(
          [yellow, 0xff63ad, 0x78edff, white][i % 4],
          r * Math.cos(a),
          14 * b,
          r * Math.sin(a),
          0.59,
          0.83,
          0.59,
        );
      }
      break;
  }
}

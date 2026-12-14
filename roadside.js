// Local coordinates in metres, shared by the 3D and Canvas renderers.
// emit(colour, x, y, z, width, height, depth, rotation, shape)
export function roadsideParts({ type, color }, emit) {
  const black = 0x181d2a,
    steel = 0x9097a1,
    white = 0xfff6e1;
  const post = (x, h) => emit(steel, x, h / 2, 0, 0.08, h, 0.09);
  if (type === "cone") {
    emit(black, 0, 0.05, 0, 0.72, 0.09, 0.72);
    emit(color, 0, 0.49, 0, 0.59, 0.84, 0.59, 0, "cone");
    emit(white, 0, 0.56, 0, 0.32, 0.148, 0.32, 0, "round");
  } else if (type === "barrel" || type === "drum") {
    emit(color, 0, 0.51, 0, 0.85, 1.02, 0.85, 0, "round");
    for (const y of [0.17, 0.73])
      emit(
        type === "drum" ? steel : white,
        0,
        y,
        0,
        0.89,
        0.14,
        0.89,
        0,
        "round",
      );
    emit(black, 0, 1.028, 0, 0.79, 0.024, 0.79, 0, "round");
  } else if (type === "mailbox") {
    post(0, 1.1);
    emit(color, 0, 1.12, 0, 0.55, 0.38, 0.64);
    emit(color, 0, 1.31, 0, 0.56, 0.18, 0.65, 0, "roof");
    emit(black, 0, 1.22, 0.33, 0.38, 0.055, 0.03);
    emit(0xff3020, 0.289, 1.36, 0, 0.055, 0.48, 0.06);
    emit(0xff3020, 0.29, 1.55, 0.11, 0.055, 0.14, 0.24);
  } else if (type === "fence") {
    emit(0x805038, 0, 0.6, 0, 0.17, 1.2, 0.17);
    for (const y of [0.36, 0.93]) emit(color, 0, y, 0, 0.12, 0.19, 2.49);
  } else if (type === "crate") {
    emit(0x8d522d, 0, 0.5, 0, 1, 1, 1);
    for (let j = -2; j <= 2; j++)
      emit(color, j * 0.196, 0.5, 0.506, 0.18, 0.95, 0.025);
    for (const y of [0.08, 0.92]) emit(0x75462b, 0, y, 0.545, 1, 0.13, 0.06);
    emit(0xe7ba74, 0, 0.5, 0.56, 0.112, 1.17, 0.05, 0.82);
  } else if (type === "barrier") {
    for (const f of [-1, 1]) {
      post(f * 0.79, 1.04);
      emit(black, f * 0.79, 0.06, 0, 0.34, 0.12, 0.74);
    }
    emit(white, 0, 0.72, 0.04, 2.18, 0.46, 0.14);
    for (let i = -2; i <= 2; i++)
      emit(color, i * 0.41, 0.72, 0.12, 0.21, 0.5, 0.025, -0.45);
  } else {
    const neon = type === "neon",
      sign = type === "sign",
      h = sign ? 1.41 : 1.16;
    post(0, h);
    emit(
      color,
      0,
      h,
      0,
      sign ? 0.82 : 1.48,
      sign ? 0.82 : 0.86,
      0.12,
      sign ? 0.785 : 0,
    );
    if (!sign) emit(black, 0, h, 0.074, 1.36, 0.74, 0.046);
    for (const x of sign ? [0] : [-0.36, 0.13])
      for (const f of [-1, 1])
        emit(
          sign ? black : neon ? 0x5bffff : color,
          x,
          h + f * 0.122,
          0.111,
          0.12,
          0.38,
          0.042,
          f * 0.77,
        );
  }
}

import * as T from "./engine.js?v=rush4.10.0";
// A separate near camera keeps the dashboard fixed as road FOV widens.
let cabin;
function build() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.02, 5);
  const wheel = new T.Group();
  scene.add(wheel);
  const key = new T.DirectionalLight(0xffebd6, 2.1);
  key.position.set(-2, 5, 1);
  scene.add(key, new T.HemisphereLight(0xdeedff, 0x675569, 1.75));
  const leather = new T.MeshStandardMaterial({
    color: 0x20212a,
    roughness: 0.69,
  });
  const metal = new T.MeshStandardMaterial({
    color: 0x9ca3b1,
    roughness: 0.36,
    metalness: 0.42,
  });
  const red = new T.MeshStandardMaterial({ color: 0xe81523, roughness: 0.32 });
  const black = new T.MeshBasicMaterial({ color: 0x080a10 });
  function mesh(parent, geo, material, x, y, z) {
    const m = new T.Mesh(geo, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (parent, mat, x, y, z, w, h, d) =>
    mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z);
  const ring = (parent, mat, r, t, x, y, z) =>
    mesh(parent, new T.TorusGeometry(r, t, 14, 80), mat, x, y, z);
  const dash = new T.Group();
  scene.add(dash);
  box(dash, leather, 0, -0.14, -0.98, 4, 0.37, 0.33).rotation.x = 0.26;
  const hood = mesh(
    dash,
    new T.SphereGeometry(1, 60, 22),
    leather,
    0,
    0.012,
    -0.955,
  );
  hood.scale.set(0.39, 0.16, 0.176);
  const seam = new T.MeshBasicMaterial({ color: 0x8b2930 });
  for (let j = 0; j < 89; j++) {
    const a = (j * Math.PI) / 88;
    box(
      dash,
      seam,
      0.368 * Math.cos(a),
      0.013 + 0.148 * Math.sin(a),
      -0.884,
      0.007,
      0.0014,
      0.002,
    ).rotation.z = Math.atan2(-0.148 * Math.cos(a), 0.368 * Math.sin(a));
  }
  const bonnet = mesh(
    dash,
    new T.SphereGeometry(1, 64, 24),
    red,
    0,
    -0.033,
    -1.31,
  );
  bonnet.scale.set(1.66, 0.093, 0.43);
  for (const f of [-1, 1]) {
    const ridge = mesh(
      dash,
      new T.SphereGeometry(1, 36, 16),
      red,
      f * 0.66,
      -0.012,
      -1.31,
    );
    ridge.scale.set(0.25, 0.075, 0.46);
  }
  box(dash, black, 0, 0.038, -1.023, 4, 0.014, 0.03);
  box(dash, leather, 0, 0.038, -0.961, 4, 0.016, 0.09).rotation.x = 0.095;
  box(dash, metal, 0, -0.05, -0.798, 4, 0.009, 0.017);
  for (const f of [-1, 1]) {
    box(dash, black, f * 0.46, -0.007, -0.79, 0.23, 0.096, 0.03);
    for (let i = 0; i < 5; i++)
      box(
        dash,
        leather,
        f * 0.46,
        -0.046 + 0.019 * i,
        -0.766,
        0.22,
        0.008,
        0.014,
      );
    box(wheel, metal, f * 0.123, 0.008, -0.006, 0.16, 0.027, 0.023).rotation.z =
      f * 0.14;
    box(
      wheel,
      leather,
      f * 0.121,
      0.014,
      0.004,
      0.155,
      0.029,
      0.018,
    ).rotation.z = f * 0.14;
    for (let i = 0; i < 3; i++)
      box(
        wheel,
        black,
        f * (0.091 + i * 0.023),
        0.015,
        0.017,
        0.016,
        0.013,
        0.006,
      );
  }
  box(wheel, metal, 0, -0.125, 0, 0.044, 0.13, 0.02);
  ring(wheel, leather, 0.191, 0.022, 0, 0, 0);
  ring(wheel, metal, 0.171, 0.0018, 0, 0, 0.007);
  box(wheel, red, 0, 0.19, 0.001, 0.016, 0.045, 0.045);
  mesh(wheel, new T.SphereGeometry(1, 28, 14), leather, 0, 0, 0.014).scale.set(
    0.094,
    0.076,
    0.029,
  );
  ring(wheel, metal, 0.031, 0.003, 0, 0, 0.042);
  const panel = document.createElement("canvas");
  panel.width = 960;
  panel.height = 320;
  const ctx = panel.getContext("2d"),
    map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  mesh(
    dash,
    new T.PlaneGeometry(0.49, 0.161),
    new T.MeshBasicMaterial({ map, alphaTest: 0.4 }),
    0,
    0.056,
    -0.764,
  );
  for (const x of [-0.169, 0.169])
    ring(dash, metal, 0.075, 0.004, x * 0.91, 0.056, -0.758);
  function dial(x, value, max, label) {
    ctx.save();
    ctx.translate(x, 160);
    ctx.textAlign = "center";
    ctx.lineWidth = 5;
    const arc = (v) => 0.78 * Math.PI + 1.44 * Math.PI * v;
    for (let i = 0; i <= 40; i++) {
      ctx.save();
      ctx.rotate(arc(i / 40));
      ctx.fillStyle = i > 33 ? "#ff5038" : "#e5edf6";
      ctx.fillRect(i % 5 ? 117 : 105, -2, i % 5 ? 11 : 23, 4);
      ctx.restore();
      if (!(i % 5)) {
        ctx.font = "bold 19px Arial";
        ctx.fillStyle = "#eef4ff";
        ctx.fillText(
          Math.round((max * i) / 40),
          84 * Math.cos(arc(i / 40)),
          84 * Math.sin(arc(i / 40)) + 6,
        );
      }
    }
    ctx.fillStyle = "#a3b5cc";
    ctx.font = "bold 17px Arial";
    ctx.fillText(label, 0, 69);
    ctx.rotate(arc(Math.min(1, value / max)));
    ctx.fillStyle = "#ff332f";
    ctx.fillRect(-18, -3, 139, 6);
    ctx.restore();
  }
  function instruments(g) {
    ctx.clearRect(0, 0, 960, 320);
    ctx.fillStyle = "#0a0e17";
    ctx.beginPath();
    ctx.moveTo(170, 12);
    ctx.lineTo(790, 12);
    ctx.arc(790, 160, 148, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(170, 308);
    ctx.arc(170, 160, 148, Math.PI / 2, 1.5 * Math.PI);
    ctx.fill();
    const speed = Math.round(g.v * (g.opts.metric ? 3.6 : 2.237));
    dial(180, 0.94 + (g.v % 15) * 0.33 + g.v * 0.032, 8, "RPM × 1000");
    dial(780, speed, g.opts.metric ? 320 : 200, g.opts.metric ? "KM/H" : "MPH");
    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = "italic bold 85px Arial";
    ctx.fillText(speed, 480, 134);
    ctx.font = "bold 24px Arial";
    ctx.fillStyle = "#ffc351";
    ctx.fillText("D" + Math.min(6, 1 + Math.floor(g.v / 15)), 480, 175);
    ctx.fillStyle = "#273444";
    ctx.fillRect(382, 198, 196, 11);
    ctx.fillStyle = "#7fe8ff";
    ctx.fillRect(382, 198, 1.96 * g.boost, 11);
    map.needsUpdate = true;
  }
  return (gl, g, dark) => {
    cam.aspect = innerWidth / innerHeight;
    const unit = Math.min(1, cam.aspect / 0.98);
    cam.updateProjectionMatrix();
    dash.scale.set(unit, unit, 1);
    dash.position.y = -0.391;
    wheel.scale.setScalar(unit * 1.18);
    wheel.position.set(0, -0.404, -0.62);
    wheel.rotation.set(-0.29, 0, -g.turn * 0.96, "XYZ");
    key.intensity = 2.1 - dark * 1.7;
    instruments(g);
    gl.autoClear = false;
    gl.clearDepth();
    gl.render(scene, cam);
    gl.autoClear = true;
  };
}
export function cockpit(gl, g, dark) {
  (cabin ??= build())(gl, g, dark);
}

// Draw wind and precipitation over either renderer, beneath the instruments.
const canvas = document.createElement("canvas");
canvas.className = "weather";
document.querySelector("#menu").before(canvas);
const ctx = canvas.getContext("2d");
export function weatherFX(g, R) {
  if (!ctx) return;
  const climate = R.seeded || R.canyonTrack ? R.weather(g) : {};
  const flakes = climate.snow && !R.tunnelAt(g.s);
  const dust = climate.dust || climate.wind;
  const airflow = !g.opts.motion && (g.sling || g.draft > 0.055);
  const speed = g.nitro && !g.opts.motion;
  const rain =
    (R.seeded ? climate.rain : !R.canyonTrack && g.s < 1400) &&
    !g.opts.reducedWeather;
  const mist = R.pnwTrack
    ? Math.max(
        climate.fog * (g.opts.lightFog ? 0.09 : 0.33),
        g.opts.reducedWeather
          ? 0
          : climate.falls
            ? 0.24
            : climate.rain
              ? g.nw.spray / 190
              : 0,
      )
    : 0;
  canvas.hidden = !(airflow || mist || dust || flakes || speed || rain);
  if (canvas.hidden) return;
  const h = 600,
    w = Math.round((innerWidth / innerHeight) * h);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.clearRect(0, 0, w, h);
  const t = g.opts.motion ? 0 : g.t / 60;
  ctx.globalAlpha = 1;
  // Tapered wind streaks stay near the periphery in either renderer.
  if (airflow) {
    ctx.save();
    const energy = g.sling ? Math.min(1, g.sling / 24) : g.draft;
    for (let i = 0; i < 24; i++) {
      const side = i % 2 ? 1 : -1;
      const z = (i * 0.618 + t * (g.sling ? 2.4 : 1.18)) % 1;
      const dx = side * w * (0.24 + 0.32 * z * z);
      const dy = (((i * 0.371) % 1) - 0.45) * h * (0.45 + 0.62 * z);
      const scale = 1 + (g.sling ? 0.42 : 0.2) * z;
      ctx.globalAlpha = Math.sin(z * Math.PI) * (0.15 + 0.52 * energy);
      ctx.fillStyle = g.sling ? "#fff1ac" : "#a7faff";
      ctx.beginPath();
      ctx.moveTo(w / 2 + dx, 260 + dy);
      ctx.lineTo(w / 2 + dx * scale, 260 + dy * scale - z);
      ctx.lineTo(w / 2 + dx * scale, 260 + dy * scale + z);
      ctx.fill();
    }
    ctx.restore();
  }
  if (mist) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#dfedf000");
    grad.addColorStop(0.4, "#dce7e8");
    grad.addColorStop(0.8, "#dfedf000");
    ctx.save();
    ctx.globalAlpha = mist;
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  if (dust) {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#ffba6500");
    gradient.addColorStop(0.48, climate.dust ? "#e9a96a80" : "#ffc58226");
    gradient.addColorStop(1, "#ffc06400");
    ctx.globalAlpha =
      (g.opts.reducedWeather ? 0.32 : 0.72) * (climate.intensity ?? 1);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }
  const count =
    !rain && !speed && !dust && !flakes
      ? 0
      : (flakes ? 330 : 210) * (g.opts.reducedWeather ? 0.2 : 1);
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const u = (i * 0.61803 + t * (dust ? 0.67 : 0.046)) % 1;
    const v = (i * 0.40181 + t * (rain ? 0.8 : 0.17)) % 1;
    const z = (i * 0.31323 + t * (0.45 + g.v * 0.009)) % 1;
    const x = w / 2 + (u - 0.5) * w * z * 1.65,
      y = 260 + (v - 0.43) * h * z * 1.65;
    ctx.beginPath();
    ctx.globalAlpha =
      (climate.intensity || 1) * z * (g.opts.reducedWeather ? 0.28 : 1);
    ctx.strokeStyle = flakes
      ? "#e4f3ffc9"
      : dust
        ? "#ffc37e8c"
        : rain
          ? "#b8cde736"
          : "#d7ebff44";
    ctx.lineWidth = flakes ? z * 2 + 0.4 : 1;
    ctx.moveTo(x, y);
    const stretch = g.opts.motion ? 0 : speed ? 0.14 : 0.008;
    ctx.lineTo(
      x + (x - w / 2) * stretch + (dust ? 12 : 0),
      y + (y - 260) * stretch + (rain ? 12 : 1),
    );
    ctx.stroke();
  }
  if (rain) {
    // Windshield droplets slide outward from the vanishing point.
    for (let i = 0; i < 75; i++) {
      const f = (i * 0.51121 + t * (0.04 + (i % 4) * 0.013)) % 1;
      const u = ((i * 0.61803) % 1) - 0.5;
      const x = w * (0.5 + u * (1 + 0.38 * f));
      const y = h * (((i * 0.3168) % 1) + 0.18 * f * f);
      if (Math.abs(u) < 0.23 && y > 165 && y < 475) continue;
      const radius = 1 + 3 * Math.pow((i * 0.777) % 1, 3);
      ctx.globalAlpha = Math.sin(f * Math.PI) * 0.78;
      const drop = ctx.createRadialGradient(
        x,
        y - 0.3 * radius,
        0,
        x,
        y,
        radius,
      );
      drop.addColorStop(0, "#13253a11");
      drop.addColorStop(0.64, "#08142555");
      drop.addColorStop(0.91, "#fbf8ef88");
      drop.addColorStop(1, "#09132322");
      ctx.fillStyle = drop;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8";
      ctx.fillRect(x - 0.35 * radius, y - 0.65 * radius, radius * 0.58, 0.82);
    }
  }
  ctx.globalAlpha = 1;
  if (R.pnwTrack && rain && g.opts.wiper && !g.opts.motion) {
    ctx.save();
    ctx.translate(w * 0.5, h);
    ctx.rotate(1.22 * Math.sin(t * 3));
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = "#151d26";
    ctx.fillRect(-3, -h * 0.85, 6, h * 0.85);
    ctx.restore();
  }
}

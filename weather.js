// Draw wind and precipitation over either renderer, beneath the instruments.
const canvas = document.createElement("canvas");
canvas.className = "weather";
document.querySelector("#menu").before(canvas);
const ctx = canvas.getContext("2d");
export function weatherFX(g, R) {
  const climate = R.canyonTrack ? R.weather(g) : {};
  const flakes = climate.snow && !R.tunnelAt(g.s);
  const dust = climate.dust || climate.wind;
  const speed = g.nitro && !g.opts.motion;
  const rain = !R.canyonTrack && g.s < 1400 && !g.opts.reducedWeather;
  canvas.hidden = !(dust || flakes || speed || rain);
  if (canvas.hidden) return;
  const h = 600,
    w = Math.round((innerWidth / innerHeight) * h);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.clearRect(0, 0, w, h);
  const t = g.opts.motion ? 0 : g.t / 60;
  if (dust) {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#ffba6500");
    gradient.addColorStop(0.48, climate.dust ? "#e9a96a80" : "#ffc58226");
    gradient.addColorStop(1, "#ffc06400");
    ctx.globalAlpha = g.opts.reducedWeather ? 0.32 : 0.72;
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }
  const count = (flakes ? 330 : 210) * (g.opts.reducedWeather ? 0.2 : 1);
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const u = (i * 0.61803 + t * (dust ? 0.67 : 0.046)) % 1;
    const v = (i * 0.40181 + t * (rain ? 0.8 : 0.17)) % 1;
    const z = (i * 0.31323 + t * (0.45 + g.v * 0.009)) % 1;
    const x = w / 2 + (u - 0.5) * w * z * 1.65,
      y = 260 + (v - 0.43) * h * z * 1.65;
    ctx.beginPath();
    ctx.globalAlpha = z * (g.opts.reducedWeather ? 0.28 : 1);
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
  ctx.globalAlpha = 1;
}

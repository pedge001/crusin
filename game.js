import { controller, powertrain } from "./feedback.js?v=rush4.10.0";
const rumble = controller();
let engineState, activePad;
function silence() {
  rumble.stop();
  engineState = undefined;
  rev(null);
}
window.addEventListener("gamepaddisconnected", () => rumble.stop());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) rumble.stop();
});
import { weatherFX } from "./weather.js?v=rush4.10.0";
import {
  impactSound,
  startAudio,
  mix,
  cue,
  speak,
  rev,
  stations,
} from "./audio.js?v=rush4.10.0";
const $ = (q) => document.querySelector(q),
  panel = $("section"),
  hud = $("#hud"),
  menu = $("#menu");
const read = (key, defaultValue) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? defaultValue;
  } catch {
    return defaultValue;
  }
};
function write(key, obj) {
  try {
    localStorage.setItem(key, JSON.stringify(obj));
  } catch {}
}
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
let opts = {
  quality: "auto",
  preview: true,
  reducedWeather: reduced,
  softTunnel: true,
  lightFog: false,
  wiper: false,
  bridgeClock: false,
  bright: false,
  early: false,
  cones: false,
  auto: matchMedia("(pointer:coarse)").matches,
  assist: "light",
  easy: false,
  brake: false,
  motion: reduced,
  flash: reduced,
  large: false,
  palette: "standard",
  captions: true,
  one: false,
  metric: false,
  master: 70,
  music: 45,
  fx: 70,
  engineVolume: 78,
  vibration: reduced ? 0 : 75,
  voice: 40,
  ...read("prefs2", {}),
};
let station = 0,
  muted = false,
  mode = "title",
  g,
  view = 0,
  render,
  keys = {},
  pad = [],
  tilt = false,
  axis = 0,
  log = [],
  ghost,
  ghostData,
  prev = performance.now(),
  acc = 0,
  notice = 0,
  hold = 0,
  day = 0,
  runGroup,
  attract = Date.now(),
  demo = false;
const dayId = () =>
  Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
const fmt = (t) =>
  Math.floor(t / 3600) + ":" + ((t % 3600) / 60).toFixed(2).padStart(5, "0");
const btn = (name, id, minor = false) =>
  '<button id="' +
  id +
  '" class="' +
  (minor ? "minor" : "") +
  '">' +
  name +
  "</button>";
const help =
  "← → Steer · ↑ Gas · Double-tap for wheelie or backflip before a jump · ↓ Brake · Space Drift · Shift Boost · C Camera · B Look back · R / T Radio · Esc Pause · Hold Backspace to restart";
function screen(m, heading, html) {
  mode = m;
  panel.hidden = false;
  panel.innerHTML =
    "<small>PACIFIC RUSH &nbsp; / &nbsp; " +
    (m === "tracks" ? "ROAD SERIES" : trackName()) +
    "</small><h2>" +
    heading +
    "</h2>" +
    html;
  panel.scrollTop = 0;
  panel.querySelector("button")?.focus({ preventScroll: true });
}
function home() {
  releaseAll();
  demo = false;
  mode = "title";
  menu.hidden = false;
  panel.hidden = hud.hidden = true;
  document.body.className = "";
  keys = {};
  silence();
  mix(3, muted);
  attract = Date.now();
  $("#start").focus({ preventScroll: true });
}
function toggleMute() {
  muted = !muted;
  mix(mode === "title" ? 3 : station, muted);
  $("#waves").setAttribute(
    "d",
    muted ? "M16 9l6 6m0-6-6 6" : "M15 8q4 4 0 8M18 5q7 7 0 14",
  );
  $("#sound").blur();
}
$("#sound").onclick = toggleMute;
function stationName() {
  return R.pnwTrack
    ? ["Coast Fog Radio", "Evergreen FM", "Sound City", "Radio off"][station]
    : R.vegasTrack
      ? ["Mojave Surf", "Neon Nights FM", "Jackpot Funk", "Radio off"][station]
      : stations[station];
}
function radio(dir = 1) {
  station = (station + dir + 4) % 4;
  mix(station, muted);
  $("#radio").textContent = "♫ " + stationName();
  if ($("#channel")) $("#channel").textContent = "♫ " + stationName();
}
function settings() {
  const paused = mode === "paused";
  let html = "";
  for (const [k, title, values] of [
    ["quality", "3D graphics", ["auto", "cinematic", "performance"]],
    ["auto", "Auto-accelerate"],
    ["assist", "Steering assist", ["light", "strong", "off"]],
    ["brake", "Brake assist"],
    ["easy", "Extra time (+30%)"],
    ["preview", "Turn preview"],
    ["reducedWeather", "Reduce weather"],
    ["softTunnel", "Soften tunnel light changes"],
    ["bridgeClock", "Always show bridge timer"],
    ["wiper", "Rainforest windshield wiper"],
    ["lightFog", "Reduce fog"],
    ["bright", "Brighter nights"],
    ["early", "Early storm and crossing alerts"],
    ["softNeon", "Reduce neon glow"],
    ["quietStreets", "Reduce crowds"],
    ["cones", "Cones instead of wildlife"],
    ["motion", "Reduce motion"],
    ["flash", "Reduce flash"],
    ["palette", "HUD palette", ["standard", "cyan", "rose", "white"]],
    ["large", "Large HUD"],
    ["captions", "Announcer captions"],
    ["metric", "Display km/h"],
    ["one", "One-handed touch"],
    ["master", "Master volume"],
    ["music", "Music"],
    ["fx", "Effects"],
    ["engineVolume", "Engine volume"],
    ["vibration", "Controller vibration"],
    ["voice", "Announcer"],
  ]) {
    const v = opts[k];
    html +=
      "<label>" +
      title +
      (values
        ? '<select id="' +
          k +
          '">' +
          values
            .map(
              (a) =>
                "<option " +
                (a === v ? "selected" : "") +
                ">" +
                a +
                "</option>",
            )
            .join("") +
          "</select>"
        : '<input id="' +
          k +
          '" ' +
          (typeof v === "number"
            ? 'type="range" value="' + v + '"'
            : 'type="checkbox" ' + (v ? "checked" : "")) +
          ">") +
      "</label>";
  }
  screen(
    "settings",
    "SETTINGS",
    btn("Done", "back") +
      html +
      "<p>Driving assists and timer changes apply next race. Easy, strong steering and brake assist have a separate board.</p><p>" +
      help +
      "</p><p>Gamepad · Left stick / D-pad steer · RT gas · LT brake · A drift · X boost · Y camera · Bumpers radio · Start pause</p><p>Original procedural scenery and music • Three.js • Racing Sans One, Barlow Condensed & Press Start 2P</p>",
  );
  panel.oninput = (e) => {
    let a = e.target;
    opts[a.id] =
      a.type === "checkbox"
        ? a.checked
        : a.type === "range"
          ? Number(a.value)
          : a.value;
    if (
      paused &&
      [
        "softNeon",
        "quietStreets",
        "quality",
        "bright",
        "softTunnel",
        "wiper",
        "lightFog",
        "reducedWeather",
        "flash",
        "motion",
        "cones",
        "early",
        "auto",
      ].includes(a.id)
    )
      g.opts[a.id] = opts[a.id];
    write("prefs2", opts);
    mix();
    layout();
  };
  $("#back").onclick = () => {
    panel.oninput = null;
    paused ? pause() : home();
  };
}
function layout() {
  hud.className =
    (opts.large ? "large " : "") +
    ({ cyan: "safe", rose: "safe2", white: "safe3" }[opts.palette] || "");
  $("#touch").className = opts.one ? "one" : "";
}
const tracksById = [Rush, Rush.canyon, Rush.vegas, Rush.pnw];
let R = tracksById.find((r) => r.id === read("lastTrack", "coast")) || Rush;
function trackName(track = R) {
  return track.pnwTrack
    ? "Rainforest Run"
    : track.vegasTrack
      ? "Vegas Run"
      : track === Rush
        ? "Highway 101"
        : "Grand Canyon Run";
}
function challenge(track) {
  return track === Rush
    ? "Heavy traffic"
    : track.challenges[day % track.challenges.length];
}
function ghostKey(group, track = R) {
  return "ghost-v" + track.version + "-" + group;
}
let choice = read("garage", 0);
if (!Number.isInteger(choice) || !Rush.garage[choice]) choice = 0;
function chooseCar(daily) {
  const cars = Rush.garage;
  const metrics = [
    [
      "Top speed",
      "speed",
      (v) =>
        Math.round(v * (opts.metric ? 3.6 : 2.237)) +
        (opts.metric ? " km/h" : " mph"),
    ],
    ["Acceleration", "accel", (v) => Math.round(v * 100) + "%"],
    ["Handling", "handling", (v) => Math.round(v * 100) + "%"],
    ["Boost", "boost", (v) => ((100 * v) / 27).toFixed(1) + " s"],
  ];
  const cards = cars
    .map((car, i) => {
      const stats = metrics
        .map(([label, key, format]) => {
          const value = car[key],
            best = Math.max(...cars.map((c) => c[key]));
          return `<span class="stat"><span>${label}</span><i><i style="width:${(100 * value) / best}%"></i></i><b>${format(value)}</b></span>`;
        })
        .join("");
      return `<button class="ride" id="ride${i}" style="--paint:${car.color}"><span class="model"><small>0${i + 1} &nbsp; / &nbsp; ${car.body}</small><span>${car.name}</span><img src="car${i}.webp" alt=""></span><span class="specs">${stats}</span><span class="drive">Race with ${car.name} ›</span></button>`;
    })
    .join("");
  screen(
    "garage",
    "CAR SELECT",
    `<div class="lineup">${cards}</div><p>Acceleration and handling are relative to the Rosso GT. Boost shows full-tank duration.</p>` +
      btn("Back", "back", true),
  );
  cars.forEach(
    (car, i) =>
      ($("#ride" + i).onclick = () => {
        choice = i;
        write("garage", choice);
        start();
      }),
  );
  $("#back").onclick = () => {
    tracks(daily);
    $("#" + R.id).focus();
  };
  const selected = $("#ride" + choice);
  selected.focus({ preventScroll: true });
  selected.scrollIntoView({ block: "nearest" });
}

function tracks(daily = false) {
  startAudio(opts);
  day = daily ? dayId() : 0;
  const cards = tracksById
    .map((track, i) => {
      const id = track.id;
      const best = read(ghostKey(category(day, track), track), null);
      return (
        '<button class="course" id="' +
        id +
        '"><small>0' +
        (i + 1) +
        " &nbsp; / &nbsp; " +
        (track.total / 1000 + " KM") +
        " &nbsp; • &nbsp; PAR " +
        (track.pnwTrack ? "2:15.8" : i ? "2:15.7" : "3:32") +
        "</small>" +
        trackName(track) +
        "<em>" +
        (track.pnwTrack
          ? "Cannon Beach → Seattle"
          : track.vegasTrack
            ? "Redlands → Las Vegas"
            : i
              ? "Canyon Rim → Mount Rushmore"
              : "Los Angeles → Gaviota Pass") +
        "</em><em>" +
        (daily ? challenge(track) : "") +
        (best ? " &nbsp; PB " + fmt(best.log.length) : daily ? "" : "PB —") +
        "</em></button>"
      );
    })
    .join("");
  screen(
    "tracks",
    daily ? "DAILY RUN" : "TRACK SELECT",
    '<div class="courses">' +
      cards +
      "</div><p>Choose a route, then pick your car. Beat the clock through five checkpoints.</p>" +
      btn("Race options", "options", true) +
      btn("Back", "back", true),
  );
  for (const { id } of tracksById)
    $("#" + id).onclick = () => {
      R = tracksById.find((r) => r.id === id);
      write("lastTrack", id);
      chooseCar(daily);
    };
  $("#options").onclick = () => setup(daily);
  $("#back").onclick = home;
}
function navigate(dir) {
  const buttons = [
    ...(mode === "title" ? menu : panel).querySelectorAll("button"),
  ].filter((b) => b.getClientRects().length);
  if (buttons.length)
    buttons[
      (buttons.indexOf(document.activeElement) + dir + buttons.length) %
        buttons.length
    ].focus();
}
function setup(daily = false) {
  day = daily ? dayId() : 0;
  startAudio(opts);
  screen(
    "setup",
    trackName(),
    btn("Choose track  ›", "race") +
      btn("♫ " + stationName(), "channel", true) +
      btn("Enable tilt", "tilt", true) +
      btn(
        lite ? "Reload for 3D" : "Race in lightweight mode",
        "graphics",
        true,
      ) +
      btn("Back", "back", true) +
      (R.pnwTrack
        ? "<p>6.95 KM • PAR 2:15.8</p><p>Cannon Beach → Coast Range → Portland → Columbia Gorge → Mount Rainier → Seattle. Collect coffee on the right shoulder. Watch for elk, falling logs and the timed lift bridge.</p><p>"
        : R.vegasTrack
          ? "<p>6.95 KM • PAR 2:15.7</p><p>State Street → Cajon Pass → Baker → Primm → The Strip → Downtown. Watch for the storm front. Each gate adds 22 seconds.</p><p>"
          : R !== Rush
            ? "<p>7.3 KM • 10 RACERS • PAR 2:15.7</p><p>Arizona to South Dakota in six compressed legs. Watch for dust, snow and wildlife. Each gate adds 22 seconds.</p><p>"
            : "<p><strong>12 KM &nbsp; • &nbsp; 10 RACERS &nbsp; • &nbsp; PAR 3:32</strong></p><p>Downtown LA → Hollywood Split → Valley Line → Conejo Descent → Ventura River → Rincon Point → Gaviota Pass</p><p>Beat the clock to win. Drift and pass close to charge boost. Hit the bridge jump at 90 mph or more.</p><p>") +
      help +
      "</p><p>Stay on the gas behind a rival. When the draft meter turns gold, steer out to slingshot past. A clean pass earns 15 boost.</p><p>Touch the speed to change camera. Tap ♫ for radio.</p>" +
      (day ? "<p>Today’s challenge • " + challenge(R) + "</p>" : ""),
  );
  radio(0);
  $("#race").onclick = () => tracks(daily);
  $("#graphics").onclick = () => {
    const url = new URL(location.href);
    if (lite) {
      url.searchParams.delete("graphics");
      location.assign(url.href);
      return;
    }
    lite = true;
    render = undefined;
    tracks(daily);
  };
  $("#back").onclick = home;
  $("#channel").onclick = () => radio();
  $("#tilt").onclick = async () => {
    try {
      if (!window.DeviceOrientationEvent) throw Error();
      if (
        DeviceOrientationEvent.requestPermission &&
        (await DeviceOrientationEvent.requestPermission()) !== "granted"
      )
        throw Error();
      tilt = !tilt;
      window.ondeviceorientation = (e) => {
        axis = R.clamp(
          (innerWidth > innerHeight
            ? e.beta * Math.sign(screenOrientation())
            : e.gamma) / 24,
          -1,
          1,
        );
      };
      $("#tilt").textContent = tilt ? "Disable tilt" : "Enable tilt";
    } catch {
      $("#tilt").textContent = "Tilt unavailable • Use arrows";
    }
  };
}
function screenOrientation() {
  return window.screen.orientation?.angle === 270 ? -1 : 1;
}
function category(day, track = R) {
  return (
    (track === Rush ? "" : track.id + ".") +
    (day || "all") +
    "-" +
    (opts.easy || opts.assist === "strong" || opts.brake
      ? "assist"
      : "standard")
  );
}
let lite = new URLSearchParams(location.search).get("graphics") === "lite";
let lost = false;
$("canvas").addEventListener("webglcontextlost", () => {
  lost = true;
});
function loadingError(err) {
  console.error(err);
  demo = false;
  hud.hidden = true;
  silence();
  screen(
    "error",
    "PIT STOP",
    "<p>The race couldn't start. Reload to try again with lightweight graphics.</p>" +
      btn("Try lightweight mode", "lite") +
      btn("Title", "back", true),
  );
  $("#lite").onclick = () => {
    const url = new URL(location.href);
    url.searchParams.set("graphics", "lite");
    location.assign(url.href);
  };
  $("#back").onclick = home;
}
async function useLite() {
  lite = true;
  render = (await import("./lite.js?v=rush4.10.0")).render;
}
async function start(isDemo = false) {
  try {
    await loadRace(isDemo);
  } catch (err) {
    loadingError(err);
  }
}
async function raceSeed(day, demo) {
  if (day) return { seed: day };
  if (
    !demo &&
    navigator.onLine !== false &&
    !location.hostname.endsWith("github.io")
  ) {
    try {
      const r = await fetch("./api/" + R.id + "-start", {
        method: "POST",
        signal: AbortSignal.timeout(2000),
      });
      if (r.ok) {
        const ticket = await r.json();
        if (Number.isInteger(ticket.seed) && ticket.signature) return ticket;
      }
    } catch {}
  }
  return { seed: crypto.getRandomValues(new Uint32Array(1))[0], local: true };
}
async function loadRace(isDemo) {
  demo = isDemo;
  keys = {};
  mode = "loading";
  panel.hidden = true;
  menu.hidden = true;
  hud.hidden = false;
  $("#draft").hidden = true;
  document.body.className = "play";
  $("#banner").textContent = trackName().toUpperCase() + "…";
  if (!render) {
    if (lite) await useLite();
    else
      try {
        let timer;
        try {
          const module = await Promise.race([
            import("./view.js?v=rush4.10.0"),
            new Promise((_, reject) => {
              timer = setTimeout(
                () => reject(Error("3D loading timed out")),
                15000,
              );
            }),
          ]);
          render = module.render;
        } finally {
          clearTimeout(timer);
        }
      } catch (err) {
        console.warn("Switching to Canvas graphics", err);
        await useLite();
      }
  }
  const seedData = R.seeded ? await raceSeed(day, isDemo) : {};
  if (mode !== "loading") return;
  g = R.create({
    ...opts,
    version: R.version,
    track: R.id,
    car: choice,
    ...seedData,
    daily: day,
  });
  runGroup = category(day);
  log = [];
  view = 0;
  hold = 0;
  notice = 0;
  ghostData = read(ghostKey(runGroup), null);
  ghost = ghostData ? R.create(ghostData.opts) : null;
  if (!demo) {
    startAudio(opts);
    radio(0);
  } else $("#radio").textContent = "Demo";
  announce("GO!", 42);
  if (!demo) cue(960);
  mode = "race";
  layout();
  draw();
  prev = performance.now();
  acc = 0;
}
function pause() {
  releaseAll();
  mode = "paused";
  keys = {};
  silence();
  mix(3, muted);
  screen(
    "paused",
    "PAUSED",
    "<p>" +
      (g.route?.name || R.names[g.seg]) +
      " • " +
      fmt(g.t) +
      "</p>" +
      btn("Resume", "resume") +
      btn("Retry", "again") +
      btn("Settings", "options", true) +
      btn("Title", "back", true) +
      "<p>" +
      help +
      "</p>",
  );
  $("#resume").onclick = () => {
    panel.hidden = true;
    mode = "race";
    mix(station, muted);
    prev = performance.now();
  };
  $("#again").onclick = () => start();
  $("#back").onclick = home;
  $("#options").onclick = settings;
}
const valid = (s) =>
  /^[A-Z]{3}$/.test(s) &&
  !["ASS", "FUK", "FCK", "SEX", "KKK", "CUM", "TIT", "DCK", "WTF"].includes(s);
let online = false;
function checkConnection() {
  online = false;
  if (navigator.onLine === false || location.hostname.endsWith("github.io"))
    return;
  fetch("./api/scores?group=all-standard")
    .then((r) => r.ok && r.json())
    .then((r) => (online = Array.isArray(r)))
    .catch(() => {});
}
checkConnection();
addEventListener("online", checkConnection);
addEventListener("offline", () => {
  online = false;
});
async function board(group = category(0), localOnly = false) {
  let rows = read("board" + group, []),
    shared = false;
  screen("scores", "HOT TIMES", "<p>Loading…</p>");
  if (online && !localOnly)
    try {
      const r = await fetch("./api/scores?group=" + group);
      if (r.ok) {
        rows = await r.json();
        shared = true;
      }
    } catch {}
  if (mode !== "scores") return;
  screen(
    "scores",
    "HOT TIMES",
    "<p>" +
      (shared ? "Shared • Railway" : "This device") +
      " &nbsp; / &nbsp; " +
      group
        .replace(/^(vegas|canyon|pnw)\./, "")
        .replace("-", " • ")
        .toUpperCase() +
      "</p>" +
      btn("Title", "back") +
      btn("All-time", "all", true) +
      btn("Daily", "day", true) +
      btn("Switch track", "switchTrack", true) +
      btn("Change class", "class", true) +
      (rows.length
        ? rows
            .slice(0, 10)
            .map(
              (v, i) =>
                "<li><strong>" +
                (i + 1) +
                " &nbsp; " +
                (valid(v.name) ? v.name : "---") +
                "</strong>" +
                fmt(v.t) +
                "</li>",
            )
            .join("")
        : "<p>No times yet. Finish a race to set the pace.</p>"),
  );
  $("#back").onclick = home;
  $("#switchTrack").onclick = () => {
    R = tracksById[(tracksById.indexOf(R) + 1) % tracksById.length];
    write("lastTrack", R.id);
    board(
      (R === Rush ? "" : R.id + ".") +
        group.replace(/^(vegas|canyon|pnw)\./, ""),
    );
  };
  $("#all").onclick = () => board(category(0));
  $("#day").onclick = () => board(category(dayId()));
  $("#class").onclick = () =>
    board(
      group.split("-")[0] +
        "-" +
        (group.endsWith("assist") ? "standard" : "assist"),
    );
}
function result() {
  releaseAll();
  if (demo) return home();
  silence();
  keys = {};
  mix(3, muted);
  const win = g.done === "finish";
  const medal =
    R !== Rush
      ? g.rank === 1 && g.t < 7500
        ? "Author"
        : g.rank <= 3 && g.t < 7800
          ? "Gold"
          : g.rank <= 5 && g.t < 8100
            ? "Silver"
            : "Bronze"
      : g.rank === 1 && g.t < 13200
        ? "Gold"
        : g.rank <= 3 || g.t < 14400
          ? "Silver"
          : "Bronze";
  const best = win && (!ghostData || log.length < ghostData.log.length);
  if (best) write(ghostKey(runGroup), { opts: g.opts, log });
  const grid = [...g.rivals, { name: "YOU", s: g.s }].sort((a, b) => b.s - a.s);
  speak(
    win
      ? R === Rush
        ? "Welcome to Gaviota!"
        : R.vegasTrack
          ? "Jackpot! Las Vegas!"
          : R.pnwTrack
            ? "Welcome to Seattle!"
            : "Welcome to Mount Rushmore!"
      : "Time up",
  );
  screen(
    "result",
    win ? "FINISH!" : "TIME UP",
    "<p><strong>" +
      fmt(g.t) +
      " • " +
      g.rank +
      "/10 • " +
      (win ? medal : Math.floor(g.s) + " m") +
      (best ? " • Personal best" : "") +
      (win && g.t < (R === Rush ? 12720 : R.pnwTrack ? 8148 : 8142)
        ? " • Under par"
        : "") +
      "</strong></p>" +
      btn("Retry", "again") +
      btn("Title", "back", true) +
      (win
        ? '<p><input aria-label="Initials" id="initials" type="text" placeholder="AAA" maxlength="3">' +
          btn("Save time", "save") +
          btn("Share", "share", true) +
          '</p><div id="status"></div>'
        : "") +
      "<p>" +
      (g.slingPasses || 0) +
      " slingshot passes • " +
      g.miss +
      " near misses • " +
      g.hits +
      " hits • " +
      Math.round(g.drift) +
      " m drift • " +
      g.air.toFixed(1) +
      " s airborne • " +
      g.broken.size +
      " objects broken • " +
      g.landings +
      " clean landings" +
      (R.pnwTrack ? " • " + g.nw.cups.length + "/3 coffees" : "") +
      (R.canyonTrack ? " • " + g.clean + " clean crossings" : "") +
      "</p>" +
      g.splits
        .map(
          (v, i) =>
            "<li>" +
            R.posts[i] +
            (v === Math.min(...g.splits) ? " ★" : "") +
            " <strong>" +
            fmt(v) +
            "</strong></li>",
        )
        .join("") +
      "<p>" +
      grid.map((v, i) => i + 1 + " " + v.name).join(" · ") +
      "</p>",
  );
  $("#again").onclick = () => start();
  $("#back").onclick = home;
  if (!win) return;
  $("#share").onclick = async () => {
    const msg =
      "Pacific Rush • " +
      trackName() +
      " • " +
      fmt(g.t) +
      " • " +
      g.rank +
      "/10 " +
      location.href.split("#")[0];
    try {
      if (R.vegasTrack && navigator.canShare && navigator.share) {
        const image = new File(
          [await (await fetch("./vegas.webp")).blob()],
          "Vegas-Run.webp",
          { type: "image/webp" },
        );
        if (navigator.canShare({ files: [image] })) {
          await navigator.share({ text: msg, files: [image] });
          return;
        }
      }
      await navigator.clipboard.writeText(msg);
      $("#status").textContent = "Result copied";
    } catch {
      $("#status").textContent = msg;
    }
  };
  $("#save").onclick = async () => {
    const name = $("#initials").value.toUpperCase();
    if (!valid(name)) {
      $("#status").textContent = "Choose three other letters.";
      return;
    }
    const row = {
        name,
        t: g.t,
        ...(R.seeded ? { seed: g.opts.seed, version: R.version } : {}),
      },
      key = "board" + runGroup;
    write(key, [...read(key, []), row].sort((a, b) => a.t - b.t).slice(0, 10));
    $("#save").disabled = true;
    $("#again").disabled = true;
    $("#back").disabled = true;
    if (online && !g.opts.local)
      try {
        const r = await fetch("./api/scores", {
          signal: AbortSignal.timeout(5000),
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, log, opts: g.opts }),
        });
        if (!r.ok) throw Error();
      } catch {
        online = false;
      }
    board(runGroup, g.opts.local);
  };
  $("#initials").onkeydown = (e) => {
    if (e.key === "Enter") $("#save").click();
  };
}
$("#start").onclick = () => tracks();
$("#settings").onclick = settings;
$("#scores").onclick = () => board();
$("#daily").onclick = () => tracks(true);
$("#pause").onclick = () => {
  if (mode === "race") pause();
};
$("#speed").onclick = () => {
  view = (view + 1) % 3;
  announce(["CHASE", "HIGH", "IN CAR"][view], 44);
};
$("#radio").onclick = () => radio();
function action(code) {
  if (mode === "race") {
    if (code === "Escape") pause();
    if (code === "KeyC") $("#speed").click();
    if (code === "KeyR" || code === "KeyT") radio(code === "KeyR" ? 1 : -1);
    if (code === "KeyM") toggleMute();
  } else if (code === "Escape") ($("#resume") || $("#back"))?.click();
}
onkeydown = (e) => {
  if ($("#appHelp").open) return;
  if (["garage", "tracks"].includes(mode) && e.code.startsWith("Arrow")) {
    e.preventDefault();
    navigate(["ArrowLeft", "ArrowUp"].includes(e.code) ? -1 : 1);
    return;
  }
  attract = Date.now();
  if (demo) {
    home();
    return;
  }
  if (
    mode === "paused" &&
    e.code === "Enter" &&
    document.activeElement === document.body
  ) {
    $("#resume").click();
    return;
  }
  if (
    mode === "title" &&
    e.code === "Enter" &&
    document.activeElement === document.body
  ) {
    e.preventDefault();
    tracks();
    return;
  }
  if (mode === "finish") return;
  if (mode === "loading") {
    keys[e.code] = true;
    return;
  }
  if (mode !== "race" && e.code !== "Escape") return;
  e.preventDefault();
  if (!e.repeat) action(e.code);
  keys[e.code] = true;
};
onkeyup = (e) => (keys[e.code] = false);
onblur = () => {
  keys = {};
  if (demo) home();
  else if (mode === "race") pause();
};
document.addEventListener(
  "pointerdown",
  (e) => {
    attract = Date.now();
    if (demo) {
      e.stopPropagation();
      home();
    }
  },
  true,
);
// Each thumb owns a separate control. Release it even if Safari cancels the gesture.
const pressed = new Map();
function release(id) {
  const b = pressed.get(id);
  if (!b) return;
  pressed.delete(id);
  if (!Array.from(pressed.values()).includes(b)) {
    b.classList.remove("held");
    keys[b.dataset.key] = false;
  }
}
document.querySelectorAll("[data-key]").forEach((b) => {
  b.onpointerdown = (e) => {
    if (mode !== "race") return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    pressed.set(e.pointerId, b);
    b.classList.add("held");
    keys[b.dataset.key] = true;
  };
  b.onpointerup =
    b.onpointercancel =
    b.onlostpointercapture =
      (e) => release(e.pointerId);
});
function releaseAll() {
  for (const id of pressed.keys()) release(id);
}
window.addEventListener("blur", releaseAll);
window.addEventListener("orientationchange", releaseAll);
// Privacy settings and embedded browsers can deny gamepad access.
let padDenied = false;
function gamepad() {
  if (padDenied) return;
  try {
    return Array.from(navigator.getGamepads?.() || []).find(Boolean);
  } catch {
    padDenied = true;
  }
}
function input() {
  const p = gamepad(),
    buttons = p ? Array.from(p.buttons, (b) => b.pressed) : [];
  buttons.forEach((on, i) => {
    if (!on || pad[i]) return;
    if ($("#appHelp").open) return;
    if (demo) {
      home();
      return;
    }
    if (["title", "tracks", "garage"].includes(mode) && i >= 12 && i <= 15)
      navigate(i === 12 || i === 14 ? -1 : 1);
    else if (mode === "garage" && i === 1) $("#back").click();
    else if (mode === "title")
      (menu.contains(document.activeElement)
        ? document.activeElement
        : $("#start")
      ).click();
    else if (mode === "race")
      action({ 9: "Escape", 3: "KeyC", 4: "KeyT", 5: "KeyR" }[i]);
    else if (i === 0 || i === 9)
      (panel.contains(document.activeElement)
        ? document.activeElement
        : panel.querySelector("button")
      )?.click();
  });
  activePad = p;
  pad = buttons;
  const k = keys;
  let steer =
    k.ArrowLeft || k.KeyA || buttons[14]
      ? -1
      : k.ArrowRight || k.KeyD || buttons[15]
        ? 1
        : tilt
          ? axis
          : p?.axes[0] || 0;
  if (abs(steer) < 0.13) steer = 0;
  if (demo) steer = R.clamp(-g.d * 0.45, -1, 1);
  const brake = k.ArrowDown || k.KeyS || buttons[6];
  return (
    (k.ArrowUp || k.KeyW || buttons[7] ? 1 : demo || g.opts.auto ? 17 : 0) +
    (brake ? 2 : 0) +
    (k.Space || buttons[0] ? 4 : 0) +
    (k.ShiftLeft || k.ShiftRight || buttons[2] ? 8 : 0) +
    32 * (8 + Math.round(8 * steer))
  );
}
const abs = Math.abs;
function announce(msg, d = 90) {
  notice = d;
  $("#banner").textContent = msg;
}
function step(bits) {
  if (keys.Backspace || pad[8]) hold++;
  else hold = 0;
  if (hold > 50) {
    start();
    return;
  }
  if (notice && !--notice) $("#banner").textContent = "";
  log.push(bits);
  R.tick(g, bits);
  if (ghost && !ghost.done) R.tick(ghost, ghostData.log[g.t - 1]);
  if (demo) {
    announce("DEMO  •  PRESS START");
    if (g.t > 1200) home();
    return;
  }
  engineState = powertrain(g, bits, engineState);
  if (!document.hidden)
    rumble.update(
      activePad,
      g,
      opts.vibration,
      engineState.shifted,
      performance.now(),
    );
  for (const [msg, param] of g.events) {
    if (
      msg === "Wildlife!" ||
      msg === "Dust storm ahead!" ||
      msg === "Storm rolling in!" ||
      msg === "Welcome to Nevada"
    ) {
      speak(msg);
      announce(msg, 95);
      cue(830, 0.21, 490);
    } else if (
      R.pnwTrack &&
      [
        "Elk herd!",
        "Loose logs!",
        "Lift bridge ahead",
        "Coffee +50 boost",
        "Fog bank",
        "Sound View Ferry",
        "Log strike",
        "Mount Rainier",
      ].includes(msg)
    ) {
      const horn = msg === "Fog bank" || msg === "Sound View Ferry";
      cue(horn ? 138 : 440, horn ? 0.85 : 0.34, horn ? 116 : 880);
      if (msg === "Loose logs!" || msg === "Elk herd!") speak(msg);
      announce(msg, 80);
    } else if (msg === "Draft ready") {
      cue(660, 0.145, 990);
    } else if (msg === "Slingshot!") {
      cue(180, 0.24, 530);
    } else if (msg === "Slingshot pass!") {
      cue(730, 0.28, 1460);
      announce("CLEAN PASS  +15 BOOST", 60);
    } else if (msg === "Crash") {
      impactSound(param, g.v);
      if (param === "flip") announce("ROLL OVER!");
    } else if (msg === "Break") {
      impactSound(param, g.v);
    } else if (
      msg.startsWith("Backflip landed") ||
      msg.startsWith("Balanced!")
    ) {
      if (g.compression) impactSound("landing", g.v * g.compression);
      cue(510, 0.22, 1120);
      announce(msg, 72);
    } else if (msg === "Clean landing!" || msg === "Hard landing!") {
      impactSound("landing", g.v * g.compression);
      announce(
        msg === "Clean landing!" ? "CLEAN LANDING  +12 BOOST" : "HARD LANDING",
        52,
      );
    } else if (param) {
      cue(700, 0.52, 1380);
      announce(msg + "  +" + Math.round(param) + "s", 110);
      speak("Time extended!");
    } else if (msg === "Near miss!") {
      cue(260, 0.12, 570);
      if (!notice) announce(msg, 27);
    } else if (msg !== "Gaviota Pass") {
      if (opts.captions || !R.names.includes(msg)) announce(msg);
      if (R.names.includes(msg)) speak(msg);
    }
  }
  if (
    Math.ceil(g.time) !== Math.ceil(g.time + 1 / 60) &&
    g.time > 0 &&
    (Math.ceil(g.time) === 10 || g.time <= 5)
  ) {
    const msg = g.time > 5 ? "HURRY!" : String(Math.ceil(g.time));
    speak(msg);
    announce(msg, 50);
  }
  if (R === Rush && g.s >= 7060 && g.s < 7258 && g.v < 40)
    announce("BRIDGE • 90 MPH MIN", 20);
  if (g.done === "finish" && R !== Rush && !demo) {
    mode = "finish";
    $("#draft").hidden = true;
    silence();
    cue(520, 0.68, 1040);
    $("#route").textContent = "6/6 • FINISH";
    $("#clock").textContent = fmt(g.t);
    announce(
      R.pnwTrack
        ? "FINISH • SEATTLE"
        : R.vegasTrack
          ? "JACKPOT  •  LAS VEGAS"
          : "FINISH  •  MOUNT RUSHMORE",
    );
    setTimeout(() => {
      if (mode === "finish") result();
    }, 1900);
  } else if (g.done) result();
}
// Give the player a mirror cue for the closest active challenge.
function rivalCue(g) {
  let nearest,
    distance = Infinity;
  for (const a of g.rivals) {
    const gap = g.s - a.s;
    if (a.move === "grid" || gap < -6 || gap > 18 || Math.abs(gap) >= distance)
      continue;
    if (
      !(
        a.vsPlayer ||
        g.t < a.counter ||
        (a.v > g.v + 1 && Math.abs(a.d - g.d) < 5.4)
      )
    )
      continue;
    nearest = a;
    distance = Math.abs(gap);
  }
  if (!nearest) return "";
  const side = nearest.d - g.d;
  const label =
    nearest.move === "defend" && nearest.vsPlayer
      ? "defends"
      : side < -1
        ? "left"
        : side > 1
          ? "right"
          : nearest.s > g.s
            ? "ahead"
            : "behind";
  return '<span class="duel">' + nearest.name + " • " + label + "</span>";
}
function draw() {
  try {
    if (lost && !lite) throw Error("Graphics context lost");
    weatherFX(g, R);
    render(g, view, !!(keys.KeyB || pad[11]), 0, ghost);
  } catch (err) {
    if (lite) throw err;
    console.warn("Switching to Canvas graphics", err);
    mode = "loading";
    $("#banner").textContent = "SWITCHING GRAPHICS…";
    useLite()
      .then(() => {
        if (mode !== "loading") return;
        mode = "race";
        prev = performance.now();
        acc = 0;
        announce("LIGHTWEIGHT MODE", 60);
        draw();
      })
      .catch(loadingError);
    return;
  }
  hud.classList.toggle("cockpit", lite && view === 2 && !keys.KeyB && !pad[11]);
  if (demo) return;
  rev(g, engineState);
  $("#rank").innerHTML =
    "<strong>" +
    g.rank +
    "</strong>/10<br><small>" +
    (g.route?.name || R.names[g.seg]) +
    "</small>" +
    rivalCue(g);
  $("#clock").textContent = Math.max(0, g.time).toFixed(1);
  const draft = $("#draft");
  draft.hidden = !(g.sling || g.draft > 0.055);
  if (!draft.hidden) {
    const ready = g.draft >= R.draftReady;
    draft.className = g.sling ? "launch" : ready ? "ready" : "";
    draft.firstElementChild.textContent = g.sling
      ? "SLINGSHOT"
      : ready
        ? "DRAFT READY"
        : "DRAFT";
    draft.style.setProperty(
      "--charge",
      g.sling
        ? Math.min(1, g.sling / g.slingDuration)
        : Math.min(1, g.draft / R.draftReady),
    );
  }
  $("#clock").style.color = g.time <= 10 ? "#ff6754" : "white";
  $("#speed").innerHTML =
    Math.round(g.v * (opts.metric ? 3.6 : 2.237)) +
    " <small>" +
    (opts.metric ? "KM/H" : "MPH") +
    "</small>";
  const climate = R.seeded ? R.weather(g) : null;
  const lift =
    R.pnwTrack && g.s < R.lift && (opts.bridgeClock || g.s >= R.lift - 400)
      ? R.bridgeState(g)
      : null;
  $("#route").innerHTML =
    (lift
      ? (lift.raised ? "OPENS " : lift.warning ? "⚠ CLOSES " : "CLOSES ") +
        lift.seconds +
        "s<br>"
      : climate?.fog > 0.25
        ? "FOG • "
        : climate?.warning
          ? "⚠ STORM • "
          : climate?.rain
            ? "RAIN • "
            : climate?.dust
              ? "DUST • "
              : "") +
    "LEG " +
    (g.gate + 1) +
    "/6 • " +
    Math.ceil(R.gates[g.gate] - g.s) +
    ' m<meter max="' +
    R.total +
    '" value="' +
    g.s +
    '"></meter>' +
    (opts.preview &&
    R !== Rush &&
    ((R.canyonTrack && g.s > 6540 && g.s < 6940) ||
      Math.abs(R.roadYaw(g, g.s + 85) - R.roadYaw(g)) > 0.21)
      ? (R.canyonTrack && g.s > 6540 && g.s < 6940) ||
        R.roadYaw(g, g.s + 85) > R.roadYaw(g)
        ? "RIGHT ›› "
        : "‹‹ LEFT "
      : "") +
    (ghost ? "PB " + Math.round(g.s - ghost.s) + " m" : "");
  $("#power").innerHTML =
    "<small>" +
    (g.slide ? "DRIFT +" : g.off ? "OFF ROAD" : "BOOST") +
    '</small><meter max="100" value="' +
    g.boost +
    '"></meter>';
  hud.classList.toggle("boost", g.nitro && !opts.motion);
  hud.classList.toggle("hit", g.spin > 0 && !opts.flash);
}
function runFrame(now) {
  const dt = Math.min(250, now - prev);
  prev = now;
  if (
    mode === "title" &&
    !$("#appHelp").open &&
    document.hasFocus() &&
    !document.hidden &&
    Date.now() - attract > 20000
  ) {
    day = 0;
    start(true);
  }
  if (mode === "race") {
    const bits = input();
    acc += dt;
    while (acc >= 1000 / 60 && mode === "race") {
      step(bits);
      acc -= 1000 / 60;
    }
    if (mode === "race") draw();
    else if (mode === "finish") render(g, 0, false, 0);
  } else if (mode !== "finish" && (g || gamepad())) {
    if (!g) g = R.create();
    input();
  }
}
function frame(now) {
  try {
    runFrame(now);
  } catch (err) {
    loadingError(err);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

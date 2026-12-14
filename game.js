import { startAudio, mix, cue, speak, rev, stations } from "./audio.js";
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
  count,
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
  "← → Steer · ↑ Gas · ↓ Brake · Space Drift · Shift Boost · C Camera · B Look back · R / T Radio · Esc Pause · Hold Backspace to restart";
function screen(m, heading, html) {
  mode = m;
  panel.hidden = false;
  panel.innerHTML =
    "<small>PACIFIC RUSH &nbsp; / &nbsp; 101 NORTH</small><h2>" +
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
  rev(null);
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
function radio(dir = 1) {
  station = (station + dir + 4) % 4;
  mix(station, muted);
  $("#radio").textContent = "♫ " + stations[station];
  if ($("#channel")) $("#channel").textContent = "♫ " + stations[station];
}
function settings() {
  const paused = mode === "paused";
  let html = "";
  for (const [k, title, values] of [
    ["auto", "Auto-accelerate"],
    ["assist", "Steering assist", ["light", "strong", "off"]],
    ["brake", "Brake assist"],
    ["easy", "Extra time (+30%)"],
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
function setup(daily = false) {
  day = daily ? dayId() : 0;
  startAudio(opts);
  screen(
    "setup",
    daily ? "DAILY RUN" : "101 NORTH",
    btn("Race  ›", "race") +
      btn("♫ " + stations[station], "channel", true) +
      btn("Enable tilt", "tilt", true) +
      btn(
        lite ? "Reload for 3D" : "Race in lightweight mode",
        "graphics",
        true,
      ) +
      btn("Back", "back", true) +
      "<p><strong>12 KM &nbsp; • &nbsp; 10 RACERS &nbsp; • &nbsp; PAR 3:32</strong></p><p>Downtown LA → Hollywood Split → Valley Line → Conejo Descent → Ventura River → Rincon Point → Gaviota Pass</p><p>Beat the clock to win. Drift and pass close to charge boost. Hit the bridge jump at 90 mph or more.</p><p>" +
      help +
      "</p><p>Touch the speed to change camera. Tap ♫ for radio.</p>" +
      (day ? "<p>Today’s challenge • Heavy traffic</p>" : ""),
  );
  radio(0);
  $("#race").onclick = () => start();
  $("#graphics").onclick = () => {
    const url = new URL(location.href);
    if (lite) {
      url.searchParams.delete("graphics");
      location.assign(url.href);
      return;
    }
    lite = true;
    render = undefined;
    start();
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
        axis = Rush.clamp(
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
function category(day) {
  return (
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
  rev(null);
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
  render = (await import("./lite.js")).render;
}
async function start(isDemo = false) {
  try {
    await loadRace(isDemo);
  } catch (err) {
    loadingError(err);
  }
}
async function loadRace(isDemo) {
  demo = isDemo;
  keys = {};
  mode = "loading";
  panel.hidden = true;
  menu.hidden = true;
  hud.hidden = false;
  document.body.className = "play";
  $("#banner").textContent = "LOADING 101…";
  if (!render) {
    if (lite) await useLite();
    else
      try {
        render = (await import("./view.js?v=mobile3")).render;
      } catch (err) {
        console.warn("Switching to Canvas graphics", err);
        await useLite();
      }
  }
  if (mode !== "loading") return;
  g = Rush.create({ ...opts, daily: day });
  runGroup = category(day);
  log = [];
  view = 0;
  hold = 0;
  notice = 0;
  ghostData = read("ghost-v3-" + runGroup, null);
  ghost = ghostData ? Rush.create(ghostData.opts) : null;
  if (!demo) {
    startAudio(opts);
    radio(0);
  } else $("#radio").textContent = "Demo";
  count = demo ? 0 : 180;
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
  rev(null);
  mix(3, muted);
  screen(
    "paused",
    "PAUSED",
    "<p>" +
      Rush.names[g.seg] +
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
if (!location.hostname.endsWith("github.io"))
  fetch("./api/scores?group=all-standard")
    .then((r) => r.ok && r.json())
    .then((r) => (online = Array.isArray(r)))
    .catch(() => {});
async function board(group = category(0)) {
  let rows = read("board" + group, []),
    shared = false;
  screen("scores", "HOT TIMES", "<p>Loading…</p>");
  if (online)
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
      group.replace("-", " • ").toUpperCase() +
      "</p>" +
      btn("Title", "back") +
      btn("All-time", "all", true) +
      btn("Daily", "day", true) +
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
  rev(null);
  keys = {};
  mix(3, muted);
  const win = g.done === "finish";
  const medal =
    g.rank === 1 && g.t < 13200
      ? "Gold"
      : g.rank <= 3 || g.t < 14400
        ? "Silver"
        : "Bronze";
  const best = win && (!ghostData || log.length < ghostData.log.length);
  if (best) write("ghost-v3-" + runGroup, { opts: g.opts, log });
  const grid = [...g.rivals, { name: "YOU", s: g.s }].sort((a, b) => b.s - a.s);
  speak(win ? "Welcome to Gaviota!" : "Time up");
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
      (win && g.t < 12720 ? " • Under par" : "") +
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
      g.miss +
      " near misses • " +
      g.hits +
      " hits • " +
      Math.round(g.drift) +
      " m drift • " +
      g.air.toFixed(1) +
      " s airborne</p>" +
      g.splits
        .map(
          (v, i) =>
            "<li>" +
            Rush.posts[i] +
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
      fmt(g.t) +
      " • " +
      g.rank +
      "/10 " +
      location.href.split("#")[0];
    try {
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
    const row = { name, t: g.t },
      key = "board" + runGroup;
    write(key, [...read(key, []), row].sort((a, b) => a.t - b.t).slice(0, 10));
    $("#save").disabled = true;
    $("#again").disabled = true;
    $("#back").disabled = true;
    if (online)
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
    board(runGroup);
  };
  $("#initials").onkeydown = (e) => {
    if (e.key === "Enter") $("#save").click();
  };
}
$("#start").onclick = () => setup();
$("#settings").onclick = settings;
$("#scores").onclick = () => board();
$("#daily").onclick = () => setup(true);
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
    setup();
    return;
  }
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
    return navigator.getGamepads?.()[0];
  } catch {
    padDenied = true;
  }
}
function input() {
  const p = gamepad(),
    buttons = p ? Array.from(p.buttons, (b) => b.pressed) : [];
  buttons.forEach((on, i) => {
    if (!on || pad[i]) return;
    if (demo) {
      home();
      return;
    }
    if (mode === "title") setup();
    else if (mode === "race")
      action({ 9: "Escape", 3: "KeyC", 4: "KeyT", 5: "KeyR" }[i]);
    else if (i === 0 || i === 9) panel.querySelector("button")?.click();
  });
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
  if (demo) steer = Rush.clamp(-g.d * 0.45, -1, 1);
  const brake = k.ArrowDown || k.KeyS || buttons[6];
  return (
    (demo || g.opts.auto || k.ArrowUp || k.KeyW || buttons[7] ? 1 : 0) +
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
  if (count > 0) {
    if (count % 60 === 0) {
      announce(count / 60);
      cue(420);
      speak(String(count / 60));
    }
    if (--count === 0) {
      announce("GO!", 50);
      cue(960);
      speak("Go!");
    }
    return;
  }
  if (keys.Backspace || pad[8]) hold++;
  else hold = 0;
  if (hold > 50) {
    start();
    return;
  }
  if (notice && !--notice) $("#banner").textContent = "";
  log.push(bits);
  Rush.tick(g, bits);
  if (ghost && !ghost.done) Rush.tick(ghost, ghostData.log[g.t - 1]);
  if (demo) {
    announce("DEMO  •  PRESS START");
    if (g.t > 1200) home();
    return;
  }
  for (const [msg, param] of g.events) {
    if (msg === "Crash") {
      cue(165, 0.46, 31);
      if (param === "flip") announce("ROLL OVER!");
    } else if (param) {
      cue(700, 0.52, 1380);
      announce(msg + "  +" + Math.round(param) + "s", 110);
      speak("Time extended!");
    } else if (msg === "Near miss!") {
      cue(260, 0.12, 570);
      if (!notice) announce(msg, 27);
    } else if (msg !== "Gaviota Pass") {
      if (opts.captions || !Rush.names.includes(msg)) announce(msg);
      if (Rush.names.includes(msg)) speak(msg);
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
  if (g.s >= 7060 && g.s < 7258 && g.v < 40)
    announce("BRIDGE • 90 MPH MIN", 20);
  if (g.done) result();
}
function draw() {
  try {
    if (lost && !lite) throw Error("Graphics context lost");
    render(
      g,
      view,
      !!(keys.KeyB || pad[11]),
      opts.motion ? 0 : count / 180,
      ghost,
    );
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
  hud.classList.toggle("cockpit", view === 2 && !keys.KeyB && !pad[11]);
  if (demo) return;
  rev(g);
  $("#rank").innerHTML =
    "<strong>" +
    g.rank +
    "</strong>/10<br><small>" +
    Rush.names[g.seg] +
    "</small>";
  $("#clock").textContent = Math.max(0, g.time).toFixed(1);
  $("#clock").style.color = g.time <= 10 ? "#ff6754" : "white";
  $("#speed").innerHTML =
    Math.round(g.v * (opts.metric ? 3.6 : 2.237)) +
    " <small>" +
    (opts.metric ? "KM/H" : "MPH") +
    "</small>";
  $("#route").innerHTML =
    "LEG " +
    (g.gate + 1) +
    "/6 • " +
    Math.ceil(Rush.gates[g.gate] - g.s) +
    ' m<meter max="12000" value="' +
    g.s +
    '"></meter>' +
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
  } else if (g || gamepad()) {
    if (!g) g = Rush.create();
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

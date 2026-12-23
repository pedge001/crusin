export const stations = [
  "The Blitz • Surf",
  "Neon Wave FM",
  "Lowrider • Funk",
  "Radio off",
];
let vista = false,
  pnwRadio = false,
  vegasRadio = false,
  tireNoise,
  wind,
  windFilter,
  ambience,
  filter,
  lastChime = -1,
  echo,
  ac,
  music,
  fx,
  engine,
  motor,
  crank,
  exhaust,
  intake,
  hiss,
  profile,
  station = 0,
  beat = 0,
  next = 0,
  muted = false,
  options;
export function startAudio(o) {
  options = o;
  // Safari can deny audio or interrupt a context independently of graphics.
  // A partial graph must not be used by rev(), cue() or the music timer.
  try {
    if (!window.AudioContext) return;
    initAudio();
  } catch (error) {
    const failed = ac;
    ac = undefined;
    if (failed)
      try {
        failed.close().catch(() => {});
      } catch {}
    console.warn("Continuing without game audio", error);
  }
}
function initAudio() {
  if (!ac) {
    ac = new AudioContext();
    music = ac.createGain();
    fx = ac.createGain();
    engine = ac.createGain();
    music.connect(ac.destination);
    fx.connect(ac.destination);
    engine.connect(fx);
    engine.gain.value = 0;
    const delay = ac.createDelay();
    delay.delayTime.value = 0.16;
    echo = ac.createGain();
    echo.gain.value = 0;
    fx.connect(delay);
    delay.connect(echo);
    echo.connect(ac.destination);
    echo.connect(delay);
    motor = ac.createOscillator();
    profile = null;
    exhaust = ac.createBiquadFilter();
    exhaust.type = "lowpass";
    exhaust.Q.value = -3;
    motor.connect(exhaust);
    exhaust.connect(engine);
    motor.start();
    crank = ac.createOscillator();
    crank.type = "triangle";
    const low = ac.createGain();
    low.gain.value = 0.55;
    crank.connect(low);
    low.connect(engine);
    crank.start();
    // Filter a looping noise bed for the storm and distant crowd.
    const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = ac.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    filter = ac.createBiquadFilter();
    filter.type = "bandpass";
    ambience = ac.createGain();
    ambience.gain.value = 0;
    source.connect(filter);
    filter.connect(ambience);
    ambience.connect(fx);
    const rubber = ac.createBiquadFilter();
    rubber.type = "bandpass";
    rubber.frequency.value = 1120;
    rubber.Q.value = 5;
    tireNoise = ac.createGain();
    tireNoise.gain.value = 0;
    source.connect(rubber);
    rubber.connect(tireNoise);
    tireNoise.connect(fx);
    intake = ac.createBiquadFilter();
    intake.type = "bandpass";
    intake.Q.value = 1.4;
    hiss = ac.createGain();
    source.connect(intake);
    intake.connect(hiss);
    hiss.connect(engine);
    windFilter = ac.createBiquadFilter();
    windFilter.type = "bandpass";
    windFilter.Q.value = 0.84;
    wind = ac.createGain();
    wind.gain.value = 0;
    source.connect(windFilter);
    windFilter.connect(wind);
    wind.connect(fx);
    source.start();
    setInterval(sequence, 40);
  }
  ac.resume().catch(() => {});
  mix();
}
export function mix(id = station, mute = muted) {
  muted = mute;
  if (station !== id) {
    station = id;
    beat = 0;
    next = 0;
  }
  if (!ac) return;
  const level = muted ? 0 : options.master / 100;
  music.gain.value = (level * options.music) / 100;
  fx.gain.value = (level * options.fx) / 100;
  if (mute) window.speechSynthesis?.cancel();
}
function tone(hz, duration, type, vol, time, out, end) {
  const note = ac.createOscillator(),
    env = ac.createGain();
  note.type = type;
  note.frequency.value = hz;
  if (end) note.frequency.exponentialRampToValueAtTime(end, time + duration);
  env.gain.setValueAtTime(0.0001, time);
  env.gain.linearRampToValueAtTime(vol, time + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  note.connect(env);
  env.connect(out);
  note.start(time);
  note.stop(time + duration);
}
function sequence() {
  if (!ac || station === 3 || muted) return;
  if (next < ac.currentTime) next = ac.currentTime + 0.01;
  while (next < ac.currentTime + 0.12) {
    let i = beat % 16,
      bar = Math.floor(beat / 16);
    let chord = pnwRadio
      ? [
          [0, 4, 7, 2, -3, 5, 0, 2],
          [0, -2, 5, 3, 0, -2, 7, 5],
          [3, 5, 0, 7],
        ][station]
      : vegasRadio
        ? [
            [0, 7, 9, 5, 0, 5, 7, 7],
            [0, -5, 3, 7, 0, 3, 10, 7],
            [0, 3, 7, 5],
          ][station]
        : [
            [0, 5, 0, 7, 5, 0, 7, 5],
            [0, 3, -2, 5, 0, 7, 3, -2],
            [0, 0, 5, 3],
          ][station];
    let base = [82, 65, 55][station] * 2 ** (chord[bar % chord.length] / 12);
    if (vista && i % 4 === 0) {
      for (const f of [2, 3, 4]) tone(base * f, 1.1, "sine", 0.11, next, music);
    }
    if (i % 4 === 0) tone(145, 0.18, "sine", 0.32, next, music, 38);
    if (i % 8 === 4) tone(235, 0.105, "triangle", 0.15, next, music, 93);
    if (i % 2 === 0) tone(5900, 0.045, "square", 0.016, next, music, 3200);
    if ([0, 3, 6, 8, 10, 13].includes(i))
      tone(base * (i === 6 ? 2 : 1), 0.29, "triangle", 0.24, next, music);
    if (i % 2 === station % 2 || i === 7) {
      let scale = [
        [0, 4, 7, 9, 12, 16, 14],
        [0, 3, 7, 10, 12, 15, 19],
        [0, 3, 5, 7, 10, 12, 15],
      ][station];
      let f =
        base * 4 * 2 ** (scale[(i + bar * 3 + Math.floor(bar / 4)) % 7] / 12);
      tone(
        f,
        station === 1 ? 0.48 : 0.19,
        ["triangle", "sawtooth", "square"][station],
        [0.13, 0.04, 0.037][station],
        next,
        music,
      );
    }
    beat++;
    next +=
      15 /
      (pnwRadio
        ? [122, 132, 105]
        : vegasRadio
          ? [156, 124, 106]
          : [148, 114, 99])[station];
  }
}
export function cue(hz = 640, d = 0.32, end = hz) {
  if (ac) tone(hz, d, "triangle", 0.4, ac.currentTime, fx, end);
}
export function speak(text) {
  if (muted || !options?.voice) return;
  try {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    speechSynthesis.cancel();
    const line = new SpeechSynthesisUtterance(text);
    line.volume = (options.voice * options.master) / 10000;
    line.rate = 1.22;
    speechSynthesis.speak(line);
  } catch {}
}
export function rev(g, state) {
  if (!ac) return;
  const charge = g?.draft || 0;
  const rush = Math.min(1, (g?.sling || 0) / 98);
  windFilter.frequency.setTargetAtTime(
    315 + charge * 870 + rush * 1620,
    ac.currentTime,
    0.11,
  );
  wind.gain.setTargetAtTime(0.24 * charge + 0.48 * rush, ac.currentTime, 0.07);
  const scrub =
    g && !g.flight && g.h < 0.1
      ? g.slide || g.spin
        ? Math.min(13, g.v * 0.32)
        : g.scrub || 0
      : 0;
  tireNoise.gain.setTargetAtTime(
    Math.min(0.22, Math.max(0, scrub - 3) * 0.021),
    ac.currentTime,
    0.065,
  );
  pnwRadio = g?.track === "pnw";
  vista = pnwRadio && g.nw.vista > g.t;
  vegasRadio = g?.track === "vegas";
  let level = 0;
  if (pnwRadio) {
    const wet = Rush.pnw.weather(g),
      lift = Rush.pnw.bridgeState(g);
    filter.frequency.setTargetAtTime(
      wet.falls ? 1100 : wet.rain ? 2800 : 460,
      ac.currentTime,
      0.25,
    );
    level = wet.falls ? 0.34 : wet.intensity * 0.18 + 0.045;
    if (
      g.s > 4670 &&
      g.s < 4840 &&
      (lift.warning || lift.raised) &&
      lastChime !== lift.seconds
    ) {
      lastChime = lift.seconds;
      tone(940, 0.42, "sine", 0.13, ac.currentTime, fx);
    }
  } else if (vegasRadio) {
    const weather = Rush.vegas.weather(g);
    const city = g.s > 5550;
    filter.frequency.setTargetAtTime(
      weather.rain ? 3200 : city ? 630 : 290,
      ac.currentTime,
      0.15,
    );
    level =
      weather.intensity * (weather.rain ? 0.15 : 0.46) + (city ? 0.048 : 0);
    const block = Math.floor(g.s / 145);
    if (city && block !== lastChime) {
      lastChime = block;
      const notes = g.s > 6540 ? [659, 830, 988, 1318] : [988, 1318];
      notes.forEach((note, i) =>
        tone(note, 0.38, "sine", 0.087, ac.currentTime + i * 0.085, fx),
      );
    }
  } else lastChime = -1;
  ambience.gain.setTargetAtTime(level, ac.currentTime, 0.12);
  const track = g && (g.track === "coast" ? Rush : Rush[g.track]);
  const tunnel =
    track &&
    (track.tunnelAt(g.s) || (g.route && track.branch(g.route, g.s).covered));
  echo.gain.setTargetAtTime(tunnel && !muted ? 0.4 : 0, ac.currentTime, 0.06);
  const now = ac.currentTime;
  if (!g || !state) {
    engine.gain.setTargetAtTime(0, now, 0.025);
    return;
  }
  if (profile !== state.profile) {
    profile = state.profile;
    const harmonics = Float32Array.of(0, ...profile.partials);
    if (ac.createPeriodicWave && motor.setPeriodicWave) {
      motor.setPeriodicWave(
        ac.createPeriodicWave(new Float32Array(harmonics.length), harmonics),
      );
    } else motor.type = "triangle";
  }
  const { rpm, load } = state;
  const firing = (rpm * profile.pulses) / 60;
  motor.frequency.setTargetAtTime(firing, now, 0.046);
  crank.frequency.setTargetAtTime(rpm / 60, now, 0.055);
  exhaust.frequency.setTargetAtTime(200 + firing * (1.2 + load * 4), now, 0.06);
  intake.frequency.setTargetAtTime(
    (g.nitro ? 1900 : 310) + firing * 2.5,
    now,
    0.09,
  );
  hiss.gain.setTargetAtTime(g.nitro ? 0.85 : 0.06 + load * 0.25, now, 0.075);
  const levelEngine =
    ((0.12 + load * 0.18 + (rpm / profile.limit) * 0.05) *
      (options.engineVolume ?? 78)) /
    100;
  engine.gain.setTargetAtTime(levelEngine, now, 0.032);
}

// A short filtered noise transient plus the object's resonant pitch.
let lastImpact = -1,
  crunch;
export function impactSound(kind, speed) {
  if (!ac || muted || ac.currentTime - lastImpact < 0.052) return;
  lastImpact = ac.currentTime;
  const wood = ["fence", "crate"].includes(kind);
  const plastic = ["cone", "barrel"].includes(kind);
  const hard = ["spin", "flip", "scrape"].includes(kind);
  const duration = hard ? 0.43 : wood ? 0.22 : 0.15;
  const volume = Math.min(0.7, 0.18 + speed / 115);
  if (!crunch) {
    crunch = ac.createBuffer(1, Math.ceil(ac.sampleRate * 0.5), ac.sampleRate);
    const data = crunch.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const noise = ac.createBufferSource(),
    filter = ac.createBiquadFilter(),
    gain = ac.createGain();
  noise.buffer = crunch;
  filter.type = "lowpass";
  filter.frequency.value = wood ? 2750 : plastic ? 850 : 5700;
  filter.frequency.exponentialRampToValueAtTime(155, lastImpact + duration);
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.0001, lastImpact + duration);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(fx);
  noise.start(lastImpact);
  noise.stop(lastImpact + duration);
  tone(
    hard ? 138 : wood ? 410 : plastic ? 252 : 678,
    duration,
    "triangle",
    volume,
    lastImpact,
    fx,
    hard ? 32 : 74,
  );
  if (!wood && !plastic)
    tone(hard ? 278 : 1150, 0.21, "sine", 0.082, lastImpact + 0.037, fx, 190);
}

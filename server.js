const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const Rush = require("./sim");
const types = {
  png: "image/png",
  webmanifest: "application/manifest+json",
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  woff2: "font/woff2",
  webp: "image/webp",
  txt: "text/plain",
};
const dir =
  process.env.RAILWAY_VOLUME_MOUNT_PATH ||
  process.env.DATA_DIR ||
  path.join(__dirname, ".data");
fs.mkdirSync(dir, { recursive: true });
const file = path.join(dir, "scores.json");
const db = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
// Bind a run seed to its track. Keep the existing key for Vegas compatibility.
const keyPath = path.join(dir, ".vegas-key");
let seedKey;
try {
  seedKey = fs.readFileSync(keyPath);
} catch (err) {
  if (err.code !== "ENOENT") throw err;
  seedKey = crypto.randomBytes(32);
  fs.writeFileSync(keyPath, seedKey, { flag: "wx", mode: 0o600 });
}
function signature(seed, track) {
  return crypto
    .createHmac("sha256", seedKey)
    .update(track + ":" + seed)
    .digest("hex");
}
let limit = 0;
setInterval(() => (limit = 0), 60000).unref();
function verify({ name, log, opts }) {
  if (
    typeof name !== "string" ||
    !/^[A-Z]{3}$/.test(name) ||
    ["ASS", "FUK", "FCK", "SEX", "KKK", "CUM", "TIT", "DCK", "WTF"].includes(
      name,
    )
  )
    throw Error();
  if (
    !Array.isArray(log) ||
    log.length < 4500 ||
    log.length > 20000 ||
    !["light", "strong", "off"].includes(opts.assist)
  )
    throw Error();
  const now = Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
  if (opts.daily !== 0 && opts.daily !== now) throw Error();
  if (
    opts.track !== undefined &&
    !["coast", "canyon", "vegas", "pnw"].includes(opts.track)
  )
    throw Error();
  const R =
    opts.track === "pnw"
      ? Rush.pnw
      : opts.track === "vegas"
        ? Rush.vegas
        : opts.track === "canyon"
          ? Rush.canyon
          : Rush;
  if (opts.version !== R.version)
    throw Error();
  if (R.seeded) {
    if (!Number.isInteger(opts.seed) || opts.seed >>> 0 !== opts.seed)
      throw Error();
    if (
      opts.daily
        ? opts.seed !== opts.daily
        : opts.signature !== signature(opts.seed, R.id)
    )
      throw Error();
  }
  if (
    opts.car !== undefined &&
    (!Number.isInteger(opts.car) || !R.garage[opts.car])
  )
    throw Error();
  const g = R.create({
    car: opts.car,
    seed: opts.seed,
    early: !!opts.early,
    daily: opts.daily,
    assist: opts.assist,
    easy: !!opts.easy,
    brake: !!opts.brake,
  });
  // Deduplicate identical driving even if auto gas changes between pedals.
  const inputs = [];
  for (const bits of log) {
    if (
      !Number.isInteger(bits) ||
      bits < 0 ||
      bits > 543 ||
      (bits & 16 && !(bits & 1)) ||
      g.done
    )
      throw Error();
    R.tick(g, bits);
    inputs.push((bits & ~16) | (g.armed === g.t + 52 ? 16 : 0));
  }
  if (g.done !== "finish") throw Error();
  const group =
    (R === Rush ? "" : R.id + ".") +
    (opts.daily || "all") +
    "-" +
    (opts.easy || opts.brake || opts.assist === "strong"
      ? "assist"
      : "standard");
  const hash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify(
        g.car
          ? [g.car, R.seeded ? opts.seed : null, inputs]
          : R.seeded
            ? [opts.seed, inputs]
            : inputs,
      ),
    )
    .digest("hex");
  return {
    group,
    row: {
      name,
      t: g.t,
      car: g.car,
      hash,
      ...(R.seeded ? { seed: opts.seed, version: R.version } : {}),
    },
  };
}
const server = http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const send = (status, data) => {
      res.writeHead(status, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    if (
      ["/api/vegas-start", "/api/pnw-start"].includes(url.pathname) &&
      req.method === "POST"
    ) {
      const seed = crypto.randomBytes(4).readUInt32BE();
      return send(200, {
        seed,
        signature: signature(seed, url.pathname.split("/")[2].split("-")[0]),
      });
    }
    if (url.pathname === "/api/scores") {
      if (req.method === "GET") {
        const key = url.searchParams.get("group");
        if (
          !/^(?:(?:vegas|canyon|pnw)\.)?(all|\d{8})-(assist|standard)$/.test(
            key,
          )
        )
          return send(400, []);
        return send(
          200,
          (db[key] || []).map(({ name, t }) => ({ name, t })),
        );
      }
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        return send(400, {});
      if (++limit > 30) return send(429, {});
      let body = "",
        entry;
      try {
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 100000) return send(413, {});
        }
        entry = verify(JSON.parse(body));
      } catch {
        return send(400, { error: "Invalid run" });
      }
      const { group, row } = entry;
      const rows = db[group] || [];
      if (!rows.some((v) => v.hash === row.hash)) {
        db[group] = [...rows, row].sort((a, b) => a.t - b.t).slice(0, 10);
        try {
          fs.writeFileSync(file + ".tmp", JSON.stringify(db));
          fs.renameSync(file + ".tmp", file);
        } catch {
          db[group] = rows;
          return send(503, {});
        }
      }
      return send(200, { ok: true });
    }
    const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (
      !/^[\w-]+\.(html|js|css|woff2|webp|txt|png|webmanifest)$/.test(name) ||
      name === "server.js"
    )
      return res.writeHead(404).end();
    fs.readFile(path.join(__dirname, name), (err, data) => {
      if (err) return res.writeHead(404).end();
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Content-Type", types[name.split(".")[1]]);
      res.end(data);
    });
  });
if (require.main === module) server.listen(process.env.PORT || 3000, "0.0.0.0");
module.exports = server;

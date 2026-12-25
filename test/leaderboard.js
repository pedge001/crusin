// Exercise the real HTTP handlers against fresh, disposable scores and keys.
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { once } = require("node:events");
const drive = require("./matrix"),
  Rush = require("../sim");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rush-test-"));
process.env.RAILWAY_VOLUME_MOUNT_PATH = dir;
const server = require("../server");
async function run() {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api/";
  const submit = async (data, status) => {
    const response = await fetch(base + "scores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    assert.equal(response.status, status);
  };
  const board = async (group) =>
    (await fetch(base + "scores?group=" + group)).json();
  for (const R of [Rush, Rush.canyon, Rush.vegas, Rush.pnw]) {
    const ticket = R.seeded
      ? await (await fetch(base + R.id + "-start", { method: "POST" })).json()
      : {};
    const opts = {
      track: R.id,
      version: R.version,
      daily: 0,
      assist: "light",
      car: 1,
      ...ticket,
    };
    // Signed standard seeds vary each run. Give the deterministic test
    // driver enough time to weather storms without retrying seed selection.
    if (R.seeded) opts.easy = true;
    const category = R.seeded ? "assist" : "standard";
    const { g, log } = drive(R, opts, { verify: false });
    assert.equal(g.done, "finish", R.id);
    const data = { name: "ACE", opts, log, t: 1 };
    const group = (R === Rush ? "" : R.id + ".") + "all-";
    await submit(data, 200);
    await submit({ ...data, name: "BBB" }, 200);
    assert.deepEqual(await board(group + category), [{ name: "ACE", t: g.t }]);
    await submit({ ...data, opts: { ...opts, version: undefined } }, 400);
    await submit({ ...data, opts: { ...opts, version: R.version - 1 } }, 400);
    if (R.seeded) {
      await submit({ ...data, opts: { ...opts, signature: "invalid" } }, 400);
      await submit(
        {
          ...data,
          opts: {
            ...opts,
            track: R === Rush.pnw ? "vegas" : "pnw",
            version: R === Rush.pnw ? Rush.vegas.version : Rush.pnw.version,
          },
        },
        400,
      );
    }
    if (R === Rush) {
      await submit({ ...data, log: log.slice(0, -1) }, 400);
      await submit({ ...data, log: [...log, 257] }, 400);
      await submit({ ...data, log: [-1, ...log.slice(1)] }, 400);
      await submit({ ...data, log: [272, ...log.slice(1)] }, 400);
      await submit({ ...data, log: [544, ...log.slice(1)] }, 400);
      await submit({ ...data, log: log.map((b) => b | 16) }, 200);
      await submit(
        { ...data, opts: { ...opts, car: Rush.garage.length } },
        400,
      );
      await submit({ ...data, opts: { ...opts, easy: true } }, 200);
      assert.deepEqual(await board(group + "assist"), [
        { name: "ACE", t: g.t },
      ]);
    }
    assert.deepEqual(await board(group + category), [{ name: "ACE", t: g.t }]);
    console.log(R.id, "Server replay, deduplication and validation passed");
  }
}
run().finally(() => {
  server.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

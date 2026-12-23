// Run the actual worker handlers against an isolated, subdirectory-scoped cache.
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const root = "https://example.test/crusin/",
  handlers = {},
  stored = new Set(),
  deleted = [];
let cacheKey,
  claimed = false;
const caches = {
  async open(name) {
    cacheKey = name;
    return {
      async addAll(requests) {
        for (const r of requests) {
          assert(r.url.startsWith(root));
          const file = r.url.slice(root.length);
          assert(fs.statSync(file).size > 0);
          stored.add(file);
        }
      },
    };
  },
  async keys() {
    return [cacheKey, cacheKey + "-old", "another-game"];
  },
  async delete(key) {
    deleted.push(key);
  },
  async match(url, options) {
    assert.equal(options.cacheName, cacheKey);
    return stored.has(url.slice(root.length)) ? url : null;
  },
};
const self = {
  registration: { scope: root },
  clients: {
    async claim() {
      claimed = true;
    },
  },
  addEventListener: (k, f) => (handlers[k] = f),
};
vm.runInNewContext(fs.readFileSync("sw.js", "utf8"), {
  URL,
  Request,
  caches,
  self,
});
function dispatch(name, path = "", method = "GET") {
  let task;
  handlers[name]({
    request: { url: new URL(path, root).href, method },
    waitUntil: (p) => (task = p),
    respondWith: (p) => (task = p),
  });
  return task;
}
async function test() {
  await dispatch("install");
  await dispatch("activate");
  assert(claimed);
  const release = require("../package.json").version;
  const html = fs.readFileSync("index.html", "utf8");
  assert(html.includes('id="release">v' + release + "<"));
  assert(html.includes("game.js?v=rush" + release + '"'));
  assert(cacheKey.endsWith(":v" + release));
  assert.deepEqual(deleted, [cacheKey + "-old"]);
  for (const file of fs.readdirSync(".")) {
    if (
      !/\.(js|html|css|png|webp|woff2|webmanifest)$/.test(file) ||
      ["server.js", "sw.js"].includes(file)
    )
      continue;
    assert(stored.has(file), "Missing from offline cache: " + file);
    assert.equal(await dispatch("fetch", file + "?v=test"), root + file);
  }
  assert.equal(await dispatch("fetch", "?graphics=lite"), root + "index.html");
  for (const path of [
    "api/scores?group=all-standard",
    "api/scores",
    "../game.js",
    "https://other.test/index.html",
    "server.js",
    "sw.js",
  ])
    assert.equal(dispatch("fetch", path), undefined);
  assert.equal(dispatch("fetch", "index.html", "POST"), undefined);
  const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest"));
  assert.equal(new URL(manifest.start_url, root).href, root);
  assert.equal(manifest.display, "standalone");
  for (const icon of manifest.icons) {
    const png = fs.readFileSync(icon.src);
    assert.equal(icon.sizes, png.readUInt32BE(16) + "x" + png.readUInt32BE(20));
  }
  console.log(
    "Install, offline assets, scope, upgrade, API bypass and icons passed.",
    stored.size,
    "files",
  );
}
test().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

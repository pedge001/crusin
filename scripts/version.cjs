// npm version updates package.json first. Stamp the static page and offline
// cache together so both Railway and GitHub Pages work without a build step.
const fs = require("node:fs");
const { version } = require("../package.json");
for (const file of fs.readdirSync(".")) {
  if (!/\.(html|js)$/.test(file)) continue;
  const source = fs.readFileSync(file, "utf8");
  let next = source.replaceAll(/\?v=rush[\d.]+/g, "?v=rush" + version);
  if (file === "index.html")
    next = next.replace(/id="release">v[\d.]+/, 'id="release">v' + version);
  if (file === "sw.js")
    next = next.replace(/prefix \+ "v[\d.]+"/, 'prefix + "v' + version + '"');
  if (next !== source) fs.writeFileSync(file, next);
}

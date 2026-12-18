// SPDX-License-Identifier: Apache-2.0
import {readFileSync, writeFileSync} from "node:fs";
const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
const script = ["engine.mjs", "cases.mjs", "web/app.js"]
  .map(path => read(path).replace(/^export /gm, "")).join("\n");
if (/<\/script/i.test(script)) throw Error("Unsafe inline script");
const html = read("web/template.html")
  .replace("/* STYLE */", () => read("web/style.css"))
  .replace("/* MODULE */", () => script);
if (process.argv.includes("--check")) {
  if (read("index.html") !== html) throw Error("Run node replay/build.mjs");
} else {
  writeFileSync(new URL("index.html", import.meta.url), html);
}

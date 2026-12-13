/**
 * Bundles the sketch into `play.html`, one page that plays from a file.
 *
 * Run it as `node make-page.mjs`.
 */

import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

const here = new URL(".", import.meta.url);

/** The modules the page is made of, each after the ones it imports. */
const MODULES = [
  "../sketch/engine.mjs",
  "../art/fuzz.mjs",
  "../sound/synth.mjs",
  "../sound/sounds.mjs",
  "page/feel.mjs",
  "page/view.mjs",
  "page/play.mjs",
  "page/main.mjs",
];

/** What stands in for the sounds while they are not made yet. */
const SILENT = {
  "synth.mjs": "{ RATE: 44100 }",
  "sounds.mjs":
    "{ SOUNDS: {}, LADDER: [1, 1.122, 1.26, 1.498, 1.682, 2, 2.245, 2.52] }",
};

/**
 * Returns a module's source as a function that hands back its exports, so
 * the modules can share one script without sharing their names.
 *
 * @param {string} name The module's file name.
 * @param {string} source
 * @returns {string}
 */
function wrap(name, source) {
  /** @type {string[]} */
  const names = [];
  const body = source
    .replace(
      /import\s*\{([^}]*)\}\s*from\s*"([^"]+)";/g,
      (_, list, from) => `const {${list}} = __m["${basename(from)}"];`,
    )
    .replace(
      /^export (async function|function|const|class) (\w+)/gm,
      (_, kind, id) => {
        names.push(id);
        return `${kind} ${id}`;
      },
    );
  if (/^(import|export) /m.test(body)) {
    throw new Error(`${name} has an import or export this script can't read`);
  }
  return `__m["${name}"] = (() => {\n${body}\nreturn { ${names.join(", ")} };\n})();`;
}

/**
 * Builds the page and returns where it was written.
 *
 * @returns {Promise<string>}
 */
export async function makePage() {
  const parts = ["const __m = {};"];
  for (const path of MODULES) {
    const url = new URL(path, here);
    const name = basename(path);
    if (!existsSync(url)) {
      if (!(name in SILENT)) throw new Error(`${path} is missing`);
      parts.push(
        `__m["${name}"] = ${SILENT[/** @type {keyof typeof SILENT} */ (name)]};`,
      );
      continue;
    }
    parts.push(wrap(name, await readFile(url, "utf8")));
  }
  const script = parts.join("\n");
  if (script.includes("</script")) throw new Error("A script would end early");
  const html = (await readFile(new URL("page/page.html", here), "utf8"))
    .replace("/*STYLE*/", () => "")
    .replace(/<style>\s*<\/style>/, () => `<style>\n__STYLE__\n</style>`);
  const css = await readFile(new URL("page/page.css", here), "utf8");
  const out = html
    .replace("__STYLE__", () => css)
    .replace("/*SCRIPT*/", () => `"use strict";\n${script}`);
  const to = new URL("play.html", here);
  await writeFile(to, out);
  return fileURLToPath(to);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(await makePage());
}

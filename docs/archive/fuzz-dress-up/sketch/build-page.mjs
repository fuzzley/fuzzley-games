/**
 * Builds the sketch as one page that plays from disk, with nothing loaded
 * from anywhere else: `mocks/house-of-loom.html`.
 *
 * Run it as `node docs/archive/fuzz-dress-up/sketch/build-page.mjs`.
 */

import { execFile } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { tidy } from "../tidy.mjs";

const run = promisify(execFile);
const here = (/** @type {string} */ path) =>
  fileURLToPath(new URL(path, import.meta.url));

const { stdout } = await run(
  here("../../../../frontend/node_modules/.bin/esbuild"),
  [here("room/app.mjs"), "--bundle", "--format=iife", "--target=es2022"],
  { maxBuffer: 16 * 1024 * 1024 },
);
const page = await readFile(here("room/page.html"), "utf8");
const out = here("../mocks/house-of-loom.html");
// The formatter needs a second pass to settle around the bundle's comments.
let built = page.replace("/*APP*/", () =>
  stdout.replaceAll("</script", "<\\/script"),
);
for (let pass = 0; pass < 4; pass++) {
  const next = await tidy(out, built);
  if (next === built) break;
  built = next;
}
await writeFile(out, built);
console.log(
  `Wrote mocks/house-of-loom.html, ${Math.round(built.length / 1024)} KB.`,
);

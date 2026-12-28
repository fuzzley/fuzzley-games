/**
 * Formats text the design's scripts write, so the folder passes the
 * repository's Prettier check.
 */

import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Returns the folder that holds the repository's installed packages.
 *
 * @returns {string}
 */
export function packages() {
  let folder = dirname(fileURLToPath(import.meta.url));
  for (;;) {
    const found = join(folder, "frontend", "node_modules");
    if (existsSync(found)) return found;
    const up = dirname(folder);
    if (up === folder)
      throw new Error("no frontend/node_modules above this folder");
    folder = up;
  }
}

/**
 * Loads one of the repository's installed packages by name.
 *
 * @param {string} name
 * @returns {any}
 */
export function load(name) {
  return createRequire(join(packages(), "x.js"))(name);
}

/**
 * Formats a file's text as Prettier would.
 *
 * @param {string} text
 * @param {string} path The file the text is for, which says how to read it.
 * @returns {Promise<string>}
 */
export async function tidy(text, path) {
  const prettier = load("prettier");
  const options = (await prettier.resolveConfig(path)) ?? {};
  return prettier.format(text, { ...options, filepath: path });
}

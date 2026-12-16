/**
 * Formats text the scripts here write, so the folder passes
 * `prettier --check` without a hand's help.
 */

import { createRequire } from "node:module";

const require = createRequire(
  new URL("../../../frontend/package.json", import.meta.url),
);
/** @type {typeof import('prettier')} */
const prettier = require("prettier");

/**
 * Returns text formatted as the repository's Prettier would format it.
 *
 * @param {string} text
 * @param {'markdown' | 'json' | 'html' | 'babel'} parser
 * @returns {Promise<string>}
 */
export function tidy(text, parser) {
  return prettier.format(text, { parser });
}

/**
 * Returns the `sharp` the frontend has installed.
 *
 * @returns {typeof import('sharp')}
 */
export function sharp() {
  return require("sharp");
}

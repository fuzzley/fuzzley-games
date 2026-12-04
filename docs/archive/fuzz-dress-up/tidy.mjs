/**
 * Formats what the scripts here write, as the repository's formatter would,
 * so a file written by a script passes the same check as one written by hand.
 */

import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const prettier = createRequire(new URL("../../../frontend/", import.meta.url))(
  "prettier",
);

/**
 * Returns a file's text formatted for the place it will be written to.
 *
 * @param {URL | string} file Where the text will be written.
 * @param {string} text
 * @returns {Promise<string>}
 */
export async function tidy(file, text) {
  const filepath = typeof file === "string" ? file : fileURLToPath(file);
  const config = await prettier.resolveConfig(filepath);
  return prettier.format(text, { ...config, filepath });
}

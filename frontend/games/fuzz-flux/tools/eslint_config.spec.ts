// The workspace's eslint.config.js, whose blocks set one rule's options in
// turn, so a later block's take the place of an earlier's for a file both
// match: the specs' helpers' fence must pass over the files held as the
// rules are, or theirs would take the place of the rules'.

import { join } from "node:path";
import { isListOf, isRecord } from "@fz/core/json";
import { ESLint } from "eslint";
import { HELD_AS_RULES } from "../eslint.config.js";

const ROOT = join(import.meta.dirname, "..");

/** The rule both fences set. */
const FENCE = "@typescript-eslint/no-restricted-imports";

/** A file of the rules, whose fence every file held as the rules are keeps. */
const RULES = "src/rules/move/play.ts";

/** A helper of src/testing/ that isn't held as the rules are. */
const HELPER = "src/testing/made_up.ts";

/**
 * Returns the config ESLint works out for each file, by its path from the
 * workspace's folder.
 */
async function configsOf(
  files: readonly string[],
): Promise<ReadonlyMap<string, unknown>> {
  const eslint = new ESLint({ cwd: ROOT });
  const configs = new Map<string, unknown>();
  for (const file of files) {
    configs.set(file, await eslint.calculateConfigForFile(join(ROOT, file)));
  }
  return configs;
}

/**
 * Returns the patterns of imports the workspace's config refuses a file,
 * and throws where it refuses none, or only warns, so no spec holds an
 * empty fence.
 */
function fenceOf(
  configs: ReadonlyMap<string, unknown>,
  file: string,
): Record<string, unknown>[] {
  if (!configs.has(file)) {
    throw new Error(`No config was worked out for ${file}.`);
  }
  const config = configs.get(file);
  const rules = isRecord(config) ? config["rules"] : undefined;
  const rule: unknown = isRecord(rules) ? rules[FENCE] : undefined;
  // ESLint gives a rule's severity as a number, 2 for an error; a block
  // that sets a severity alone keeps the options before it.
  if (!Array.isArray(rule) || rule[0] !== 2) {
    throw new Error(`The config doesn't refuse ${file}'s imports as errors.`);
  }
  const options: unknown = rule[1];
  const patterns: unknown = isRecord(options) ? options["patterns"] : [];
  if (!isListOf(patterns, isRecord) || patterns.length === 0) {
    throw new Error(`The config refuses ${file} no imports.`);
  }
  return patterns;
}

describe("eslint.config.js", () => {
  let configs: ReadonlyMap<string, unknown> = new Map();

  // Working out the first file's config loads the workspace's config and
  // every plugin it takes, which can take longer than a case's 5 s on a
  // busy machine, so every file's is worked out once, before the cases,
  // under a limit of its own.
  beforeAll(async () => {
    configs = await configsOf([RULES, ...HELD_AS_RULES, HELPER]);
  }, 30_000);

  it.each(HELD_AS_RULES)(
    "holds %s to every pattern of the rules' fence",
    (file) => {
      const rules = fenceOf(configs, RULES);

      const held = fenceOf(configs, file);

      expect(held).toEqual(expect.arrayContaining(rules));
    },
  );

  it("holds a helper of src/testing/ off the list to the helpers' fence, which takes Angular by type alone", () => {
    const helper = fenceOf(configs, HELPER);

    expect(
      helper.map(({ group, allowTypeImports }) => ({
        group,
        allowTypeImports,
      })),
    ).toEqual([{ group: ["@angular/*"], allowTypeImports: true }]);
  });
});

import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { ESLint } from "eslint";
import type { Config } from "eslint/config";
import {
  angular,
  phaser,
  scripts,
  templates,
  tests,
  typescript,
} from "../presets/eslint/index.ts";

/** A tsconfig.json that takes in everything under `src/`. */
const TSCONFIG = JSON.stringify({
  compilerOptions: {
    strict: true,
    noEmit: true,
    module: "preserve",
    moduleResolution: "bundler",
    target: "ES2022",
  },
  include: ["src"],
});

/**
 * A block that keeps typescript-eslint from taking each lint for a single run.
 *
 * Where `CI` is `true`, as CI sets it, it takes each lint for one run of the
 * command line and keeps the program it builds for each tsconfig.json for the
 * rest of the process, so the ESLint specs, a workspace of their own each,
 * would fill the worker's heap.
 */
const LONG_RUN: Config = {
  languageOptions: {
    parserOptions: { disallowAutomaticSingleRunInference: true },
  },
};

/** The blocks a workspace whose code is all under `src/` would use. */
function workspace(root: string): Config[] {
  return [
    ...typescript({ root, files: ["src/**/*.ts"] }),
    ...angular({ files: ["src/**/*.ts"], prefix: "fz" }),
    ...templates({ files: ["src/**/*.html"] }),
    ...tests({ files: ["src/**/*.spec.ts"] }),
    ...phaser({ files: ["src/scene/**/*.ts"] }),
    ...scripts({ files: ["tools/**/*.mjs"] }),
  ];
}

/** Phaser's global namespace, as its types declare it, whichever build runs. */
export const PHASER_TYPES =
  "declare namespace Phaser {\n  const VERSION: string;\n}\n" +
  'declare module "phaser" {\n  export = Phaser;\n}\n';

/** A module that reads Phaser's version from the global, importing nothing. */
export const READS_GLOBAL_PHASER = "export const version = Phaser.VERSION;\n";

/** The rule each layer's fence is, which adds to the testing fence's. */
export const FENCE = "@typescript-eslint/no-restricted-imports";

/**
 * How long a spec file's first lint may take: it loads TypeScript's libraries
 * and typescript-eslint's rules, which every lint after it reuses. On CI's
 * runner it has taken 4.7 s of a test's 5 s, where each lint after it takes
 * a tenth of a second.
 */
export const FIRST_LINT_TIMEOUT_MS = 30_000;

/**
 * Creates a temporary workspace with the given files and ESLint instance, runs
 * `use`, and removes the temporary folder once it settles.
 */
async function withWorkspace<T>(
  files: Readonly<Record<string, string>>,
  blocks: readonly Config[] | ((root: string) => readonly Config[]),
  use: (eslint: ESLint, root: string) => Promise<T>,
): Promise<T> {
  const root = await mkdtemp(join(tmpdir(), "fz-dev-eslint-"));
  try {
    await writeFile(join(root, "tsconfig.json"), TSCONFIG);
    for (const [name, text] of Object.entries(files)) {
      await mkdir(dirname(join(root, name)), { recursive: true });
      await writeFile(join(root, name), text);
    }
    const given = typeof blocks === "function" ? blocks(root) : blocks;
    const eslint = new ESLint({
      cwd: root,
      overrideConfigFile: true,
      overrideConfig: [...workspace(root), ...given, LONG_RUN],
    });
    return await use(eslint, root);
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 10 });
  }
}

/**
 * Writes files into a workspace of their own, lints them with the standard
 * workspace blocks and any extra blocks given (or built from the workspace's
 * folder), and returns the rules each file breaks.
 */
export async function lint(
  files: Readonly<Record<string, string>>,
  blocks: readonly Config[] | ((root: string) => readonly Config[]) = [],
): Promise<Record<string, string[]>> {
  return withWorkspace(files, blocks, async (eslint, root) => {
    const results = await eslint.lintFiles(Object.keys(files));
    return Object.fromEntries(
      results.map((result) => [
        result.filePath.slice(root.length + 1).replaceAll("\\", "/"),
        result.messages.map((message) => message.ruleId ?? message.message),
      ]),
    );
  });
}

/** Returns whether a value is a non-null plain record. */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Returns the `@typescript-eslint/no-restricted-imports` patterns ESLint
 * resolves as errors for each file in a synthetic workspace configured with
 * `workspace()` and the given blocks, or `undefined` where the rule is not set
 * to error on that file.
 */
export async function fencePatternsOf(
  files: readonly string[],
  blocks: readonly Config[] | ((root: string) => readonly Config[]),
): Promise<Record<string, readonly Record<string, unknown>[] | undefined>> {
  const stubs = Object.fromEntries(
    files.map((file) => [file, "export const ok = true;\n"]),
  );
  return withWorkspace(stubs, blocks, async (eslint, root) => {
    const entries = await Promise.all(
      files.map(async (file) => {
        const config = await eslint.calculateConfigForFile(join(root, file));
        const rule = config?.rules?.[FENCE];
        if (rule?.[0] !== 2) {
          return [file, undefined] as const;
        }
        const options = rule[1];
        const patterns =
          isRecord(options) && Array.isArray(options["patterns"])
            ? options["patterns"].filter(isRecord)
            : [];
        return [file, patterns] as const;
      }),
    );
    return Object.fromEntries(entries);
  });
}

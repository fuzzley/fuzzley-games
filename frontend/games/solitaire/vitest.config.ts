import { globSync, readFileSync } from "node:fs";
import path from "node:path";
import angular, {
  type AnalogIntegrationPlugin,
} from "@analogjs/vite-plugin-angular";
import {
  angularSpecs,
  coverage,
  nodeSpecs,
  phaserFromCommonJs,
  rootSettings,
} from "@fz/dev/vitest";
import { normalizePath } from "vite";
import { configDefaults, defineConfig } from "vitest/config";

const ROOT = import.meta.dirname;

/** Every spec, as globs from the workspace's folder. */
const SPECS = ["src/**/*.spec.ts", "tools/**/*.spec.ts"];

/**
 * The specs that ask for a page with `// @vitest-environment jsdom`, which
 * run in `dom`, beside Angular's TestBed and a headless Phaser. Every other
 * spec runs in `pure`, in Node, with neither.
 *
 * Read from the specs themselves, the line Vitest reads, since those that ask
 * for a page are spread through `src/` rather than kept in folders of their
 * own. They are read as Vitest starts, so a spec added, or given the line or
 * rid of it, while `yarn test:watch` runs moves to its project once Vitest
 * starts again.
 */
const PAGE_SPECS = SPECS.flatMap((glob) =>
  globSync(glob, { cwd: ROOT }),
).filter((file) =>
  /@vitest-environment\s+jsdom\b/.test(
    readFileSync(path.join(ROOT, file), "utf8"),
  ),
);

/**
 * The code holding nothing Analog's plugin must compile, such as a decorated
 * class, which `dom` compiles with Vite's oxc, as `pure` does, so coverage
 * adds up a file's runs in both: compiled two ways, each of its functions
 * would count twice, untested in the project that never calls it. In the
 * shell, that is the history, the catalog but its service, and the browser's,
 * the board's and the settings' plain modules.
 */
const PLAIN_CODE = new RegExp(
  `^${escaped(normalizePath(ROOT))}/src/(?:(?:engine|games|ui/app/history)/.*|ui/app/(?:catalog/(?!game_catalog\\.service\\.ts$)[^/]*|browser/game_(?:browser_item|search)|play/(?:game_position|skeleton_slots)|settings/table_felt))\\.ts$`,
);

export default defineConfig({
  plugins: [phaserFromCommonJs()],
  test: {
    ...rootSettings(),
    coverage: coverage({
      // The specs' setup and helpers stand beside the code, and are measured
      // by none of its floors.
      exclude: ["src/*-setup.ts", "src/**/testing/**"],
      thresholds: {
        // A floor a little under the suite's real figures; raise it as they
        // rise.
        statements: 95,
        branches: 88,
        functions: 96,
        lines: 96,
      },
    }),
    projects: [
      {
        extends: true,
        plugins: [angular(), passedByAnalog(PLAIN_CODE)],
        // Analog's plugin turns oxc off unless a config sets it, so this
        // turns it back on for the code the plugin passes by.
        oxc: { include: PLAIN_CODE },
        test: {
          ...angularSpecs(),
          name: "dom",
          setupFiles: ["src/random-setup.ts", "src/test-setup.ts"],
          include: PAGE_SPECS,
        },
      },
      {
        extends: true,
        test: {
          ...nodeSpecs(SPECS),
          name: "pure",
          setupFiles: ["src/random-setup.ts"],
          exclude: [...configDefaults.exclude, ...PAGE_SPECS],
        },
      },
    ],
  },
  resolve: {
    alias: [
      {
        find: /^@\//,
        replacement: path.resolve(ROOT, "./src") + "/",
      },
    ],
  },
});

/**
 * Returns a plugin that has Analog's plugin pass by the files whose path a
 * pattern matches, through the `analog.setup()` hook Analog runs on every
 * plugin in its config.
 */
function passedByAnalog(files: RegExp): AnalogIntegrationPlugin {
  return {
    name: "passed-by-analog",
    analog: {
      setup(context) {
        context.registerTransformFilter((_code, id) => !files.test(id));
      },
    },
  };
}

/** Returns text a `RegExp` matches as it is. */
function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

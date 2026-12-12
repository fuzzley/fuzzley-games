// The Vitest settings every workspace's specs share. A workspace's
// vitest.config.ts gives its floors, and its files where they differ:
//
//     export default defineConfig(angularTests({ thresholds: { ... } }));

import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { availableParallelism, devNull } from "node:os";
import { join } from "node:path";
import angular, {
  type AnalogIntegrationPlugin,
} from "@analogjs/vite-plugin-angular";
// Every workspace's config type-checks this file, and some can't take a
// module's `.ts` name, so it imports its own library's by the package's.
import { type Env, onCi } from "@fz/dev/script";
import { SlowTests } from "@fz/dev/slow-tests";
import { type Plugin, normalizePath } from "vite";
import {
  type TestProjectInlineConfiguration,
  type ViteUserConfig,
  configDefaults,
} from "vitest/config";
import type { CoverageOptions, InlineConfig } from "vitest/node";

/** The floors `yarn test:coverage` fails below, for the whole suite or by glob. */
export type Thresholds = NonNullable<CoverageOptions["thresholds"]>;

/** The floor a glob's files are held to together, as a share of each measure. */
export type Floor = Readonly<
  Record<"statements" | "branches" | "functions" | "lines", number>
>;

/** Says what a workspace's coverage measures, and the floors it holds. */
export interface Coverage {
  /**
   * The files measured, as globs from the workspace's folder: every `.ts`
   * file under `src/` unless given.
   */
  readonly include?: readonly string[];
  /** The files left out of what `include` names. */
  readonly exclude?: readonly string[];
  /**
   * Floors a little under the suite's real figures, raised as they rise, so
   * that coverage only ever goes up.
   */
  readonly thresholds: Thresholds;
}

/**
 * Says which of an Angular workspace's specs run in which Vitest project, by
 * folders named from the workspace's (`src/rules`), or by `.ts` files.
 */
export interface Projects {
  /** The workspace's folder, its config's `import.meta.dirname`. */
  readonly root: string;
  /**
   * The folders whose specs touch no page, such as the rules' and the
   * view's, and any other spec that touches none, by its file, which run in
   * `pure`, in Node; `dom` runs every other spec under `src/`, in jsdom with
   * Analog's plugin.
   *
   * Their code must hold nothing Analog's plugin must compile, such as a
   * decorated class: `dom` compiles it with Vite's oxc, as `pure` does, so
   * that coverage counts it once. A spec named by its file brings none of
   * the code it imports, which goes in `shared` where a spec in `dom` runs
   * it too.
   */
  readonly pure: readonly string[];
  /**
   * The folders of the specs that play or lay out every level or wave, or
   * such a spec by its file, which run in `sim`, in Node, and which a
   * `test:coverage` script runs apart, without the coverage that would slow
   * them several times over. A folder may be a glob, such as one that
   * matches a folder named benchmarks in any layer.
   */
  readonly sim?: readonly string[];
  /**
   * The folders, or the modules by their files, whose code `pure`'s specs
   * import though their own specs run in `dom`, such as the site's models,
   * which its scripts read: `dom` compiles their code with Vite's oxc, as it
   * does `pure`'s, so that coverage adds up their runs in both.
   */
  readonly shared?: readonly string[];
}

/**
 * Says what an Angular workspace's coverage measures and the floors it
 * holds, the projects its specs run in, where it splits them, and what a
 * build defines for its code.
 */
export interface AngularTests extends Coverage {
  /** The projects its specs run in: one, in jsdom, unless given. */
  readonly projects?: Projects;
  /**
   * The names its code reads that a build defines, each with the code Vite
   * puts in its place in every spec, as its `define` does, such as a stamp
   * of the build.
   */
  readonly define?: Readonly<Record<string, string>>;
}

/** The settings that say how and where a workspace's specs run. */
export type Specs = Pick<
  InlineConfig,
  "globals" | "environment" | "setupFiles" | "include" | "pool"
>;

/** How many workers a workspace's specs run on, where a config says. */
export type Workers = Pick<InlineConfig, "maxWorkers">;

/** The settings a workspace's root config holds for every run of its specs. */
export type RootSettings = Workers &
  Pick<InlineConfig, "vmMemoryLimit" | "reporters" | "includeTaskLocation">;

/**
 * The heap a worker of a vm pool, which runs the Angular specs, may hold
 * after a spec file before Vitest starts a fresh one. Left alone, it is the
 * machine's memory over the workers, the whole of it for a run on one, and
 * a worker grows toward it file by file.
 *
 * Measured with `--logHeapUsage`, House of Loom's 85 specs in jsdom on four
 * workers left a worker about 160 MB after its first file and some 25 MB
 * more after each, near 700 MB by its 21st. 512 MB keeps a worker within
 * the 1 GB `yarn verify` counts for each, with room for what a file holds
 * while it runs and what a worker keeps outside its heap.
 */
const VM_MEMORY_LIMIT = "512MB";

/**
 * The environment the specs of a workspace that runs in Node see: git reads
 * neither the machine's config nor its user's, whose hooks, signing or
 * default branch could fail a spec that runs it. A spec that commits names
 * its own author.
 */
const NODE_SPECS_ENV: Readonly<Record<string, string>> = {
  GIT_CONFIG_GLOBAL: devNull,
  GIT_CONFIG_NOSYSTEM: "1",
};

/**
 * Returns the V8 coverage settings, reported as text, and as HTML too unless
 * `CI` is `true`, since nothing on CI reads it.
 */
export function coverage(
  { include = ["src/**/*.ts"], exclude, thresholds }: Coverage,
  env: Env = process.env,
): NonNullable<InlineConfig["coverage"]> {
  return {
    provider: "v8",
    reporter: onCi(env) ? ["text"] : ["text", "html"],
    include: [...include],
    // Left out when there is nothing to leave out, so Vitest's own stand.
    ...(exclude === undefined ? {} : { exclude: [...exclude] }),
    thresholds,
  };
}

/**
 * Returns the floor files are held to together, for a workspace's
 * `thresholds`, keyed by one glob that matches each of them: none for no
 * files. The files are plain paths from the workspace's folder, such as
 * those a game holds as its rules are.
 */
export function jointFloor(
  files: readonly string[],
  floor: Floor,
): Readonly<Record<string, Floor>> {
  const [first, ...rest] = files;
  if (first === undefined) {
    return {};
  }
  // A brace of one path matches nothing, as a glob reads `{a}` as itself.
  return { [rest.length === 0 ? first : `{${files.join(",")}}`]: floor };
}

/**
 * Returns how many workers a run started in one workspace gets: off CI,
 * where the machine is shared, about a quarter of its cores, rather than
 * Vitest's all but one; on CI, Vitest's. The root's `yarn test` and
 * `yarn verify` hand each Vitest its share with `--maxWorkers`, which wins
 * over a config's.
 */
export function workers(
  env: Env = process.env,
  cores: number = availableParallelism(),
): Workers {
  return onCi(env) ? {} : { maxWorkers: Math.ceil(cores / 4) };
}

/**
 * Returns the settings a workspace's root config holds for every run of its
 * specs: the {@link workers}, which a project declared with
 * `extends: false` doesn't take from it and must be handed too; and, which
 * Vitest reads from the root config alone, how far a vm pool's worker grows
 * before a fresh one starts, and Vitest's own reporters with
 * {@link SlowTests}, which annotates each test at the line Vitest is asked
 * to find.
 */
export function rootSettings(env: Env = process.env): RootSettings {
  return {
    ...workers(env),
    vmMemoryLimit: VM_MEMORY_LIMIT,
    reporters: [...configDefaults.reporters, new SlowTests({ env })],
    includeTaskLocation: true,
  };
}

/**
 * Returns how an Angular workspace's specs run: every spec under `src/`, in
 * jsdom, after `src/test-setup.ts`, in Analog's pool.
 */
export function angularSpecs(): Specs {
  return {
    // Not optional: TestBed and Testing Library register their teardown on
    // the global afterEach.
    globals: true,
    environment: "jsdom",
    setupFiles: ["src/test-setup.ts"],
    include: ["src/**/*.spec.ts"],
    // The pool Analog's plugin sets, named here for a project that shares
    // its config's server: it takes the `test` options Vitest captured
    // before the plugin's config hook sets the pool, and would run in
    // `forks`.
    pool: "vmThreads",
  };
}

/** Returns how specs that run in Node do: every spec `include` names, under `src/` unless given. */
export function nodeSpecs(
  include: readonly string[] = ["src/**/*.spec.ts"],
): Specs {
  return { globals: true, environment: "node", include: [...include] };
}

/**
 * Returns the config of a workspace whose specs test Angular code, with
 * Analog's plugin to compile it and Phaser loaded from its CommonJS build,
 * in one project or in those it names, with {@link rootSettings}. Coverage
 * leaves out `src/test-setup.ts`.
 */
export function angularTests({
  exclude = [],
  projects,
  define,
  ...rest
}: AngularTests): ViteUserConfig {
  const measured = coverage({
    ...rest,
    exclude: ["src/test-setup.ts", ...exclude],
  });
  if (projects === undefined) {
    return {
      plugins: [angular(), rawLeftToVite(), phaserFromCommonJs()],
      ...defining(define),
      test: { ...angularSpecs(), ...rootSettings(), coverage: measured },
    };
  }
  return {
    test: {
      ...rootSettings(),
      coverage: measured,
      projects: angularProjects(projects, define),
    },
  };
}

/**
 * Returns the config of a workspace whose specs run in Node, with
 * {@link rootSettings}, where git reads no config of the machine's.
 */
export function nodeTests(settings: Coverage): ViteUserConfig {
  return {
    test: {
      ...nodeSpecs(),
      ...rootSettings(),
      env: NODE_SPECS_ENV,
      coverage: coverage(settings),
    },
  };
}

/**
 * Resolves `phaser`, ahead of Vite, to the build Node's `require()` loads
 * from the file that imports it: Phaser's CommonJS build, which Vitest loads
 * as it is, rather than through Vite.
 *
 * Its ESM build is a `.js` file in a package Node reads as CommonJS, so
 * Vitest would run the whole bundle through Vite, and every spec file
 * evaluate what that makes, several times the bundle's size with its source
 * map: enough, on CI, to time out the first spec in a file that starts a
 * game.
 */
export function phaserFromCommonJs(): Plugin {
  return {
    name: "phaser-from-commonjs",
    enforce: "pre",
    resolveId: {
      filter: { id: /^phaser$/ },
      handler(_id, importer) {
        if (importer === undefined) {
          return null;
        }
        try {
          return createRequire(importer).resolve("phaser");
        } catch {
          // Not a file Node can resolve from, or no Phaser to be found
          // there: Vite resolves it as it would have.
          return null;
        }
      },
    },
  };
}

/**
 * Returns the Vitest projects an Angular workspace's specs run in, each a
 * config of its own, so each starts only what its specs need: `dom`,
 * `pure` and, where it has simulations, `sim`. Each is handed what the
 * workspace defines, and the {@link workers} the root has, neither of which
 * it would take from it, and the second of which Vitest needs alike in each
 * to run them side by side.
 */
function angularProjects(
  { root, pure, sim = [], shared = [] }: Projects,
  define: Readonly<Record<string, string>> | undefined,
): TestProjectInlineConfiguration[] {
  const compilers = compilersOf(root, [...pure, ...shared]);
  const simulations = specsIn(sim);
  const threads = workers();
  const defined = defining(define);
  const projects: TestProjectInlineConfiguration[] = [
    {
      extends: false,
      ...defined,
      plugins: [
        angular(),
        compilers.analog,
        rawLeftToVite(),
        phaserFromCommonJs(),
        forwardAddedAndRemoved(),
        keyedBy(
          [
            readFileSync(import.meta.filename, "utf8"),
            compilers.oxc.include.source,
            ...["tsconfig.json", "tsconfig.spec.json"].map((name) =>
              textOf(join(root, name)),
            ),
            JSON.stringify(define ?? {}),
          ].join("\n"),
        ),
      ],
      oxc: compilers.oxc,
      test: {
        name: "dom",
        ...angularSpecs(),
        ...threads,
        // Every spec under `src/` the other two don't run, so none there
        // runs in neither.
        exclude: [...configDefaults.exclude, ...simulations, ...specsIn(pure)],
      },
    },
    {
      extends: false,
      ...defined,
      test: {
        name: "pure",
        ...nodeSpecs(specsIn(pure)),
        ...threads,
        exclude: [...configDefaults.exclude, ...simulations],
      },
    },
  ];
  if (sim.length > 0) {
    projects.push({
      extends: false,
      ...defined,
      test: { name: "sim", ...nodeSpecs(simulations), ...threads },
    });
  }
  return projects;
}

/**
 * Returns how `dom` compiles its code: that of the folders and files it is
 * handed, `pure`'s and those whose code `pure`'s specs share, with Vite's
 * oxc, as `pure` does, and the rest with Analog's plugin, which passes the
 * first by.
 *
 * Coverage adds up a file's runs in two projects only where both compiled
 * it alike, or each of its functions would count twice, untested in the
 * project that never calls it.
 */
function compilersOf(
  root: string,
  entries: readonly string[],
): {
  readonly analog: AnalogIntegrationPlugin;
  readonly oxc: { readonly include: RegExp };
} {
  const shared = new RegExp(
    `^${escaped(normalizePath(root))}/(?:${entries.map(codeIn).join("|")})$`,
  );
  return {
    analog: passedByAnalog(shared),
    // Analog's plugin turns oxc off unless a config sets it, so this turns
    // it back on for the code the plugin passes by.
    oxc: { include: shared },
  };
}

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

/**
 * Returns a plugin that has Analog's plugin leave a `?raw` import to Vite,
 * which makes it the file's text.
 *
 * Analog 3.0.1 compiles a `?raw` import of a `.ts` file as TypeScript,
 * which loses the text, a regression fixed in analogjs/analog#2904 but not
 * yet released. This can go once a release holds the fix.
 */
function rawLeftToVite(): AnalogIntegrationPlugin {
  return {
    name: "raw-left-to-vite",
    analog: {
      setup(context) {
        // The ids Vite's asset plugin loads as a file's text.
        context.registerTransformFilter(
          (_code, id) => !/[?&]raw(?:&|$)/.test(id),
        );
      },
    },
  };
}

/** Returns a file's text, or nothing where there is no such file. */
function textOf(path: string): string {
  return existsSync(path) ? readFileSync(path, "utf8") : "";
}

/** Returns a config's `define`, left out where a workspace defines nothing. */
function defining(
  define: Readonly<Record<string, string>> | undefined,
): Pick<ViteUserConfig, "define"> {
  return define === undefined ? {} : { define: { ...define } };
}

/** Returns the globs of the specs each entry names: a file itself, or every spec under a folder. */
function specsIn(entries: readonly string[]): string[] {
  return entries.map((entry) =>
    isFile(entry) ? entry : `${entry}/**/*.spec.ts`,
  );
}

/** Returns the pattern of the code an entry names: a file itself, or every `.ts` file under a folder. */
function codeIn(entry: string): string {
  return isFile(entry) ? escaped(entry) : `${escaped(entry)}/.*\\.ts`;
}

/** Returns whether an entry of {@link Projects} names a file, by its `.ts` name, rather than a folder. */
function isFile(entry: string): boolean {
  return entry.endsWith(".ts");
}

/** Returns text a `RegExp` matches as it is. */
function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Hands a project's own Vite server each file the config's watcher sees
 * added or removed, since Vitest watches through that one alone, so Analog's
 * plugin takes a new component into its program while `yarn test:watch`
 * runs.
 */
function forwardAddedAndRemoved(): Plugin {
  return {
    name: "forward-added-and-removed",
    configureVitest({ vitest, project }) {
      const from = vitest.vite.watcher;
      const to = project.vite.watcher;
      if (from === to) {
        return;
      }
      from.on("add", (file: string) => to.emit("add", file));
      from.on("unlink", (file: string) => to.emit("unlink", file));
    },
  };
}

/**
 * Keys a project's cached modules by a text standing for its config, which
 * Vitest leaves out of the key of a project declared with `extends: false`,
 * so a change to how its plugins compile, such as what Analog's passes by,
 * compiles afresh rather than being read from the cache.
 */
function keyedBy(text: string): Plugin {
  return {
    name: "keyed-by",
    configureVitest({ defineCacheKeyGenerator }) {
      defineCacheKeyGenerator(() => text);
    },
  };
}

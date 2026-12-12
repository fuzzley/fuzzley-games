import { realpathSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { devNull, tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { type Plugin, createServer, normalizePath, resolveConfig } from "vite";
import {
  type TestProjectInlineConfiguration,
  type ViteUserConfig,
  configDefaults,
} from "vitest/config";
import {
  type CacheKeyIdGeneratorContext,
  type CliOptions,
  type Vitest,
  type VitestPluginContext,
  createVitest,
} from "vitest/node";
import { SlowTests } from "./slow_tests.ts";
import {
  type Projects,
  angularSpecs,
  angularTests,
  coverage,
  jointFloor,
  nodeSpecs,
  nodeTests,
  phaserFromCommonJs,
  rootSettings,
  workers,
} from "./vitest.ts";

/** Floors a suite would set. */
const THRESHOLDS = { statements: 90, branches: 80, functions: 90, lines: 90 };

/** The folder a game's specs are placed from. */
const ROOT = "/games/breaker";

/** How a game splits its specs into projects. */
const PROJECTS: Projects = {
  root: ROOT,
  pure: ["src/rules", "src/testing", "tools"],
  sim: ["src/rules/every_level", "src/every_wave"],
};

/** Returns the names of the plugins a config adds. */
function pluginNames(plugins: unknown[] | undefined): string[] {
  return (plugins ?? [])
    .flat(Infinity)
    .map((plugin) => (plugin as Plugin).name);
}

/** Returns the plugin a project adds by its name. */
function pluginOf(
  project: TestProjectInlineConfiguration | undefined,
  name: string,
): Plugin {
  const plugins: unknown[] = project?.plugins ?? [];
  const plugin = plugins
    .flat(Infinity)
    .find(
      (each): each is Plugin =>
        typeof each === "object" &&
        each !== null &&
        "name" in each &&
        each.name === name,
    );
  if (plugin === undefined) {
    throw new Error(`The project adds no plugin named ${name}.`);
  }
  return plugin;
}

/**
 * Returns what a project's Analog plugin makes of a decorated class at a
 * path, and what it warns of, outside any program it has compiled.
 *
 * Vite resolves the project's config first, since Analog's plugin takes in
 * the plugins that narrow what it compiles only once a config is resolved.
 */
async function analogCompiled(
  project: TestProjectInlineConfiguration | undefined,
  id: string,
): Promise<{ compiled: unknown; warnings: string[] }> {
  const { plugins } = await resolveConfig(
    {
      configFile: false,
      root: ROOT,
      logLevel: "silent",
      plugins: project?.plugins ?? [],
    },
    "serve",
  );
  const hook = pluginOf(
    { plugins: [...plugins] },
    "@analogjs/vite-plugin-angular",
  ).transform;
  const handler = typeof hook === "function" ? hook : hook?.handler;
  if (handler === undefined) {
    throw new Error("Analog's plugin compiles nothing.");
  }
  const warnings: string[] = [];
  const compiled: unknown = await Reflect.apply(
    handler,
    { warn: (message: string) => warnings.push(message) },
    ["@Component({})\nexport class Board {}\n", id],
  );
  return { compiled, warnings };
}

/**
 * Phaser's package, as far as resolving it goes: its ESM build for `import`,
 * its CommonJS build for `require()`.
 */
const PHASER: Readonly<Record<string, string>> = {
  "node_modules/phaser/package.json": JSON.stringify({
    name: "phaser",
    main: "./src/phaser.js",
    exports: {
      ".": {
        import: "./dist/phaser.esm.js",
        require: "./dist/phaser.js",
        default: "./dist/phaser.esm.js",
      },
    },
  }),
  "node_modules/phaser/dist/phaser.esm.js": "export {};\n",
  "node_modules/phaser/dist/phaser.js": "module.exports = {};\n",
};

/** A package of ESM alone, beside Phaser. */
const OTHER: Readonly<Record<string, string>> = {
  "node_modules/other/package.json": JSON.stringify({
    name: "other",
    type: "module",
    exports: "./index.js",
  }),
  "node_modules/other/index.js": "export {};\n",
};

/** The file each import is resolved from, in the folder the packages are in. */
const IMPORTER = "src/scene/scene.ts";

/**
 * Returns the path, from the folder, of the file a Vite server with
 * {@link phaserFromCommonJs} resolves an import from {@link IMPORTER} to, in
 * a folder holding the packages' files, or nothing where it resolves none.
 */
async function resolvedByVite(
  id: string,
  packages: Readonly<Record<string, string>>,
): Promise<string | null> {
  return inFolder([IMPORTER], async (folder) => {
    // The folder as Vite and Node both resolve into it, whatever links or
    // short names the temporary folder's path takes.
    const root = realpathSync.native(folder);
    for (const [file, text] of Object.entries(packages)) {
      await written(root, file, text);
    }
    const vite = await createServer({
      root,
      configFile: false,
      logLevel: "silent",
      server: { middlewareMode: true, ws: false },
      // As Vitest's server has it, so an import resolves to its own file
      // rather than to a bundle of the optimizer's.
      optimizeDeps: { noDiscovery: true, include: [] },
      plugins: [phaserFromCommonJs()],
    });
    try {
      // Vitest resolves the imports of a spec in jsdom in Vite's client
      // environment.
      const resolved = await vite.environments.client.pluginContainer.resolveId(
        id,
        join(root, IMPORTER),
      );
      return resolved === null
        ? null
        : normalizePath(relative(root, resolved.id));
    } finally {
      await vite.close();
    }
  });
}

/** Returns what {@link phaserFromCommonJs}'s hook resolves `phaser` to, imported from no file. */
async function resolvedFromNoFile(): Promise<unknown> {
  const hook = phaserFromCommonJs().resolveId;
  const handler = typeof hook === "function" ? hook : hook?.handler;
  if (handler === undefined) {
    throw new Error("The plugin resolves nothing.");
  }
  const resolved: unknown = await Reflect.apply(handler, {}, [
    "phaser",
    undefined,
    { isEntry: true },
  ]);
  return resolved;
}

/** Returns the key a project's `keyed-by` plugin gives Vitest's module cache. */
function cacheKeyOf(
  project: TestProjectInlineConfiguration | undefined,
): ReturnType<Parameters<VitestPluginContext["defineCacheKeyGenerator"]>[0]> {
  const configure = pluginOf(project, "keyed-by").configureVitest;
  let key: ReturnType<typeof cacheKeyOf> = undefined;
  const file: Pick<CacheKeyIdGeneratorContext, "id" | "sourceCode"> = {
    id: `${ROOT}/src/rules/field.ts`,
    sourceCode: "",
  };
  const context: Pick<VitestPluginContext, "defineCacheKeyGenerator"> = {
    defineCacheKeyGenerator: (generate) => {
      // The generator reads nothing of the file it keys.
      key = generate(file as CacheKeyIdGeneratorContext);
    },
  };
  // The hook reads nothing of its context but where to define the generator.
  configure?.(context as VitestPluginContext);
  return key;
}

/** Returns the projects a config declares inline, by name. */
function projectsOf(
  config: ViteUserConfig,
): Map<string, TestProjectInlineConfiguration> {
  const inline = (config.test?.projects ?? []).filter(
    (project): project is TestProjectInlineConfiguration =>
      typeof project === "object" && "test" in project,
  );
  return new Map(
    inline.map((project) => {
      const name = project.test?.name;
      return [typeof name === "string" ? name : "", project];
    }),
  );
}

/** Returns the code a project leaves to oxc, which it names by a pattern. */
function oxcCodeOf(
  project: TestProjectInlineConfiguration | undefined,
): RegExp {
  const include = project?.oxc === false ? undefined : project?.oxc?.include;
  if (!(include instanceof RegExp)) {
    throw new Error("The project names no pattern of code for oxc.");
  }
  return include;
}

/** Returns a folder of its own holding the files, each empty. */
async function folderWith(files: readonly string[]): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "fz-dev-projects-"));
  for (const file of files) {
    await written(root, file, "");
  }
  return root;
}

/** Writes files into a folder of their own, hands it to `use` and removes it. */
async function inFolder<T>(
  files: readonly string[],
  use: (root: string) => Promise<T>,
): Promise<T> {
  const root = await folderWith(files);
  try {
    return await use(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

/** Writes a file under a folder, with the folders it sits in. */
async function written(
  root: string,
  file: string,
  text: string,
): Promise<void> {
  await mkdir(dirname(join(root, file)), { recursive: true });
  await writeFile(join(root, file), text);
}

/** Vitest, started on a folder of its own, and that folder. */
interface Started {
  readonly vitest: Vitest;
  readonly root: string;
}

/**
 * Starts Vitest, given the projects and the options a command line would
 * hand it, on a folder of its own holding the files, for {@link stopped} to
 * close and remove. Where it can't start, it removes the folder itself.
 */
async function started(
  files: readonly string[],
  projects: Omit<Projects, "root">,
  options: Pick<CliOptions, "maxWorkers">,
): Promise<Started> {
  const root = await folderWith(files);
  try {
    const config = angularTests({
      thresholds: THRESHOLDS,
      projects: { ...projects, root },
    });
    const vitest = await createVitest(
      { config: false, root, watch: false, ...options },
      { ...config, logLevel: "silent" },
    );
    return { vitest, root };
  } catch (error) {
    await rm(root, { recursive: true, force: true });
    throw error;
  }
}

/** Closes the Vitest {@link started} started, and removes its folder. */
async function stopped({ vitest, root }: Started): Promise<void> {
  await vitest.close();
  await rm(root, { recursive: true, force: true });
}

/**
 * Returns the projects each spec runs in, by its path, as Vitest places the
 * files, so a spec run twice, or in none, shows.
 */
async function placements({
  vitest,
  root,
}: Started): Promise<Record<string, string[]>> {
  const specs = await vitest.globTestSpecifications();
  const placed: Record<string, string[]> = {};
  for (const spec of specs) {
    const path = normalizePath(relative(root, spec.moduleId));
    placed[path] = [...(placed[path] ?? []), spec.project.name];
  }
  return placed;
}

describe("coverage", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("measures every .ts file under src/ with V8, as text and HTML off CI", () => {
    const settings = coverage({ thresholds: THRESHOLDS }, {});

    expect(settings).toEqual({
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      thresholds: THRESHOLDS,
    });
  });

  it("reports as text alone on CI, where nothing reads the HTML", () => {
    const settings = coverage({ thresholds: THRESHOLDS }, { CI: "true" });

    expect(settings.reporter).toEqual(["text"]);
  });

  it("writes the HTML where CI is anything but true", () => {
    const settings = coverage({ thresholds: THRESHOLDS }, { CI: "false" });

    expect(settings.reporter).toEqual(["text", "html"]);
  });

  it("reads CI from the process unless handed an environment", () => {
    vi.stubEnv("CI", "true");

    const config = nodeTests({ thresholds: THRESHOLDS });

    expect(config.test?.coverage).toMatchObject({ reporter: ["text"] });
  });

  it("leaves Vitest's exclusions alone when it is given none", () => {
    const settings = coverage({ thresholds: THRESHOLDS });

    expect(settings).not.toHaveProperty("exclude");
  });

  it("measures the files it is given, less the ones it leaves out", () => {
    const settings = coverage({
      include: ["src/**/*.ts", "tools/**/*.mjs"],
      exclude: ["src/main.ts"],
      thresholds: THRESHOLDS,
    });

    expect(settings).toMatchObject({
      include: ["src/**/*.ts", "tools/**/*.mjs"],
      exclude: ["src/main.ts"],
    });
  });
});

describe("angularSpecs", () => {
  it("runs every spec under src/ in jsdom, with globals, after the setup file", () => {
    const specs = angularSpecs();

    expect(specs).toMatchObject({
      globals: true,
      environment: "jsdom",
      setupFiles: ["src/test-setup.ts"],
      include: ["src/**/*.spec.ts"],
    });
  });

  it("runs them in the pool Analog's plugin sets, which a project sharing its config's server would miss", () => {
    const specs = angularSpecs();

    expect(specs.pool).toBe("vmThreads");
  });
});

describe("nodeSpecs", () => {
  it("runs every spec under src/ in Node, with globals", () => {
    const specs = nodeSpecs();

    expect(specs).toEqual({
      globals: true,
      environment: "node",
      include: ["src/**/*.spec.ts"],
    });
  });

  it("runs the specs it is given", () => {
    const specs = nodeSpecs(["tools/**/*.spec.ts"]);

    expect(specs.include).toEqual(["tools/**/*.spec.ts"]);
  });
});

describe("angularTests", () => {
  it("compiles Angular with Analog's plugin", () => {
    const config = angularTests({ thresholds: THRESHOLDS });

    expect(pluginNames(config.plugins)).toContain(
      "@analogjs/vite-plugin-angular",
    );
  });

  it("has Analog's plugin leave a ?raw import to Vite, but look at the file itself", async () => {
    const config = angularTests({ thresholds: THRESHOLDS });
    const project = { plugins: config.plugins ?? [] };

    const raw = await analogCompiled(project, `${ROOT}/src/app/board.ts?raw`);
    const looked = await analogCompiled(project, `${ROOT}/src/app/board.ts`);

    expect(raw).toEqual({ compiled: undefined, warnings: [] });
    expect(looked.warnings).toHaveLength(1);
  });

  it("loads Phaser from its CommonJS build", () => {
    const config = angularTests({ thresholds: THRESHOLDS });

    expect(pluginNames(config.plugins)).toContain("phaser-from-commonjs");
  });

  it("runs the specs as angularSpecs says", () => {
    const config = angularTests({ thresholds: THRESHOLDS });

    expect(config.test).toMatchObject(angularSpecs());
  });

  it("runs the specs on the root's settings", () => {
    const config = angularTests({ thresholds: THRESHOLDS });

    expect(config.test).toMatchObject(rootSettings());
  });

  it("leaves the setup file out of coverage, with the files it is given", () => {
    const config = angularTests({
      exclude: ["src/main.ts"],
      thresholds: THRESHOLDS,
    });

    expect(config.test?.coverage).toMatchObject({
      exclude: ["src/test-setup.ts", "src/main.ts"],
      thresholds: THRESHOLDS,
    });
  });

  it("defines for the specs' code what it is handed", () => {
    const config = angularTests({
      thresholds: THRESHOLDS,
      define: { __STAMP__: '"dev"' },
    });

    expect(config.define).toEqual({ __STAMP__: '"dev"' });
  });

  it("defines nothing where it is handed nothing", () => {
    const config = angularTests({ thresholds: THRESHOLDS });

    expect("define" in config).toBe(false);
  });
});

describe("angularTests, given projects", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("measures the projects together, on the root's settings, with no plugin of its own", () => {
    const config = angularTests({
      exclude: ["src/main.ts"],
      thresholds: THRESHOLDS,
      projects: PROJECTS,
    });

    expect(config).toMatchObject({
      test: {
        ...rootSettings(),
        coverage: coverage({
          exclude: ["src/test-setup.ts", "src/main.ts"],
          thresholds: THRESHOLDS,
        }),
      },
    });
    expect(config.plugins).toBeUndefined();
  });

  it("compiles Angular with Analog's plugin in dom alone", () => {
    const projects = projectsOf(
      angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
    );

    expect(
      [...projects].map(([name, project]) => [
        name,
        pluginNames(project.plugins).includes("@analogjs/vite-plugin-angular"),
      ]),
    ).toEqual([
      ["dom", true],
      ["pure", false],
      ["sim", false],
    ]);
  });

  it("loads Phaser from its CommonJS build in dom alone, where a spec can start a game", () => {
    const projects = projectsOf(
      angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
    );

    expect(
      [...projects].map(([name, project]) => [
        name,
        pluginNames(project.plugins).includes("phaser-from-commonjs"),
      ]),
    ).toEqual([
      ["dom", true],
      ["pure", false],
      ["sim", false],
    ]);
  });

  it("declares each project apart from the config, so none inherits another's plugins or setup", () => {
    const projects = projectsOf(
      angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
    );

    expect([...projects.values()].map((project) => project.extends)).toEqual([
      false,
      false,
      false,
    ]);
  });

  it("runs dom in jsdom after the setup, and pure and sim in Node", () => {
    const projects = projectsOf(
      angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
    );

    expect(
      [...projects.values()].map((project) => project.test?.environment),
    ).toEqual(["jsdom", "node", "node"]);
  });

  it("declares no sim for a workspace with no simulations", () => {
    const projects = projectsOf(
      angularTests({
        thresholds: THRESHOLDS,
        projects: { root: ROOT, pure: ["src/rules"] },
      }),
    );

    expect([...projects.keys()]).toEqual(["dom", "pure"]);
  });

  it("leaves to oxc in dom the code of pure's folders, but not any other code", () => {
    const shared = oxcCodeOf(
      projectsOf(
        angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
      ).get("dom"),
    );

    expect(
      [
        `${ROOT}/src/rules/field.ts`,
        `${ROOT}/src/testing/picture.ts`,
        `${ROOT}/src/app/board.component.ts`,
        `${ROOT}/src/rulesets/field.ts`,
        "/games/other/src/rules/field.ts",
      ].map((id) => shared.test(id)),
    ).toEqual([true, true, false, false, false]);
  });

  it("leaves to oxc in dom the code of the folders it shares with pure, but runs their specs in dom alone", () => {
    const projects = projectsOf(
      angularTests({
        thresholds: THRESHOLDS,
        projects: { ...PROJECTS, shared: ["src/models"] },
      }),
    );
    const dom = projects.get("dom");

    expect({
      oxc: oxcCodeOf(dom).test(`${ROOT}/src/models/catalog.ts`),
      domLeavesOut: dom?.test?.exclude?.includes("src/models/**/*.spec.ts"),
      pureRuns: projects.get("pure")?.test?.include,
    }).toEqual({
      oxc: true,
      domLeavesOut: false,
      pureRuns: [
        "src/rules/**/*.spec.ts",
        "src/testing/**/*.spec.ts",
        "tools/**/*.spec.ts",
      ],
    });
  });

  it("leaves to oxc in dom a module it shares by its file, but not the code beside it", () => {
    const shared = oxcCodeOf(
      projectsOf(
        angularTests({
          thresholds: THRESHOLDS,
          projects: { ...PROJECTS, shared: ["src/app/catalog.ts"] },
        }),
      ).get("dom"),
    );

    expect(
      [
        `${ROOT}/src/app/catalog.ts`,
        `${ROOT}/src/app/catalog_entry.ts`,
        `${ROOT}/src/app/board.component.ts`,
        "/games/other/src/app/catalog.ts",
      ].map((id) => shared.test(id)),
    ).toEqual([true, false, false, false]);
  });

  it("defines in each project what it is handed, which none would take from the config", () => {
    const projects = projectsOf(
      angularTests({
        thresholds: THRESHOLDS,
        projects: PROJECTS,
        define: { __STAMP__: '"dev"' },
      }),
    );

    expect([...projects.values()].map((project) => project.define)).toEqual([
      { __STAMP__: '"dev"' },
      { __STAMP__: '"dev"' },
      { __STAMP__: '"dev"' },
    ]);
  });

  it("defines nothing in a project where it is handed nothing", () => {
    const projects = projectsOf(
      angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
    );

    expect(
      [...projects.values()].map((project) => "define" in project),
    ).toEqual([false, false, false]);
  });

  it("has Analog's plugin in dom pass by the code it leaves to oxc, without a look", async () => {
    const dom = projectsOf(
      angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
    ).get("dom");

    const passed = await analogCompiled(dom, `${ROOT}/src/rules/field.ts`);
    const looked = await analogCompiled(dom, `${ROOT}/src/app/board.ts`);

    expect(passed).toEqual({ compiled: undefined, warnings: [] });
    expect(looked.warnings).toHaveLength(1);
  });

  it("has Analog's plugin in dom leave a ?raw import to Vite", async () => {
    const dom = projectsOf(
      angularTests({ thresholds: THRESHOLDS, projects: PROJECTS }),
    ).get("dom");

    const raw = await analogCompiled(dom, `${ROOT}/src/app/board.ts?raw`);

    expect(raw).toEqual({ compiled: undefined, warnings: [] });
  });

  it("keys dom's cached modules by the code it leaves to oxc", () => {
    const keys = [PROJECTS, { ...PROJECTS, pure: ["src/rules"] }].map(
      (projects) =>
        cacheKeyOf(
          projectsOf(angularTests({ thresholds: THRESHOLDS, projects })).get(
            "dom",
          ),
        ),
    );

    expect(keys[0]).toEqual(expect.any(String));
    expect(keys[0]).not.toEqual(keys[1]);
  });

  it("keys dom's cached modules by what it defines", () => {
    const keys = [{ __STAMP__: '"dev"' }, { __STAMP__: '"main"' }].map(
      (define) =>
        cacheKeyOf(
          projectsOf(
            angularTests({
              thresholds: THRESHOLDS,
              projects: PROJECTS,
              define,
            }),
          ).get("dom"),
        ),
    );

    expect(keys[0]).not.toEqual(keys[1]);
  });

  it("keys dom's cached modules by the workspace's tsconfig.json and tsconfig.spec.json", async () => {
    const keys = await inFolder([], async (root) => {
      const keyNow = (): unknown =>
        cacheKeyOf(
          projectsOf(
            angularTests({
              thresholds: THRESHOLDS,
              projects: { ...PROJECTS, root },
            }),
          ).get("dom"),
        );
      const before = keyNow();
      await written(root, "tsconfig.json", '{ "files": [] }');
      const withConfig = keyNow();
      await written(root, "tsconfig.spec.json", '{ "include": [] }');
      return [before, withConfig, keyNow()];
    });

    expect(new Set(keys).size).toBe(3);
  });

  it("hands each project the workers it takes off CI, as the root has them, which it would not inherit", () => {
    vi.stubEnv("CI", "");

    const config = angularTests({ thresholds: THRESHOLDS, projects: PROJECTS });

    const { maxWorkers } = workers({});
    expect([
      config.test?.maxWorkers,
      ...[...projectsOf(config).values()].map(
        (project) => project.test?.maxWorkers,
      ),
    ]).toEqual([maxWorkers, maxWorkers, maxWorkers, maxWorkers]);
  });
});

describe("angularTests, given projects, as Vitest starts them", () => {
  // One Vitest serves every case, as starting one takes a while and none
  // changes what it made of the config. It is stopped once they end, unless
  // it never started.
  let run: Started;

  beforeAll(async () => {
    run = await started(
      [
        "src/app/app.component.spec.ts",
        "src/app/title.spec.ts",
        "src/scene/scene.spec.ts",
        "src/rules/field.spec.ts",
        "src/rules/every_level/fast.spec.ts",
        "src/every_wave/slow.spec.ts",
        "src/testing/picture.spec.ts",
        "tools/report.spec.ts",
      ],
      { ...PROJECTS, pure: [...PROJECTS.pure, "src/app/title.spec.ts"] },
      // As `yarn verify` and the root's `yarn test` hand it.
      { maxWorkers: 3 },
    );
    return () => stopped(run);
  });

  it("hands dom's server each file added to or removed from the config's, which Vitest watches through", () => {
    const { vitest } = run;
    const seen: string[][] = [];
    const dom = vitest.projects.find((project) => project.name === "dom");
    dom?.vite.watcher.on("add", (file: string) => seen.push(["add", file]));
    dom?.vite.watcher.on("unlink", (file: string) =>
      seen.push(["unlink", file]),
    );

    vitest.vite.watcher.emit("add", "src/app/new.component.ts");
    vitest.vite.watcher.emit("unlink", "src/app/old.component.ts");

    expect(seen).toEqual([
      ["add", "src/app/new.component.ts"],
      ["unlink", "src/app/old.component.ts"],
    ]);
  });

  it("runs each spec once: those of pure's folders and files in pure, the simulations in sim and every other in dom", async () => {
    const projects = await placements(run);

    expect(projects).toEqual({
      "src/app/app.component.spec.ts": ["dom"],
      "src/app/title.spec.ts": ["pure"],
      "src/scene/scene.spec.ts": ["dom"],
      "src/rules/field.spec.ts": ["pure"],
      "src/rules/every_level/fast.spec.ts": ["sim"],
      "src/every_wave/slow.spec.ts": ["sim"],
      "src/testing/picture.spec.ts": ["pure"],
      "tools/report.spec.ts": ["pure"],
    });
  });

  it("runs every project on the workers a command line's --maxWorkers gives, over the config's", () => {
    const { vitest } = run;

    const counts = vitest.projects.map((project) => project.config.maxWorkers);

    expect(counts).toEqual([3, 3, 3]);
  });
});

describe("phaserFromCommonJs", () => {
  it("resolves phaser, ahead of Vite, to the build require() loads from the file importing it, its CommonJS build", async () => {
    const resolved = await resolvedByVite("phaser", PHASER);

    expect(resolved).toBe("node_modules/phaser/dist/phaser.js");
  });

  it("leaves every other module to Vite", async () => {
    const resolved = await resolvedByVite("other", { ...PHASER, ...OTHER });

    expect(resolved).toBe("node_modules/other/index.js");
  });

  it("leaves phaser to Vite where none is found from the file importing it", async () => {
    const resolved = await resolvedByVite("phaser", OTHER);

    expect(resolved).toBeNull();
  });

  it("leaves phaser imported from no file to Vite", async () => {
    const resolved = await resolvedFromNoFile();

    expect(resolved).toBeNull();
  });
});

describe("jointFloor", () => {
  it("holds no files to no floor", () => {
    expect(jointFloor([], THRESHOLDS)).toEqual({});
  });

  it("keys one file's floor by its path, which a brace of it alone would not match", () => {
    expect(jointFloor(["src/testing/solver.ts"], THRESHOLDS)).toEqual({
      "src/testing/solver.ts": THRESHOLDS,
    });
  });

  it("keys several files' floor by one brace that matches each", () => {
    expect(
      jointFloor(
        ["src/testing/solver.ts", "src/testing/careless.ts"],
        THRESHOLDS,
      ),
    ).toEqual({
      "{src/testing/solver.ts,src/testing/careless.ts}": THRESHOLDS,
    });
  });
});

describe("nodeTests", () => {
  it("runs the specs in Node, on the root's settings, where git reads neither the machine's config nor its user's, held to its floors", () => {
    const config = nodeTests({ thresholds: THRESHOLDS });

    expect(config).toEqual({
      test: {
        ...nodeSpecs(),
        ...rootSettings(),
        env: { GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1" },
        coverage: coverage({ thresholds: THRESHOLDS }),
      },
    });
  });
});

describe("workers", () => {
  it.each([
    [24, 6],
    [6, 2],
    [1, 1],
  ])(
    "gives a run off CI on %i cores about a quarter of them, %i, as the machine is shared",
    (cores, count) => {
      const settings = workers({}, cores);

      expect(settings).toEqual({ maxWorkers: count });
    },
  );

  it("leaves the workers to Vitest on CI", () => {
    const settings = workers({ CI: "true" }, 24);

    expect(settings).toEqual({});
  });
});

describe("rootSettings", () => {
  it("holds a vm pool's worker to 512 MB, and a run off CI to its workers", () => {
    const { maxWorkers, vmMemoryLimit } = rootSettings({});

    expect({ maxWorkers, vmMemoryLimit }).toEqual({
      ...workers({}),
      vmMemoryLimit: "512MB",
    });
  });

  it("leaves the workers to Vitest on CI", () => {
    const settings = rootSettings({ CI: "true" });

    expect(settings).not.toHaveProperty("maxWorkers");
  });

  it("reports as Vitest would, then names the slow tests, at the lines it has Vitest find", () => {
    const { reporters, includeTaskLocation } = rootSettings({});

    expect(reporters).toEqual([
      ...configDefaults.reporters,
      expect.any(SlowTests),
    ]);
    expect(includeTaskLocation).toBe(true);
  });
});

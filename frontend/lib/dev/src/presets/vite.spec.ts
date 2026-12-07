import path from "node:path";
import type {
  HmrContext,
  HotPayload,
  Plugin,
  ResolvedConfig,
  ViteDevServer,
} from "vite";
import { mergeConfig } from "vite";
import {
  compiledId,
  componentStylesheets,
  componentUpdates,
  PHASER_CHUNK,
  gameConfig,
  watchLibraries,
} from "./vite.ts";

/** A game's folder, which its dev server serves. */
const ROOT = path.resolve("frontend/games/minesweeper");

/** The event Angular's runtime takes a component's update from. */
const UPDATE_EVENT = "angular:component-update";

/** A library's component, as Analog names it from the folder Vitest runs in. */
const LIBRARY_COMPONENT =
  "../game-ui/src/game_bar/game_bar.component.ts@GameBarComponent";

/** Returns a path as Angular writes it where the file system ignores case. */
function canonical(file: string): string {
  return file.replaceAll("\\", "/").toLowerCase();
}

/** A request's handler, as a plugin hands it a dev server's middleware. */
type Middleware = (
  req: { url?: string },
  res: unknown,
  next: () => void,
) => void;

/** Returns the address a middleware passes a request on at, or undefined if it never passes it on. */
function passedOn(middleware: Middleware, url: string): string | undefined {
  const req = { url };
  let passed: string | undefined;
  middleware(req, undefined, () => {
    passed = req.url;
  });
  return passed;
}

/** A dev server running {@link componentUpdates}, as the tests drive it. */
interface Served {
  /** The messages the server has sent the page. */
  readonly sent: unknown[];
  /** Sends the page a message, or an event and its data. */
  send(payload: HotPayload | string, data?: unknown): void;
  /** Returns the address a request reaches Analog's middleware at. */
  route(url: string): string | undefined;
  /** Runs the update hook for an edit to a file the page loads as modules. */
  edit(file: string, modules: unknown[]): unknown;
}

/** Starts {@link componentUpdates} on a stand-in for a dev server. */
function serve(): Served {
  const plugin = componentUpdates(false);
  const sent: unknown[] = [];
  let middleware: Middleware = () => undefined;
  const server = {
    ws: { send: (message: unknown) => sent.push(message) },
    middlewares: {
      use: (handler: Middleware) => {
        middleware = handler;
      },
    },
  };
  // The hooks read only the root, and use only the server's websocket and
  // middleware, so stand-ins for Vite's config and server are enough.
  const config = { root: process.cwd() } as unknown as ResolvedConfig;
  const viteServer = server as unknown as ViteDevServer;
  (plugin.configResolved as (config: ResolvedConfig) => void)(config);
  (plugin.configureServer as { handler: (s: ViteDevServer) => void }).handler(
    viteServer,
  );
  const update = plugin.handleHotUpdate as {
    handler: (ctx: HmrContext) => unknown;
  };
  return {
    sent,
    send: (payload, data) => {
      if (typeof payload === "string") viteServer.ws.send(payload, data);
      else viteServer.ws.send(payload);
    },
    route: (url) => passedOn(middleware, url),
    edit: (file, modules) =>
      update.handler({ file, modules, server } as unknown as HmrContext),
  };
}

/** Returns what a plugin adds to a stand-in dev server's watcher. */
function watched(plugin: Plugin): string[] {
  const added: string[] = [];
  // The hook uses only the server's watcher, so a stand-in for it is enough.
  const server = {
    watcher: { add: (folder: string) => added.push(folder) },
  } as unknown as ViteDevServer;
  (plugin.configureServer as (server: ViteDevServer) => void)(server);
  return added;
}

/** Returns the address a plugin's middleware passes a request on at, or undefined if it never passes it on. */
function routed(plugin: Plugin, url: string): string | undefined {
  let middleware: Middleware = () => undefined;
  // The hook uses only the server's middleware, so a stand-in for it is enough.
  const server = {
    middlewares: {
      use: (handler: Middleware) => {
        middleware = handler;
      },
    },
  } as unknown as ViteDevServer;
  (plugin.configureServer as (server: ViteDevServer) => void)(server);
  return passedOn(middleware, url);
}

/** Returns the names of the plugins a config adds. */
function pluginNames(plugins: unknown[] | undefined): string[] {
  return (plugins ?? [])
    .flat(Infinity)
    .map((plugin) => (plugin as Plugin).name);
}

/** Serves `/sound-lab/` through a config's `fz-sound-lab` plugin and returns the HTML. */
async function soundLabHtmlFrom(
  plugins: unknown[] | undefined,
): Promise<string> {
  const plugin = (plugins ?? [])
    .flat(Infinity)
    .find((entry) => (entry as Plugin).name === "fz-sound-lab") as Plugin;
  let servedHtml = "";
  // fz-sound-lab's configureServer reads only config.base, middlewares and transformIndexHtml.
  const server = {
    config: { base: "/" },
    middlewares: {
      use: (
        handler: (
          req: { url?: string },
          res: {
            setHeader: (k: string, v: string) => void;
            end: (body?: string) => void;
          },
          next: () => void,
        ) => void,
      ) => {
        handler(
          { url: "/sound-lab/" },
          {
            setHeader: () => undefined,
            end: (body = "") => {
              servedHtml = body;
            },
          },
          () => undefined,
        );
      },
    },
    transformIndexHtml: (_url: string, html: string) => Promise.resolve(html),
  } as unknown as ViteDevServer;
  (plugin.configureServer as (server: ViteDevServer) => void)(server);
  await Promise.resolve();
  return servedHtml;
}

describe("gameConfig", () => {
  it("builds into dist/ with addresses relative to the page", () => {
    const config = gameConfig({ port: 9001, name: "Minesweeper" });

    expect(config).toMatchObject({
      base: "./",
      build: { outDir: "dist", assetsDir: "assets" },
    });
  });

  it("serves the game on its own port, opening no browser unless asked", () => {
    const config = gameConfig({ port: 9001, name: "Minesweeper" });

    expect(config.server).toEqual({ port: 9001 });
  });

  it("compiles Angular and writes @fz/style's palettes and icons, the game's manifest and its stamp", () => {
    const config = gameConfig({ port: 9001, name: "Minesweeper" });

    expect(pluginNames(config.plugins)).toEqual(
      expect.arrayContaining([
        "@analogjs/vite-plugin-angular",
        "fz-component-updates",
        "fz-component-stylesheets",
        "fz-watch-libraries",
        "fz-theme-bootstrap",
        "fz-game-manifest",
        "fz-build-stamp",
      ]),
    );
  });

  it("keeps what a game adds when the game merges its own config into it", () => {
    const config = mergeConfig(
      gameConfig({ port: 9000, name: "Solitaire Collection" }),
      {
        build: { sourcemap: true },
      },
    );

    expect(config["build"]).toMatchObject({
      outDir: "dist",
      assetsDir: "assets",
      rolldownOptions: {
        output: { codeSplitting: { groups: [PHASER_CHUNK] } },
      },
      sourcemap: true,
    });
  });

  it("omits the sound lab plugin unless soundLab is enabled", () => {
    const omitted = gameConfig({ port: 9001, name: "Minesweeper" });
    const disabled = gameConfig({
      port: 9001,
      name: "Minesweeper",
      soundLab: false,
    });

    expect(pluginNames(omitted.plugins)).not.toContain("fz-sound-lab");
    expect(pluginNames(disabled.plugins)).not.toContain("fz-sound-lab");
  });

  it("adds the sound lab plugin with default entry and title when soundLab is true", async () => {
    const config = gameConfig({
      port: 9007,
      name: "Rickaashay",
      soundLab: true,
    });

    const html = await soundLabHtmlFrom(config.plugins);

    expect(html).toContain("<title>Sound lab: Rickaashay</title>");
    expect(html).toContain(
      '<script type="module" src="/tools/sound-lab.ts"></script>',
    );
  });

  it("overrides the sound lab entry and title when soundLab options are passed", async () => {
    const config = gameConfig({
      port: 9007,
      name: "Rickaashay",
      soundLab: { entry: "tools/custom-lab.ts", title: "Custom Lab" },
    });

    const html = await soundLabHtmlFrom(config.plugins);

    expect(html).toContain("<title>Custom Lab</title>");
    expect(html).toContain(
      '<script type="module" src="/tools/custom-lab.ts"></script>',
    );
  });

  it("fills in the default entry or title when soundLab overrides only one", async () => {
    const config = gameConfig({
      port: 9007,
      name: "Rickaashay",
      soundLab: { entry: "tools/alt-lab.ts" },
    });

    const html = await soundLabHtmlFrom(config.plugins);

    expect(html).toContain("<title>Sound lab: Rickaashay</title>");
    expect(html).toContain(
      '<script type="module" src="/tools/alt-lab.ts"></script>',
    );
  });
});

describe("PHASER_CHUNK", () => {
  it("takes Phaser's modules", () => {
    const taken = [
      "C:\\games\\frontend\\node_modules\\phaser\\dist\\phaser.esm.js",
      "/games/frontend/node_modules/phaser/src/core/Game.js",
    ].map((id) => PHASER_CHUNK.test.test(id));

    expect(taken).toEqual([true, true]);
  });

  it("leaves every other module to the bundler", () => {
    const taken = [
      "/games/frontend/node_modules/@angular/core/fesm2022/core.mjs",
      "/games/frontend/node_modules/phaser-plugin/index.js",
      "/games/frontend/games/snake/src/scene/phaser_scene.ts",
    ].map((id) => PHASER_CHUNK.test.test(id));

    expect(taken).toEqual([false, false, false]);
  });
});

describe("compiledId", () => {
  it("names an app's own component by its path from the app's root", () => {
    const id = compiledId(
      "src/app/bar/bar.component.ts@BarComponent",
      ROOT,
      ROOT,
      false,
    );

    expect(id).toBe("src/app/bar/bar.component.ts@BarComponent");
  });

  it("names a library's component by its whole path, in lower case where case is ignored", () => {
    const announced = "../../lib/game-ui/src/game_bar/Bar.ts@GameBarComponent";

    const id = compiledId(announced, ROOT, ROOT, false);

    const file = path.resolve(ROOT, "../../lib/game-ui/src/game_bar/Bar.ts");
    expect(id).toBe(`${canonical(file)}@GameBarComponent`);
  });

  it("keeps the path's case where the file system minds it", () => {
    const announced = "../../lib/game-ui/src/game_bar/Bar.ts@GameBarComponent";

    const id = compiledId(announced, ROOT, ROOT, true);

    const file = path.resolve(ROOT, "../../lib/game-ui/src/game_bar/Bar.ts");
    expect(id).toBe(`${file.replaceAll("\\", "/")}@GameBarComponent`);
  });
});

describe("componentUpdates", () => {
  /** Angular's ID for the library's component, from the folder Vitest runs in. */
  const libraryId = `${canonical(path.resolve("../game-ui/src/game_bar/game_bar.component.ts"))}@GameBarComponent`;

  it("announces a library component's update under the ID Angular compiled into it", () => {
    const server = serve();

    server.send(UPDATE_EVENT, {
      id: encodeURIComponent(LIBRARY_COMPONENT),
      timestamp: 1,
    });

    expect(server.sent).toEqual([
      {
        type: "custom",
        event: UPDATE_EVENT,
        data: { id: encodeURIComponent(libraryId), timestamp: 1 },
      },
    ]);
  });

  it("renames the update in a message, as Analog's batching passes it on", () => {
    const server = serve();

    server.send({
      type: "custom",
      event: UPDATE_EVENT,
      data: { id: encodeURIComponent(LIBRARY_COMPONENT) },
    });

    expect(server.sent).toEqual([
      {
        type: "custom",
        event: UPDATE_EVENT,
        data: { id: encodeURIComponent(libraryId) },
      },
    ]);
  });

  it("points the page's request for the update back at Analog's name", () => {
    const server = serve();
    server.send(UPDATE_EVENT, { id: encodeURIComponent(LIBRARY_COMPONENT) });

    const routed = server.route(
      `/@fs/lib/game_bar/@ng/component?c=${encodeURIComponent(libraryId)}&t=2`,
    );

    const query = new URL(routed ?? "", "http://localhost").searchParams;
    expect(query.get("c")).toBe(LIBRARY_COMPONENT);
  });

  it("passes the server's other messages and requests on as they are", () => {
    const server = serve();

    server.send({ type: "full-reload" });
    const routed = server.route("/@ng/component?c=unknown&t=3");

    expect({ sent: server.sent, routed }).toEqual({
      sent: [{ type: "full-reload" }],
      routed: "/@ng/component?c=unknown&t=3",
    });
  });

  it("reloads the page for an edit to TypeScript the page loads", () => {
    const server = serve();

    const modules = server.edit("src/app/bar/bar.component.ts", ["module"]);

    expect({ modules, sent: server.sent }).toEqual({
      modules: [],
      sent: [
        { type: "full-reload", triggeredBy: "src/app/bar/bar.component.ts" },
      ],
    });
  });

  it("leaves an edit to a template to Analog", () => {
    const server = serve();

    const modules = server.edit("src/app/bar/bar.component.html", ["module"]);

    expect({ modules, sent: server.sent }).toEqual({
      modules: undefined,
      sent: [],
    });
  });

  it("leaves alone TypeScript the page doesn't load, such as a spec", () => {
    const server = serve();

    const modules = server.edit("src/app/bar/bar.component.spec.ts", []);

    expect({ modules, sent: server.sent }).toEqual({
      modules: undefined,
      sent: [],
    });
  });
});

describe("componentStylesheets", () => {
  it.each([
    ["/a1b2.scss?ngcomp&e=2", "/a1b2.scss?ngcomp=&e=2"],
    ["/a1b2.scss?e=2&ngcomp", "/a1b2.scss?e=2&ngcomp="],
  ])(
    "passes the request for %s on with an empty component ID, as Analog takes it",
    (url, served) => {
      expect(routed(componentStylesheets(), url)).toBe(served);
    },
  );

  it.each([
    "/a1b2.scss?ngcomp=ng-c123&e=0",
    "/a1b2.scss?ngcomponent&e=2",
    "/src/main.ts",
  ])("passes the request for %s on as it is", (url) => {
    expect(routed(componentStylesheets(), url)).toBe(url);
  });
});

describe("watchLibraries", () => {
  it("watches the folder it is given", () => {
    const folders = watched(watchLibraries(ROOT));

    expect(folders).toEqual([ROOT]);
  });

  it("watches the folder that holds the libraries by default", () => {
    const folders = watched(watchLibraries());

    expect(folders).toEqual([path.resolve(import.meta.dirname, "../../..")]);
  });
});

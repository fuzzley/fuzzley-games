import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { type Plugin, type Rolldown, build, createServer } from "vite";
import { fuzzballSvg } from "../fuzzball.ts";
import { fuzzballIco } from "./fuzzball_raster.ts";
import {
  DEFAULT_THEMES,
  PALETTE_ROLES,
  THEMES,
  THEME_STORAGE_KEY,
} from "../themes.ts";
import {
  FAVICON,
  FAVICON_ICO,
  THEME_SCRIPT,
  TOUCH_ICON,
  headTags,
  icons,
  paletteColors,
  themeBootstrap,
} from "./vite.ts";

/** Holds a temporary app folder with an index.html of a head alone, for each spec. */
function useTemporaryApp(): { readonly root: string } {
  const app = { root: "" };
  beforeEach(() => {
    app.root = mkdtempSync(path.join(tmpdir(), "fz-style-"));
    writeFileSync(
      path.join(app.root, "index.html"),
      '<!doctype html><html><head><meta charset="UTF-8" /><title>Game</title></head></html>',
    );
  });
  afterEach(() => {
    rmSync(app.root, { recursive: true, force: true });
  });
  return app;
}

/** Describes what a dev server answered for a path. */
interface Answer {
  readonly type: string | null;
  readonly body: Buffer;
}

/** Returns what a dev server with a plugin answers for a path, under a base. */
async function served(
  root: string,
  plugin: Plugin,
  base: string,
  url: string,
): Promise<Answer> {
  const server = await createServer({
    root,
    base,
    configFile: false,
    logLevel: "silent",
    plugins: [plugin],
    // The loopback address itself, not `localhost`, which can name ::1 to the
    // server and 127.0.0.1 to `fetch`.
    server: { host: "127.0.0.1", port: 0, watch: null, hmr: false },
  });
  try {
    await server.listen();
    const origin = server.resolvedUrls?.local[0] ?? "";
    const response = await fetch(new URL(url, origin));
    return {
      type: response.headers.get("Content-Type"),
      body: Buffer.from(await response.arrayBuffer()),
    };
  } finally {
    await server.close();
  }
}

/** Returns a file a build with a plugin writes, by its name, under a base. */
async function built(
  root: string,
  plugin: Plugin,
  fileName: string,
  base = "/",
): Promise<Buffer> {
  const output = (await build({
    root,
    base,
    configFile: false,
    logLevel: "silent",
    plugins: [plugin],
    build: { write: false },
  })) as Rolldown.RolldownOutput;

  const file = output.output
    .filter((chunk) => chunk.type === "asset")
    .find((chunk) => chunk.fileName === fileName);
  return Buffer.from(file?.source ?? "");
}

describe("fuzzleyStyle", () => {
  // A Node of its own loads the plugin and all it imports, Vite and sharp
  // among them, which a busy machine can take seconds over. The process's
  // limit falls short of the case's, so a hang fails with what it printed
  // rather than a bare timeout.
  it("loads in Node as it is, as an app's Vite config loads it", async ({
    signal,
  }) => {
    const plugin = new URL("vite.ts", import.meta.url).href;
    const script = `const { fuzzleyStyle } = await import(${JSON.stringify(plugin)});
      process.stdout.write(fuzzleyStyle().map((p) => p.name).join());`;

    const { stdout } = await promisify(execFile)(
      process.execPath,
      ["--input-type=module", "--eval", script],
      { encoding: "utf8", signal, timeout: 12_000 },
    );

    expect(stdout).toBe("fz-theme-bootstrap,fz-icons,fz-head-tags");
  }, 15_000);
});

describe("themeBootstrap", () => {
  const app = useTemporaryApp();

  it("serves theme.js from the dev server", async () => {
    const { body } = await served(app.root, themeBootstrap(), "/", "/theme.js");

    expect(body.toString()).toContain(THEME_STORAGE_KEY);
  });

  it("serves it at the top of the app's own base", async () => {
    const { body } = await served(
      app.root,
      themeBootstrap(),
      "/play/solitaire/",
      "/play/solitaire/theme.js",
    );

    expect(body.toString()).toContain(THEME_STORAGE_KEY);
  });

  it("writes theme.js into the build", async () => {
    const file = await built(app.root, themeBootstrap(), THEME_SCRIPT);

    expect(file.toString()).toContain(THEME_STORAGE_KEY);
  });
});

describe("icons", () => {
  const app = useTemporaryApp();
  const colors = paletteColors();
  const accent = (theme: string): string =>
    colors.get(theme)?.get("accent") ?? "";

  /** Returns the fuzzball in the default palettes' accents. */
  function defaultFuzzball(): string {
    return fuzzballSvg({
      light: accent(DEFAULT_THEMES.light),
      dark: accent(DEFAULT_THEMES.dark),
    });
  }

  it("serves the fuzzball in the default palettes' accents", async () => {
    const { type, body } = await served(
      app.root,
      icons(),
      "/play/solitaire/",
      "/play/solitaire/favicon.svg",
    );

    expect([type, body.toString()]).toEqual([
      "image/svg+xml",
      defaultFuzzball(),
    ]);
  });

  it("writes favicon.svg into the build", async () => {
    const file = await built(app.root, icons(), FAVICON);

    expect(file.toString()).toBe(defaultFuzzball());
  });

  it("serves favicon.ico", async () => {
    const { type } = await served(app.root, icons(), "/", "/favicon.ico");

    expect(type).toBe("image/x-icon");
  });

  it("writes favicon.ico in the light default's accent", async () => {
    const file = await built(app.root, icons(), FAVICON_ICO);

    expect(file).toEqual(await fuzzballIco(accent(DEFAULT_THEMES.light)));
  });

  it("serves the home screen icon", async () => {
    const { type } = await served(
      app.root,
      icons(),
      "/",
      "/apple-touch-icon.png",
    );

    expect(type).toBe("image/png");
  });

  it("writes the home screen icon, 180 pixels square", async () => {
    const file = await built(app.root, icons(), TOUCH_ICON);

    const { width, height } = await sharp(file).metadata();

    expect([width, height]).toEqual([180, 180]);
  });

  it("fills the home screen icon to its corners, which iOS would blacken", async () => {
    const file = await built(app.root, icons(), TOUCH_ICON);

    const { isOpaque } = await sharp(file).stats();

    expect(isOpaque).toBe(true);
  });
});

describe("headTags", () => {
  const app = useTemporaryApp();

  /** Returns the tags in a page's head, in order. */
  function headOf(html: string): string[] {
    const head = /<head>([\s\S]*)<\/head>/.exec(html)?.[1] ?? "";
    return [...head.matchAll(/<(?:script|link|meta|title)\b[^>]*>/g)].map(
      ([tag]) => tag,
    );
  }

  it("leads a built page's head with theme.js, then the icons, the ICO before the SVG", async () => {
    const page = await built(app.root, headTags(), "index.html");

    expect(headOf(page.toString()).slice(0, 4)).toEqual([
      '<script src="/theme.js">',
      '<link rel="icon" href="/favicon.ico" sizes="32x32">',
      '<link rel="icon" type="image/svg+xml" href="/favicon.svg">',
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
    ]);
  });

  it("keeps the page's own head after them", async () => {
    const page = await built(app.root, headTags(), "index.html");

    expect(headOf(page.toString()).slice(4)).toEqual([
      '<meta charset="UTF-8" />',
      "<title>",
    ]);
  });

  it("writes them relative to a game's page, whose build any folder serves", async () => {
    const page = await built(app.root, headTags(), "index.html", "./");

    expect(headOf(page.toString())[0]).toBe('<script src="./theme.js">');
  });

  it("writes them at the dev server's base, where it serves the files", async () => {
    const { body } = await served(
      app.root,
      headTags(),
      "/play/solitaire/",
      "/play/solitaire/",
    );

    expect(headOf(body.toString()).slice(0, 4)).toEqual([
      '<script src="/play/solitaire/theme.js">',
      '<link rel="icon" href="/play/solitaire/favicon.ico" sizes="32x32">',
      '<link rel="icon" type="image/svg+xml" href="/play/solitaire/favicon.svg">',
      '<link rel="apple-touch-icon" href="/play/solitaire/apple-touch-icon.png">',
    ]);
  });
});

describe("paletteColors", () => {
  it("reads every palette", () => {
    expect([...paletteColors().keys()]).toEqual(THEMES.map(({ id }) => id));
  });

  it("reads every role of a palette", () => {
    const roles = [...(paletteColors().get("classic")?.keys() ?? [])];

    expect(roles.sort()).toEqual([...PALETTE_ROLES].sort());
  });

  it("reads each color as the palette sets it", () => {
    expect(paletteColors().get("casino")?.get("accent")).toBe("#e0b13a");
  });
});

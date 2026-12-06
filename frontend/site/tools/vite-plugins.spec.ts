import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import http, { type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import type { GameManifest } from "@fz/dev/game-manifest";
import { type Game, imagesOf } from "../src/app/model/game.ts";
import {
  type Catalog,
  forward,
  gameServerTargets,
  loadCatalog,
  manifestProblems,
  missingImages,
  playPageRoute,
  readBuildInfo,
  readGameManifest,
  servedBuilds,
} from "./vite-plugins.ts";

describe("readBuildInfo", () => {
  it("names the commit and the time of the build", () => {
    const env = { COMMIT_SHA: "549c93afb5d1592257262ceb42ed2e91dcb165d6" };

    const build = readBuildInfo(env, new Date("2031-06-15T23:30:00Z"));

    expect(build).toMatchObject({
      commit: "549c93a",
      buildTime: "2031-06-15T23:30:00.000Z",
    });
  });
});

describe("servedBuilds", () => {
  it("names a game built here by its workspace and the site's commit", () => {
    const minesweeper = { workspace: "games/minesweeper" };

    expect(servedBuilds({ minesweeper }, "e72f5a7")).toEqual({
      minesweeper: { workspace: "games/minesweeper", commit: "e72f5a7" },
    });
  });
});

describe("playPageRoute", () => {
  it("serves a game's folder from its index.html", () => {
    expect(playPageRoute("/play/solitaire/")).toEqual({
      serve: "/play/solitaire/index.html",
    });
  });

  it("serves the folder with a query too", () => {
    expect(playPageRoute("/play/solitaire/?seed=4")).toEqual({
      serve: "/play/solitaire/index.html",
    });
  });

  it("adds the slash to a game's folder", () => {
    expect(playPageRoute("/play/minesweeper")).toEqual({
      redirect: "/play/minesweeper/",
    });
  });

  it("leaves a game's own files to Vite", () => {
    expect(playPageRoute("/play/solitaire/assets/index.js")).toBeNull();
  });

  it("leaves the site's pages to Vite", () => {
    expect(playPageRoute("/games/klondike")).toBeNull();
  });
});

describe("gameServerTargets", () => {
  it("names each game's server by the game's folder", () => {
    const env = {
      FZ_GAME_SERVERS: JSON.stringify({ minesweeper: "http://localhost:4201" }),
    };

    expect(gameServerTargets(env)).toEqual({
      "/play/minesweeper/": "http://localhost:4201",
    });
  });

  it("names none when dev-all.mjs names none", () => {
    expect(gameServerTargets({})).toBeUndefined();
  });

  it("fails on servers it can't read", () => {
    const env = { FZ_GAME_SERVERS: JSON.stringify({ minesweeper: 4201 }) };

    expect(() => gameServerTargets(env)).toThrow(/doesn't map slugs/);
  });
});

describe("forward", () => {
  const servers: Server[] = [];

  /** Starts a server on a free port and returns its address. */
  async function listen(handler: http.RequestListener): Promise<string> {
    return start(http.createServer(handler));
  }

  /** Starts a server on a free port, till the test ends, and returns its address. */
  async function start(server: Server): Promise<string> {
    servers.push(server);
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    const { port } = server.address() as AddressInfo;
    return `http://127.0.0.1:${port}`;
  }

  afterEach(async () => {
    await Promise.all(
      servers.splice(0).map(
        (server) =>
          new Promise((resolve) => {
            server.closeAllConnections();
            server.close(resolve);
          }),
      ),
    );
  });

  it("answers with what the server answers, for the same path", async () => {
    const game = await listen((req, res) => {
      res.writeHead(201, { "content-type": "text/javascript" });
      res.end(`served ${req.method ?? ""} ${req.url ?? ""}`);
    });
    const site = await listen((req, res) => {
      forward(game, req, res);
    });

    const answer = await fetch(`${site}/play/minesweeper/@ng/component?c=x`);

    expect(answer.status).toBe(201);
    expect(answer.headers.get("content-type")).toBe("text/javascript");
    expect(await answer.text()).toBe(
      "served GET /play/minesweeper/@ng/component?c=x",
    );
  });

  it("answers 502 when the server doesn't answer", async () => {
    // It hangs up on every caller, as a server that isn't there fails them,
    // and keeps its port, which once closed another process could take.
    const hangingUp = http.createServer();
    hangingUp.on("connection", (socket) => {
      socket.destroy();
    });
    const silent = await start(hangingUp);
    const site = await listen((req, res) => {
      forward(silent, req, res);
    });

    const answer = await fetch(`${site}/play/minesweeper/`);

    expect(answer.status).toBe(502);
  });

  it("stays up when the upstream server drops mid-response after headers", async () => {
    let requests = 0;
    let dropUpstream!: () => void;
    const game = await listen((_req, res) => {
      requests += 1;
      if (requests === 1) {
        res.writeHead(200, { "content-type": "text/plain" });
        res.write("partial");
        dropUpstream = () => {
          res.socket?.destroy();
        };
        return;
      }
      res.writeHead(200, { "content-type": "text/plain" });
      res.end("recovered");
    });
    const site = await listen((req, res) => {
      forward(game, req, res);
    });

    const first = await fetch(`${site}/play/minesweeper/first`);
    dropUpstream();
    const bodyError: unknown = await first
      .text()
      .catch((caught: unknown) => caught);
    const next = await fetch(`${site}/play/minesweeper/second`);

    expect(first.status).toBe(200);
    expect(bodyError).toBeInstanceOf(Error);
    expect(next.status).toBe(200);
    expect(await next.text()).toBe("recovered");
  });

  it("destroys the upstream request when the client disconnects early", async () => {
    let markStarted!: () => void;
    let markClosed!: (aborted: boolean) => void;
    const upstreamStarted = new Promise<void>((resolve) => {
      markStarted = resolve;
    });
    const upstreamClosed = new Promise<boolean>((resolve) => {
      markClosed = resolve;
    });
    const game = await listen((_req, res) => {
      markStarted();
      res.on("close", () => {
        markClosed(!res.writableFinished);
      });
    });
    const site = await listen((req, res) => {
      forward(game, req, res);
    });
    const abort = new AbortController();

    const pending = fetch(`${site}/play/minesweeper/slow`, {
      signal: abort.signal,
    }).catch(() => undefined);
    await upstreamStarted;
    abort.abort();
    await pending;

    expect(await upstreamClosed).toBe(true);
  });
});

/** Returns a game the site lists, by its slug, with anything else given. */
function game(slug: string, more: Partial<Game> = {}): Game {
  return {
    slug,
    name: slug,
    category: "classics",
    blurb: "",
    players: { min: 1, max: 1 },
    minutes: 5,
    ...more,
  };
}

describe("missingImages", () => {
  let publicDir: string;

  beforeEach(() => {
    publicDir = mkdtempSync(path.join(tmpdir(), "public-"));
    mkdirSync(path.join(publicDir, "thumbnails"));
    writeFileSync(path.join(publicDir, "thumbnails", "reversi.svg"), "<svg/>");
  });

  afterEach(() => {
    rmSync(publicDir, { recursive: true, force: true });
  });

  function catalogOf(...games: Game[]): Catalog {
    return { games, imagesOf };
  }

  it("finds every picture in place", () => {
    expect(missingImages(catalogOf(game("reversi")), publicDir)).toEqual([]);
  });

  it("names each picture that isn't there", () => {
    expect(
      missingImages(catalogOf(game("reversi"), game("chess")), publicDir),
    ).toEqual(["/thumbnails/chess.svg"]);
  });

  it("holds a finished hosted game to its screenshots", () => {
    const minesweeper = game("minesweeper", {
      play: { build: "minesweeper" },
    });

    expect(missingImages(catalogOf(minesweeper), publicDir)).toEqual([
      "/play/minesweeper/docs/screenshots/minesweeper/thumb.webp",
      "/play/minesweeper/docs/screenshots/minesweeper/preview.webp",
    ]);
  });

  it("holds a game in development to no pictures, as its build may ship none yet", () => {
    const minesweeper = game("minesweeper", {
      play: { build: "minesweeper" },
      inDevelopment: true,
    });

    expect(missingImages(catalogOf(minesweeper), publicDir)).toEqual([]);
  });
});

describe("loadCatalog", () => {
  let catalog: Catalog;
  let concurrent: Catalog;

  // It loads the app's files through Vite, which a busy runner has taken
  // longer over than a test may.
  beforeAll(async () => {
    [catalog, concurrent] = await Promise.all([loadCatalog(), loadCatalog()]);
  }, 30_000);

  it("loads the site's games, and the pictures each shows, through Vite", () => {
    const { games, imagesOf } = catalog;

    const klondike = games.find((game) => game.slug === "klondike");
    expect(klondike && imagesOf(klondike)).toEqual([
      "/play/solitaire/docs/screenshots/klondike/thumb.webp",
      "/play/solitaire/docs/screenshots/klondike/preview.webp",
    ]);
  });

  it("memoizes the loaded catalog across concurrent and later calls", async () => {
    expect(concurrent).toBe(catalog);
    expect(await loadCatalog()).toBe(catalog);
  });
});

describe("manifestProblems", () => {
  /** Returns a game the site lists, hosted where `play` says, if anywhere. */
  function hosted(name: string, play?: Game["play"]): Game {
    return game(name.toLowerCase(), { name, ...(play && { play }) });
  }

  /** The manifests of a collection and of a single game. */
  const MANIFESTS: Readonly<Record<string, GameManifest>> = {
    solitaire: {
      name: "Solitaire Collection",
      games: [
        { id: "klondike", name: "Klondike" },
        { id: "bakers", name: "Baker's Game" },
      ],
    },
    minesweeper: { name: "Minesweeper" },
  };

  /** Returns the problems with a catalog of games against MANIFESTS. */
  function problemsOf(...games: Game[]): string[] {
    return manifestProblems(games, (build) => MANIFESTS[build]);
  }

  it("finds the catalog and the builds agreeing", () => {
    const problems = problemsOf(
      hosted("Klondike", { build: "solitaire", id: "klondike" }),
      hosted("Minesweeper", { build: "minesweeper" }),
    );

    expect(problems).toEqual([]);
  });

  it("takes a typographic apostrophe for a straight one", () => {
    const problems = problemsOf(
      hosted("Baker\u2019s Game", { build: "solitaire", id: "bakers" }),
    );

    expect(problems).toEqual([]);
  });

  it("leaves a game still to come alone", () => {
    const problems = problemsOf(hosted("Reversi"));

    expect(problems).toEqual([]);
  });

  it("names an id the build doesn't open", () => {
    const problems = problemsOf(
      hosted("Spider", { build: "solitaire", id: "spider" }),
    );

    expect(problems).toEqual(["Spider: /play/solitaire/ opens no game spider"]);
  });

  it("names a game the build calls something else", () => {
    const problems = problemsOf(
      hosted("Klondike Solitaire", { build: "solitaire", id: "klondike" }),
    );

    expect(problems).toEqual([
      "Klondike Solitaire: /play/solitaire/#/klondike calls it Klondike",
    ]);
  });

  it("names a single game the build calls something else", () => {
    const problems = problemsOf(hosted("Mines", { build: "minesweeper" }));

    expect(problems).toEqual([
      "Mines: /play/minesweeper/ calls itself Minesweeper",
    ]);
  });

  it("names a build with no manifest", () => {
    const game = hosted("Minesweeper", { build: "minesweeper" });

    const problems = manifestProblems([game], () => undefined);

    expect(problems).toEqual([
      "Minesweeper: /play/minesweeper/ has no readable game.json",
    ]);
  });
});

describe("readGameManifest", () => {
  let publicDir: string;

  beforeEach(() => {
    publicDir = mkdtempSync(path.join(tmpdir(), "public-"));
  });

  afterEach(() => {
    rmSync(publicDir, { recursive: true, force: true });
  });

  /** Writes a build's game.json into the public folder. */
  function writeManifest(build: string, text: string): void {
    mkdirSync(path.join(publicDir, "play", build), { recursive: true });
    writeFileSync(path.join(publicDir, "play", build, "game.json"), text);
  }

  it("reads a build's manifest", () => {
    writeManifest("minesweeper", '{ "name": "Minesweeper" }');

    expect(readGameManifest(publicDir, "minesweeper")).toEqual({
      name: "Minesweeper",
    });
  });

  it("finds none in a build without one", () => {
    expect(readGameManifest(publicDir, "minesweeper")).toBeUndefined();
  });

  it("finds none in one it can't read as a manifest", () => {
    writeManifest("minesweeper", '{ "title": "Minesweeper" }');

    expect(readGameManifest(publicDir, "minesweeper")).toBeUndefined();
  });

  it("throws a clear error naming the manifest path on malformed JSON", () => {
    writeManifest("minesweeper", "{ broken");
    const manifestPath = path.join(
      publicDir,
      "play",
      "minesweeper",
      "game.json",
    );

    expect(() => readGameManifest(publicDir, "minesweeper")).toThrow(
      manifestPath,
    );
  });
});

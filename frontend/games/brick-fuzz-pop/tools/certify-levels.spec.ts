import { parOf } from "@fz/brick-wall/rules/par";
import { DANGER_ROW } from "@fz/brick-wall/rules/wall";
import {
  type CertifyApi,
  type CertifyFiles,
  certifyLevels,
  loadCertifyApi,
} from "@fz/dev/certify";
import { recordingPrinter } from "@fz/dev/script";
import { LEVELS, parseLevel } from "../src/rules/levels/levels";
import { PARS } from "../src/rules/run/stars";
import { CERTIFY_API, checkedSolve } from "../src/testing/certify_api";
import { certificateOf } from "../src/testing/every_level";
import {
  type CertifiedShot,
  replayLine,
  solveLevel,
} from "../src/testing/solver";
import { CERTIFY_GAME } from "./certify-levels.mjs";

/** Returns the game's files in memory, none to begin with, for a spec to read back. */
function memoryFiles(): CertifyFiles & { held: Map<string, string> } {
  const held = new Map<string, string>();
  return {
    held,
    read: (path) => Promise.resolve(held.get(path) ?? null),
    write: (path, text) => {
      held.set(path, text);
      return Promise.resolve();
    },
  };
}

describe("CERTIFY_GAME", () => {
  it("keeps the certificates and the pars where the specs read them, and has the pool load the game's API", () => {
    expect(CERTIFY_GAME).toEqual({
      root: expect.stringMatching(/\/brick-fuzz-pop$/) as unknown,
      api: "src/testing/certify_api.ts",
      certificates: "src/rules/levels/certificates",
      par: "src/rules/levels/par.json",
    });
  });

  describe("loaded through Vite", () => {
    let loaded: CertifyApi;

    // Vite starts and transforms the game's rules, which takes seconds on a
    // busy machine, so the load runs in a beforeAll, under its own 30 s.
    beforeAll(async () => {
      loaded = await loadCertifyApi(CERTIFY_GAME);
    }, 30_000);

    it("hands the pool the game's API, of the pool's type, as each of its threads loads it", () => {
      const api: CertifyApi = CERTIFY_API;

      expect({ levels: loaded.levels.length, depths: loaded.depths }).toEqual({
        levels: api.levels.length,
        depths: api.depths,
      });
    });
  });

  // 30 s, as its thread starts a Vite of its own, which transforms the
  // solver, before it searches the level: seconds on a busy machine.
  it("certifies a level on a thread loading the solver through Vite, its line clearing the level with a row to spare", async () => {
    const files = memoryFiles();
    const [entry] = LEVELS;

    await certifyLevels(["--level", "1", "--depth", "22"], CERTIFY_GAME, {
      files,
      queue: () => Promise.resolve(() => undefined),
      ...recordingPrinter(),
    });

    const kept = JSON.parse(
      files.held.get(`${CERTIFY_GAME.certificates}/warm-up.json`) ?? "{}",
    ) as Record<string, Record<string, CertifiedShot[]>>;
    const line = kept[entry!.data.id]?.["22"] ?? [];
    const played = replayLine(parseLevel(entry!.data), 22, line);
    expect({
      cleared: played.cleared,
      margin: played.leastRow > DANGER_ROW,
    }).toEqual({
      cleared: true,
      margin: true,
    });
  }, 30_000);
});

describe("CERTIFY_API", () => {
  // On the depth whose search of level 2 is its quickest, as each solve is
  // a search no batch can split.
  it("solves a level by its number on a depth, as the solver solves that level there", () => {
    const [, entry] = LEVELS;
    const solved = solveLevel(parseLevel(entry!.data), 21);

    const certified = CERTIFY_API.solve(2, 21);

    expect(certified).toStrictEqual(solved);
  });

  it("throws when the solver returns a line that doesn't hold on replay", () => {
    expect(() =>
      checkedSolve(1, 11, () => ({
        line: [[0, 0]],
        jumps: 0,
        search: { aimStep: 4, beam: 1 },
      })),
    ).toThrow("The solver's line for level 1 on a field 11 deep doesn't hold.");
  });

  it("hands back null when the solver finds no line", () => {
    expect(checkedSolve(1, 11, () => null)).toBeNull();
  });

  it("sets a level's par from its line's rounds as par.json keeps it", () => {
    const [entry] = LEVELS;
    const rounds = certificateOf(entry!, 11)!.length;

    const par = CERTIFY_API.parFrom(rounds);

    expect(par).toBe(parOf(entry!.data.id, 11, PARS));
  });
});

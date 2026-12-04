import { gameBegun } from "../../rules/game/act";
import type { Game, Place } from "../../rules/game/game";
import { NEW_HOUSE } from "../../rules/house/new_house";
import { NO_PROGRESS } from "../../rules/visits/progress";
import { lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import {
  placeWords,
  readReportedGame,
  reportSummary,
  reportedGameOf,
} from "./reported_game";

/** A game played a while: Liana's welcome answered, on the Static shelf, crowned, the parlor done up, a request given 2 stars and in play over a home dressed in a beanie, and a look kept. */
const PLAYED: Game = {
  ...gameBegun({
    ...NEW_HOUSE,
    parlor: decorOf({
      walls: "dots",
      floor: "carpet",
      above: { id: "chandelier", lit: true },
    }),
  }),
  welcomed: true,
  place: { kind: "dressingRoom", part: "charge" },
  look: lookOf({ dye: "violet", hat: "crown", glasses: "roundSpecs" }),
  visit: {
    visit: "request:first-customer",
    arrived: lookOf({}),
    home: { look: lookOf({ hat: "beanie" }), house: NEW_HOUSE },
  },
  progress: {
    stars: { "request:first-customer": 2, "guest:first-guest": 1 },
    woven: undefined,
  },
  album: [lookOf({ hat: "beanie" })],
};

/** Returns a value as a report's link hands it back: written as JSON and read again. */
function reportedAs(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe("reportedGameOf", () => {
  it("carries the game with the visit in play and the home left for it, and its progress, but no album", () => {
    expect(reportedGameOf(PLAYED)).toStrictEqual({
      game: {
        place: PLAYED.place,
        look: PLAYED.look,
        house: PLAYED.house,
        visit: PLAYED.visit,
      },
      progress: PLAYED.progress,
    });
  });
});

describe("readReportedGame", () => {
  it("takes the game back as it was reported, with an empty album and no step for Undo", () => {
    expect(readReportedGame(reportedAs(reportedGameOf(PLAYED)))).toEqual({
      ...PLAYED,
      undo: gameBegun(PLAYED.house).undo,
      album: [],
    });
  });

  it("takes a game reported while Liana's welcome waited back with it answered, so it never stands over the game", () => {
    const waiting = reportedGameOf({ ...PLAYED, welcomed: false });

    expect(readReportedGame(reportedAs(waiting)).welcomed).toBe(true);
  });

  it("drops a part this build can't trust, as storage's reader does", () => {
    const reported = reportedAs(reportedGameOf(PLAYED)) as {
      game: Record<string, unknown>;
    };

    expect(
      readReportedGame({
        ...reported,
        game: { ...reported.game, place: { kind: "attic" } },
      }).place,
    ).toEqual({ kind: "dressingRoom", part: "hat" });
  });

  it("reads a progress it can't trust as none", () => {
    const { game } = reportedGameOf(PLAYED);

    expect(
      readReportedGame(reportedAs({ game, progress: "lots" })).progress,
    ).toEqual(NO_PROGRESS);
  });

  it.each([
    ["no record", "hl1"],
    ["no game", { progress: NO_PROGRESS }],
  ])("refuses a state that holds %s", (_, state) => {
    expect(() => readReportedGame(state)).toThrow(
      "The state holds no House of Loom game.",
    );
  });
});

describe("placeWords", () => {
  it.each<[Place, string]>([
    [{ kind: "dressingRoom", part: "hat" }, "Dressing room, Hats"],
    [{ kind: "dressingRoom", part: "dye" }, "Dressing room, Color"],
    [{ kind: "room", room: "bedroom", part: "rug" }, "Bedroom, Rug"],
    [{ kind: "houseCard" }, "The house"],
    [{ kind: "frontDoor" }, "At the front door"],
  ])("names %o as %s", (place, words) => {
    expect(placeWords(place)).toBe(words);
  });
});

describe("reportSummary", () => {
  it("sums a game up as where the player is, the look in words and every star given", () => {
    expect(reportSummary(PLAYED)).toBe(
      "Dressing room, Static · A violet fuzzball, wearing: crown, round glasses. · 3 stars",
    );
  });

  it("counts a single star as one", () => {
    expect(
      reportSummary({
        ...gameBegun(NEW_HOUSE),
        progress: { stars: { "request:first-customer": 1 }, woven: undefined },
      }),
    ).toBe("Dressing room, Hats · A blue fuzzball. · 1 star");
  });
});

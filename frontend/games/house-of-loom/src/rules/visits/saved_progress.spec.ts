import { lookOf } from "../../testing/looks";
import type { Progress } from "../game/game";
import { NEW_HOUSE } from "../house/new_house";
import { NO_PROGRESS } from "./progress";
import { readInPlay, readProgress } from "./saved_progress";
import { type Gift, keyOf } from "./visit";
import { VISITS } from "./visits";

/** The monocle, the first request's gift. */
const MONOCLE: Gift = { kind: "item", id: "monocle", name: "Monocle" };

/** The stars of a game in which every visit has given one, so each is open. */
const ALL_OPEN: Progress["stars"] = Object.fromEntries(
  VISITS.map(({ data }) => [keyOf(data), 1]),
);

/** Returns a value as storage would keep it and give it back. */
function kept(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value));
}

describe("readProgress", () => {
  it("reads back each visit's most stars and the gift woven, as kept", () => {
    const progress: Progress = {
      stars: {
        "request:first-customer": 2,
        "request:beach-day": 0,
        "guest:first-guest": 3,
      },
      woven: MONOCLE,
    };

    expect(readProgress(kept(progress))).toEqual(progress);
  });

  it("reads back no gift woven, as kept, its key left out", () => {
    const progress: Progress = {
      stars: { "request:first-customer": 1 },
      woven: undefined,
    };

    expect(readProgress(kept(progress))).toEqual(progress);
  });

  it.each([null, [], "progress", { stars: [3, 2] }])(
    "reads back %j as no progress",
    (value) => {
      expect(readProgress(value)).toEqual(NO_PROGRESS);
    },
  );

  it("drops the stars of a visit the game has no longer, and stars that aren't 0 to 3", () => {
    const stored = {
      stars: {
        "request:first-customer": 1,
        "request:gone": 3,
        "request:beach-day": 4,
        "request:game-day": 1.5,
        "request:stuck-on-you": "2",
        "guest:first-guest": -1,
      },
    };

    expect(readProgress(stored).stars).toEqual({
      "request:first-customer": 1,
    });
  });

  it("reads back the gift woven as its visit's file names it now", () => {
    const stored = {
      stars: { "request:first-customer": 1 },
      woven: { kind: "item", id: "monocle", name: "Eyeglass" },
    };

    expect(readProgress(stored).woven).toEqual(MONOCLE);
  });

  it.each([
    ["a gift no visit gives", { kind: "item", id: "crown", name: "Crown" }],
    ["a gift of another kind", { kind: "cut", id: "monocle", name: "Monocle" }],
    ["a gift of a visit with no star", { kind: "item", id: "swimRing" }],
    ["a gift that isn't a record", "monocle"],
  ])("drops %s as the gift woven", (_, woven) => {
    const stored = { stars: { "request:first-customer": 1 }, woven };

    expect(readProgress(stored).woven).toBeUndefined();
  });
});

describe("readInPlay", () => {
  it("reads back the visit in play and the look it arrived in, as kept", () => {
    const inPlay = {
      visit: "request:my-lucky-hat",
      arrived: lookOf({ cut: "spiky", hat: "crown" }),
    };

    expect(readInPlay(kept(inPlay), ALL_OPEN)).toEqual(inPlay);
  });

  it("drops what of the look it arrived in it can't trust", () => {
    const stored = {
      visit: "guest:stargazer",
      arrived: { ...lookOf({ cut: "star" }), hat: { id: "cape" } },
    };

    expect(readInPlay(stored, ALL_OPEN)?.arrived).toEqual(
      lookOf({ cut: "star" }),
    );
  });

  it("reads back a look it arrived in that isn't one as the look its file has it arrive in", () => {
    expect(
      readInPlay({ visit: "request:first-customer", arrived: "round" }, {}),
    ).toEqual({ visit: "request:first-customer", arrived: lookOf({}) });
  });

  it.each([
    ["nothing kept", undefined],
    ["a visit the game has no longer", { visit: "request:gone" }],
    ["a key that isn't one", { visit: 3, arrived: lookOf({}) }],
    ["a value that isn't a record", "request:first-customer"],
    [
      "a visit the progress keeps locked",
      { visit: "request:beach-day", arrived: lookOf({}) },
    ],
  ])("reads back no visit in play from %s", (_, value) => {
    expect(readInPlay(value, {})).toBeUndefined();
  });

  it("reads back what the player left at home for the visit, as kept", () => {
    const inPlay = {
      visit: "request:first-customer",
      arrived: lookOf({}),
      home: { look: lookOf({ hat: "beanie" }), house: NEW_HOUSE },
    };

    expect(readInPlay(kept(inPlay), ALL_OPEN)).toEqual(inPlay);
  });

  it("drops what was left at home where its look can't be read, as kept before the game kept it", () => {
    const stored = {
      visit: "request:first-customer",
      arrived: lookOf({}),
      home: { look: "round", house: NEW_HOUSE },
    };

    expect(readInPlay(kept(stored), ALL_OPEN)).toEqual({
      visit: "request:first-customer",
      arrived: lookOf({}),
    });
  });
});

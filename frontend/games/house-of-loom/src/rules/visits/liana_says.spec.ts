import catalogs from "../../testing/fixtures/catalogs.json";
import type { Progress } from "../game/game";
import type { Stars } from "../judge/judged";
import { LIANA_SAYS, lianaSays } from "./liana_says";
import { type Gift, keyOf } from "./visit";
import { VISITS } from "./visits";

/** The flower rug, the first guest's gift. */
const FLOWER_RUG: Gift = { kind: "room", id: "flowerRug", name: "Flower rug" };

/** Every visit's key, the requests' then the guests'. */
const KEYS = VISITS.map(({ data }) => keyOf(data));

/** Returns a game's progress in which every visit has given as many stars, but those named, which have given others. */
function everyVisit(
  stars: Stars,
  others: Progress["stars"] = {},
): Progress["stars"] {
  return { ...Object.fromEntries(KEYS.map((key) => [key, stars])), ...others };
}

/** The progress of games at each of Liana's lines, by what they have come to. */
const GAMES = {
  "a game begun": { stars: {}, woven: undefined },
  "a gift woven": {
    stars: { "guest:first-guest": 1 },
    woven: { kind: "backdrop", id: "space", name: "Outer space backdrop" },
  },
  "visits judged with no star": {
    stars: { "request:first-customer": 0, "guest:first-guest": 0 },
    woven: undefined,
  },
  "a star from a visit no longer in the game": {
    stars: { "request:gone": 3 },
    woven: undefined,
  },
  "a star": { stars: { "request:first-customer": 1 }, woven: undefined },
  "a visit with no star yet": {
    stars: everyVisit(3, { "guest:the-grand-tour": 0 }),
    woven: undefined,
  },
  "a star on every visit": {
    stars: everyVisit(3, { "request:first-customer": 2 }),
    woven: undefined,
  },
  "every wish granted": { stars: everyVisit(3), woven: undefined },
  "every wish granted, and a gift woven": {
    stars: everyVisit(3),
    woven: FLOWER_RUG,
  },
} as const satisfies Readonly<Record<string, Progress>>;

describe("LIANA_SAYS", () => {
  it("holds the 6 pinned lines", () => {
    expect({ ...LIANA_SAYS, woven: LIANA_SAYS.woven("flower rug") }).toEqual(
      catalogs.lianaSays,
    );
  });
});

describe("lianaSays", () => {
  it.each([
    ["a game begun", "Tap any room to go in."],
    ["a gift woven", "New off my loom: outer space backdrop. Try it!"],
    ["visits judged with no star", "Tap any room to go in."],
    ["a star from a visit no longer in the game", "Tap any room to go in."],
    ["a star", "Someone's at the front door."],
    ["a visit with no star yet", "Someone's at the front door."],
    ["a star on every visit", "Everyone has a star. Can you grant every wish?"],
    ["every wish granted", "Every wish granted! The house is yours."],
    [
      "every wish granted, and a gift woven",
      "New off my loom: flower rug. Try it!",
    ],
  ] as const)("says for %s: %s", (game, line) => {
    expect(lianaSays(GAMES[game])).toBe(line);
  });
});

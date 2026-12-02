import { isRecord } from "@fz/core/json";
import type { Stars } from "@fz/dress-up/rules/wishes";
import {
  designCall,
  designExport,
  isFunction,
} from "../../testing/design_files";
import type { Progress } from "../game/game";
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

/** Returns what the design's lianaSays() answers for a game's progress, told in the sketch's words: the stars earned, the visits with a star, how many visits there are, and the name of the gift woven. */
async function designSays({ stars, woven }: Progress): Promise<unknown> {
  const given = KEYS.map((key) => stars[key] ?? 0);
  return designCall("requests/liana.mjs", "lianaSays", {
    stars: given.reduce<number>((sum, each) => sum + each, 0),
    seen: given.filter((each) => each > 0).length,
    visitors: given.length,
    ...(woven === undefined ? {} : { woven: woven.name }),
  });
}

/** Returns the design's lines, each in words, its line for a gift woven as it reads for a gift's name. */
async function designLines(gift: string): Promise<unknown> {
  const lines = await designExport("requests/liana.mjs", "LIANA_SAYS");
  return isRecord(lines)
    ? Object.fromEntries(
        Object.entries(lines).map(([name, line]) => [
          name,
          isFunction(line) ? line(gift) : line,
        ]),
      )
    : undefined;
}

describe("LIANA_SAYS", () => {
  it("holds the design's 5 lines, in its words", async () => {
    const design = await designLines("flower rug");

    expect({ ...LIANA_SAYS, woven: LIANA_SAYS.woven("flower rug") }).toEqual(
      design,
    );
  });
});

describe("lianaSays", () => {
  it.each([
    ["a game begun", "Hi, I'm Liana. Welcome to my house!"],
    ["a gift woven", "New off my loom: outer space backdrop. Try it!"],
    ["visits judged with no star", "Hi, I'm Liana. Welcome to my house!"],
    [
      "a star from a visit no longer in the game",
      "Hi, I'm Liana. Welcome to my house!",
    ],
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

  it.each(Object.keys(GAMES) as (keyof typeof GAMES)[])(
    "says for %s what the design's lianaSays() says",
    async (game) => {
      const design = await designSays(GAMES[game]);

      expect(lianaSays(GAMES[game])).toBe(design);
    },
  );
});

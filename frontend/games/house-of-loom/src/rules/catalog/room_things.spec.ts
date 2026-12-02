import { isListOf, isRecord } from "@fz/core/json";
import {
  designExport,
  designPart,
  designSounds,
  idsIn,
} from "../../testing/design_files";
import {
  ANSWER_EFFECTS,
  ANSWER_MOVES,
  ANSWER_SOUNDS,
  ROOM_THINGS,
  ROOM_THING_IDS,
  type RoomThing,
  isRoomThingId,
} from "./room_things";
import { STYLE_IDS } from "./styles";

/** The design's typedef of a room thing's answer. */
const ANSWER = designPart(
  "art/room-plan.mjs",
  " * @typedef {object} Answer",
  " */",
);

/** Every room thing, typed as the catalog's record, so a spec reads what only some have. */
const THINGS: readonly RoomThing[] = ROOM_THING_IDS.map(
  (id) => ROOM_THINGS[id],
);

/** Returns the room things the design's art/room-plan.mjs lists, each as the catalog lists it: its spot as its slot, and how it answers a tap, where it does, with what flies from it as its effect. */
async function designRoomThings(): Promise<readonly unknown[]> {
  const [catalog, answers] = await Promise.all([
    designExport("art/room-plan.mjs", "CATALOG"),
    designExport("art/room-plan.mjs", "ANSWERS"),
  ]);
  if (!isListOf(catalog, isRecord) || !isRecord(answers)) return [];
  return catalog.map((entry) => {
    const answer = answers[String(entry["id"])];
    return {
      id: entry["id"],
      name: entry["name"],
      slot: entry["spot"],
      styles: entry["styles"],
      dye: entry["dye"],
      ...(isRecord(answer) ? { answer: answerOf(answer) } : {}),
    };
  });
}

/** Returns an answer of the design's as the catalog writes it: what flies from it as its effect. */
function answerOf(answer: Readonly<Record<string, unknown>>): unknown {
  const { move, sound, fx, light, does } = answer;
  return {
    move,
    sound,
    ...(fx === undefined ? {} : { effect: fx }),
    ...(light === undefined ? {} : { light }),
    does,
  };
}

/** Returns the names of the room things that pass a check, in the catalog's order. */
function namesOf(check: (thing: RoomThing) => boolean): readonly string[] {
  return THINGS.filter(check).map(({ name }) => name);
}

/** Returns how many room things fall under each key, in the order each key first comes. */
function countBy(
  keyOf: (thing: RoomThing) => string | undefined,
): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const thing of THINGS) {
    const key = keyOf(thing);
    if (key !== undefined) counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/** Returns the words of a union a line of the design's typedef gives a property, such as `"a" | "b"`. */
function unionOf(property: string): readonly (string | undefined)[] {
  const line = ANSWER.split("\n").find((text) =>
    new RegExp(`\\} \\[?${property}\\]?`).test(text),
  );
  return [...(line ?? "").matchAll(/"(\w+)"/g)].map(([, word]) => word);
}

describe("ROOM_THING_IDS", () => {
  it("lists the design's 60 room things, in its order", () => {
    const things = idsIn(
      designPart("art/room-plan.mjs", "export const CATALOG", "];"),
    );

    expect(things).toHaveLength(60);
    expect(ROOM_THING_IDS).toEqual(things);
  });
});

describe("ROOM_THINGS", () => {
  it("lists each room thing as the design does: its name, spot, styles and dye, and how it answers a tap", async () => {
    const things = await designRoomThings();

    expect(THINGS).toStrictEqual(things);
  });

  it("lists each room thing under its own id", () => {
    expect(THINGS.map(({ id }) => id)).toEqual(ROOM_THING_IDS);
  });

  it("has the design's 7 walls, 4 floors, 6 windows, 9 things for the wall, 7 above, 7 rugs, 11 pieces of furniture and 9 for the corner", () => {
    expect(countBy(({ slot }) => slot)).toEqual({
      walls: 7,
      floor: 4,
      window: 6,
      hanging: 9,
      above: 7,
      rug: 7,
      big: 11,
      corner: 9,
    });
  });

  it("has 49 things answer a tap, all but the walls and the floors: 7 swing, 10 rock, 10 bounce, 13 flutter and 9 swell", () => {
    const silent = THINGS.filter(({ answer }) => answer === undefined);

    expect(silent.map(({ slot }) => slot)).toEqual([
      ...Array<string>(7).fill("walls"),
      ...Array<string>(4).fill("floor"),
    ]);
    expect(countBy(({ answer }) => answer?.move)).toEqual({
      flutter: 13,
      pulse: 9,
      rock: 10,
      swing: 7,
      bounce: 10,
    });
  });

  it("has 5 lights", () => {
    expect(namesOf(({ answer }) => answer?.light !== undefined)).toEqual([
      "Hanging lamp",
      "Paper lantern",
      "Chandelier",
      "Floor lamp",
      "Jack-o'-lantern",
    ]);
  });

  it("has stars pop from 6", () => {
    expect(namesOf(({ answer }) => answer?.effect === "stars")).toEqual([
      "Moon window",
      "Mirror",
      "Star map",
      "Star mobile",
      "Star rug",
      "Telescope",
    ]);
  });

  it.each([
    ["drops", "Bathtub"],
    ["steam", "Stove"],
  ] as const)("has %s fly from the %s alone", (effect, name) => {
    expect(namesOf(({ answer }) => answer?.effect === effect)).toEqual([name]);
  });

  it("gives a style to 54 of the 60, and 2 to the moon window alone", () => {
    expect(namesOf(({ styles }) => styles.length === 0)).toHaveLength(6);
    expect(namesOf(({ styles }) => styles.length > 1)).toEqual(["Moon window"]);
  });

  it.each([
    ["cozy", 11],
    ["fancy", 8],
    ["silly", 8],
    ["sunny", 6],
    ["starry", 6],
    ["garden", 6],
    ["spooky", 5],
    ["sporty", 5],
  ] as const)("has %s things, %i of them", (style, count) => {
    expect(namesOf(({ styles }) => styles.includes(style))).toHaveLength(count);
  });

  it("gives each of the 8 styles to a room thing", () => {
    expect(
      STYLE_IDS.filter((style) =>
        THINGS.some(({ styles }) => styles.includes(style)),
      ),
    ).toEqual(STYLE_IDS);
  });
});

describe("ANSWER_MOVES", () => {
  it("lists the design's 5 ways of answering a tap", () => {
    expect(ANSWER_MOVES).toEqual(unionOf("move"));
  });
});

describe("ANSWER_EFFECTS", () => {
  it("lists the design's 3 things that fly from a thing answering a tap", () => {
    expect(ANSWER_EFFECTS).toEqual(unionOf("fx"));
  });
});

describe("ANSWER_SOUNDS", () => {
  it("lists the design's 12 sounds of answering a tap, in the sprite's order", () => {
    expect(ANSWER_SOUNDS.map((sound) => `answer-${sound}`)).toEqual(
      designSounds().filter((name) => name.startsWith("answer-")),
    );
  });
});

describe("isRoomThingId", () => {
  it.each(ROOM_THING_IDS)("takes %s", (id) => {
    expect(isRoomThingId(id)).toBe(true);
  });

  it.each(["beanie", "room:sofa", "Sofa", "toString", "", 0, null])(
    "refuses %j",
    (value) => {
      expect(isRoomThingId(value)).toBe(false);
    },
  );
});

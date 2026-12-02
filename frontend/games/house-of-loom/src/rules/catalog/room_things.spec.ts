import { designPart, designSounds, idsIn } from "../../testing/design_files";
import {
  ANSWER_EFFECTS,
  ANSWER_MOVES,
  ANSWER_SOUNDS,
  ROOM_THING_IDS,
  isRoomThingId,
} from "./room_things";

/** The design's typedef of a room thing's answer. */
const ANSWER = designPart(
  "art/room-plan.mjs",
  " * @typedef {object} Answer",
  " */",
);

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

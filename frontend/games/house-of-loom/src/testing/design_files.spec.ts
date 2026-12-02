import { designPart, designSounds, idsIn } from "./design_files";

describe("designPart", () => {
  it("returns a file's lines from the first that starts with one text to the next that starts with another, both kept", () => {
    const lines = designPart(
      "art/room-plan.mjs",
      "export const SPOTS",
      "});",
    ).split("\n");

    expect([lines[0], lines.length, lines.at(-1)]).toEqual([
      "export const SPOTS = /** @type {const} */ ({",
      10,
      "});",
    ]);
  });

  it("throws where no line starts with the first text", () => {
    expect(() =>
      designPart("art/room-plan.mjs", "export const NONE", "});"),
    ).toThrow(RangeError);
  });

  it("throws where no line after it starts with the second", () => {
    expect(() =>
      designPart("art/room-plan.mjs", "export const SPOTS", "<none>"),
    ).toThrow(RangeError);
  });
});

describe("idsIn", () => {
  it("returns each id a text names, in its order, repeats and all, but a key that only ends in id", () => {
    expect(
      idsIn('{ id: "b" }, { id: "a", other: "c" }, { kid: "x" }, { id: "b" }'),
    ).toEqual(["b", "a", "b"]);
  });
});

describe("designSounds", () => {
  it("returns the 74 names of the design's sprite, from its first to its last", () => {
    const sounds = designSounds();

    expect(sounds).toHaveLength(74);
    expect([sounds[0], sounds.at(-1)]).toEqual(["tab", "answer-clack"]);
  });
});

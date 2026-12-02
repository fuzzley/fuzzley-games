import {
  designFiles,
  designPart,
  designSounds,
  designView,
  designVisit,
  idsIn,
} from "./design_files";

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

describe("designFiles", () => {
  it("returns the names of a folder's files, in order", () => {
    const files = designFiles("requests");

    expect(files).toContain("guests.json");
    expect(files).toEqual([...files].sort());
  });
});

describe("designView", () => {
  it("returns the middle of a drawing's viewBox and half its width", () => {
    expect(designView("art/svg/hat-beanie.svg")).toEqual([0, -115.6, 93.6]);
  });

  it("throws where the file has no viewBox", () => {
    expect(() => designView("sound/sprite.json")).toThrow(RangeError);
  });
});

describe("designVisit", () => {
  it("returns a visit of a file's list by its id", () => {
    expect(
      designVisit("set-2-static", "requests", "anything-but-pink")?.["name"],
    ).toBe("Anything but pink");
  });

  it("returns none for an id the list doesn't hold", () => {
    expect(designVisit("guests", "guests", "nobody")).toBeUndefined();
  });
});

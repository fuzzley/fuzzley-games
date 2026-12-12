import { referencePalette } from "../../testing/reference_palette";
import { canonicalDigest } from "../../testing/digest";
import ART_MARKS from "../../testing/fixtures/art_marks.json";
import { portMarks } from "../../testing/svg_marks";
import { EYES, type EyeShift, eyeKindOf, eyes } from "./eyes";
import { FACES } from "./faces";

/** The ways each face is held looking: straight ahead, up and to the side, and down. */
const GAZES: readonly EyeShift[] = [{}, { dx: 6.5, dy: -3 }, { dy: 4 }];

describe("EYES", () => {
  it("places and sizes each eye at its pinned geometry", () => {
    expect(EYES).toEqual({ apart: 22, y: -6, rx: 13, ry: 17 });
  });
});

describe("eyes", () => {
  it.each(
    FACES.flatMap((face) =>
      GAZES.map((gaze, index) => [face, gaze, index] as const),
    ),
  )(
    "draws the %s face looking %j matching its pinned marks",
    (face, gaze, index) => {
      const drawn = eyes(face, referencePalette("dark"), gaze);

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.eyes.dark[face][index],
      );
    },
  );

  it.each(FACES)(
    "draws the %s face in the light palette's ink matching its pinned marks",
    (face) => {
      const drawn = eyes(face, referencePalette("light"));

      expect(canonicalDigest(portMarks(drawn))).toBe(
        ART_MARKS.eyes.light[face],
      );
    },
  );
});

describe("eyeKindOf", () => {
  it("draws a wink as the left eye at rest and the right one happy", () => {
    expect([eyeKindOf("wink", -1), eyeKindOf("wink", 1)]).toEqual([
      "rest",
      "happy",
    ]);
  });

  it("draws both eyes of any other face as the face", () => {
    expect([eyeKindOf("sleepy", -1), eyeKindOf("sleepy", 1)]).toEqual([
      "sleepy",
      "sleepy",
    ]);
  });
});

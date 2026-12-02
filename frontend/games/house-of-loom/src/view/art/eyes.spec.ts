import { designExport } from "../../testing/design_files";
import { designPalette, paletteForDesign } from "../../testing/design_palette";
import { designMarks, portMarks } from "../../testing/design_svg";
import { EYES, type EyeShift, eyeKindOf, eyes } from "./eyes";
import { FACES } from "./faces";

/** The design's doll, whose eyes the port's are held to. */
const DOLL = "art/doll.mjs";

/** The ways each face is held looking: straight ahead, up and to the side, and down. */
const GAZES: readonly EyeShift[] = [{}, { dx: 6.5, dy: -3 }, { dy: 4 }];

describe("EYES", () => {
  it("places and sizes each eye as the design does", async () => {
    expect(EYES).toEqual(await designExport(DOLL, "EYES"));
  });
});

describe("eyes", () => {
  it.each(FACES.flatMap((face) => GAZES.map((gaze) => [face, gaze] as const)))(
    "draws the %s face looking %j as the design does",
    async (face, gaze) => {
      const drawn = eyes(face, designPalette("dark"), gaze);

      expect(portMarks(drawn)).toEqual(
        await designMarks(
          DOLL,
          "eyes",
          face,
          await paletteForDesign("dark"),
          gaze,
        ),
      );
    },
  );

  it.each(FACES)(
    "draws the %s face in the light palette's ink as the design does",
    async (face) => {
      const drawn = eyes(face, designPalette("light"));

      expect(portMarks(drawn)).toEqual(
        await designMarks(DOLL, "eyes", face, await paletteForDesign("light")),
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

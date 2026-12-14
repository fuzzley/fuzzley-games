import type { ArtFrame } from "@fz/phaser/shapes";
import { FUZZBALL_FACES } from "@fz/style/fuzzball";
import { KIND_IDS } from "../../rules/clumps/shapes";
import { trayPalette } from "../colors/palette";
import { LIFTS, eyesFrame, kindFrame } from "./frame_names";
import { artFrames } from "./frames";

const PALETTE = trayPalette({ panel: "#ffffff", text: "#000000" });
const SCALE = { unit: 20.5, pixelRatio: 2 };
const KIND_FRAMES: readonly string[] = KIND_IDS.flatMap((kind) =>
  LIFTS.map((lift) => kindFrame(kind, lift)),
);

/** Returns the names of the frames that break a rule. */
function breaking(
  frames: readonly ArtFrame[],
  keeps: (frame: ArtFrame) => boolean,
): readonly string[] {
  return frames.filter((frame) => !keeps(frame)).map(({ name }) => name);
}

describe("artFrames()", () => {
  it("draws each kind's body, at rest and on end, and the eyes at each face, each once", () => {
    const names = artFrames(PALETTE, SCALE).map(({ name }) => name);

    expect({
      once: new Set(names).size === names.length,
      names,
    }).toEqual({
      once: true,
      names: expect.arrayContaining([
        ...KIND_FRAMES,
        ...FUZZBALL_FACES.map(eyesFrame),
      ]) as unknown,
    });
  });

  it("draws every frame a whole number of device pixels wide and high", () => {
    const frames = artFrames(PALETTE, SCALE);

    expect(
      breaking(
        frames,
        ({ width, height }) =>
          Number.isInteger(width) && Number.isInteger(height),
      ),
    ).toEqual([]);
  });

  it("draws each kind's body a square or more across", () => {
    const kinds = artFrames(PALETTE, SCALE).filter(({ name }) =>
      KIND_FRAMES.includes(name),
    );

    expect(
      breaking(
        kinds,
        ({ width, height }) => width >= SCALE.unit && height >= SCALE.unit,
      ),
    ).toEqual([]);
  });
});

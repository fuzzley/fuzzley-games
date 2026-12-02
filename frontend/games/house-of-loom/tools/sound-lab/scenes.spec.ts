import shipped from "../../src/scene/sounds/sprite.json";
import { designPart } from "../../src/testing/design_files";
import { REELS, SCENES } from "./scenes";

/** A step of a reel of the design's, as its make-sounds.mjs writes one: `[at, "sound", semitones]`, the last left out at 0. */
const STEP = /^ +\[([\d.]+), "([\w-]+)"(?:, (\d+))?\],$/;

/** A reel's first line in the design's make-sounds.mjs, which names it. */
const REEL = /^ {2}"([\w-]+)": \[$/;

/** Returns the design's reels, by name, each a list of its steps as `[at, sound, semitones]`. */
function designReels(): ReadonlyMap<string, readonly (readonly unknown[])[]> {
  const reels = new Map<string, (readonly unknown[])[]>();
  const lines = designPart("sound/make-sounds.mjs", "const REELS", "};");
  let steps: (readonly unknown[])[] = [];
  for (const line of lines.split("\n")) {
    const reel = REEL.exec(line);
    if (reel !== null) {
      steps = [];
      reels.set(reel[1] ?? "", steps);
    }
    const step = STEP.exec(line);
    if (step !== null) {
      const [, at, sound, semitones] = step;
      steps.push(
        semitones === undefined
          ? [Number(at), sound]
          : [Number(at), sound, Number(semitones)],
      );
    }
  }
  return reels;
}

describe("REELS", () => {
  it("holds every reel of the design's, in the design's order", () => {
    expect(REELS.map(({ reel }) => reel)).toEqual([...designReels().keys()]);
  });

  it("plays each of its reels as the design's plays it, step for step", () => {
    const design = designReels();

    expect(REELS.map(({ reel, steps }) => [reel, steps])).toEqual(
      REELS.map(({ reel }) => [reel, design.get(reel)]),
    );
  });
});

describe("SCENES", () => {
  it("plays only the sounds the game's sprite holds", () => {
    const made = new Set(Object.keys(shipped.spritemap));

    expect(
      SCENES.map(({ name, cues }) => ({
        name,
        unmade: cues.filter(({ sound }) => !made.has(sound)),
      })),
    ).toEqual(SCENES.map(({ name }) => ({ name, unmade: [] })));
  });
});

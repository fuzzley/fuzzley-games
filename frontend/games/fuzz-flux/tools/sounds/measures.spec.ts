import { LADDERED, takesOf } from "../../src/view/effects/ladder";
import { SOUNDS } from "../../src/view/effects/sounds";
import { SOUND_MEASURES } from "./measures.mjs";

/** Higher-rung takes of laddered sounds, whose recipes are checked per rung. */
const TAKES_UP = new Set<string>(
  LADDERED.flatMap((sound) =>
    takesOf(sound)
      .filter(({ rung }) => rung > 0)
      .map((take) => take.sound),
  ),
);

describe("SOUND_MEASURES", () => {
  it("lists every base sound of the view's sprite in order, and nothing else", () => {
    expect([...SOUND_MEASURES.keys()]).toEqual(
      SOUNDS.filter((name) => !TAKES_UP.has(name)),
    );
  });

  it("gives every base sound a description and physically valid acoustic bounds", () => {
    const invalid = [...SOUND_MEASURES.entries()].filter(
      ([, measure]) =>
        measure.when.trim() === "" ||
        measure.ms <= 0 ||
        measure.peak >= 0 ||
        measure.average > measure.peak ||
        measure.centroid <= 0,
    );

    expect(invalid).toEqual([]);
  });
});

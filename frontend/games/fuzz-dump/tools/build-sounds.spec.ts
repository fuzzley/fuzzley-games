import { statSync } from "node:fs";
import { join } from "node:path";
import {
  builtSpriteOf,
  changedBuiltFiles,
  measuredSounds,
  soundNamed,
} from "@fz/dev/sounds";
import { SR, type Signal } from "@fz/dev/synth";
import shipped from "../src/scene/sounds/sprite.json";
import { SOUNDS } from "../src/view/sounds/sounds";
import { SOUND_BUILD } from "./build-sounds.mjs";
import pinnedMeasures from "./sounds/measures.json";

/** Returns when a sound peaks, in milliseconds from its start. */
function peakAtMsOf(x: Signal): number {
  let loudest = 0;
  x.forEach((v, i) => {
    if (Math.abs(v) > Math.abs(x[loudest] ?? 0)) loudest = i;
  });
  return (loudest / SR) * 1000;
}

/** Every recipe's sound, finished and measured once for every case, beside its pinned measures, taken from the port as it was first made. */
const MEASURED = measuredSounds(SOUND_BUILD, pinnedMeasures);

/** The sprite the recipes make now. */
const SPRITE = builtSpriteOf(
  MEASURED.map(({ name, x }) => ({ name, takes: [x] })),
);

/** The most a format of the sprite may weigh, in bytes. */
const SPRITE_BUDGET = 250 * 1024;

describe("the recipes", () => {
  it("make every sound of the view's, each once, in the view's order", () => {
    expect(SOUND_BUILD.recipes.map(({ name }) => name)).toEqual(SOUNDS);
  });
});

describe("the shipped sprite", () => {
  it("holds every sound of the view's, by name, in its order", () => {
    expect(Object.keys(shipped.spritemap)).toEqual(SOUNDS);
  });

  it("is laid out and encoded from the sprite the recipes make now, to the byte: once a recipe changes, `yarn build:sounds` ships it again", () => {
    expect(changedBuiltFiles(SPRITE, SOUND_BUILD.spriteFolder)).toEqual([]);
  });

  it("loops none of its sounds: each plays once, with something the player sees", () => {
    expect(Object.values(shipped.spritemap).filter(({ loop }) => loop)).toEqual(
      [],
    );
  });

  it.each(["sprite.ogg", "sprite.m4a"])(
    "is encoded as %s, in 250 KB or less",
    (file) => {
      expect(
        statSync(join(SOUND_BUILD.spriteFolder, file)).size,
      ).toBeLessThanOrEqual(SPRITE_BUDGET);
    },
  );
});

describe("each sound, held to its pinned measures", () => {
  it("pins measures for every sound of the view's, in its order, and no other", () => {
    expect(Object.keys(pinnedMeasures)).toEqual(SOUNDS);
  });

  it.each(MEASURED)(
    "$name lasts as long as pinned, within 10%",
    ({ ms, pinned }) => {
      expect(Math.abs(ms / pinned.ms - 1)).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(MEASURED)(
    "$name peaks at its pinned peak, the design's, within 0.1 dB",
    ({ peak, pinned }) => {
      expect(Math.abs(peak - pinned.peak)).toBeLessThanOrEqual(0.1);
    },
  );

  it.each(MEASURED)(
    "$name sits at its pinned level, within 1 dB",
    ({ rms, pinned }) => {
      expect(Math.abs(rms - pinned.rms)).toBeLessThanOrEqual(1);
    },
  );

  it.each(MEASURED)(
    "$name centers its energy where pinned, within 15%",
    ({ centroid, pinned }) => {
      expect(Math.abs(centroid / pinned.centroid - 1)).toBeLessThanOrEqual(
        0.15,
      );
    },
  );
});

describe("each sound, held to the design's bounds", () => {
  it.each(MEASURED)(
    "$name keeps no more than 3% of its energy under 200 Hz, which a phone's speaker loses",
    ({ shares }) => {
      expect(shares.under(200)).toBeLessThanOrEqual(0.03);
    },
  );

  it.each(MEASURED)(
    "$name keeps no more than 0.1% of its energy over 6 kHz, where a small speaker turns harsh",
    ({ shares }) => {
      expect(shares.over(6000)).toBeLessThanOrEqual(0.001);
    },
  );

  it.each(MEASURED)(
    "$name starts and ends at zero, peaks no sooner than 2 ms in, and never above -3 dBFS",
    ({ x, peak }) => {
      expect({
        atZero: x[0] === 0 && x.at(-1) === 0,
        lateEnough: peakAtMsOf(x) >= 2,
        over: peak > -3,
      }).toEqual({ atZero: true, lateEnough: true, over: false });
    },
  );

  it("is quietest where heard most: a move peaks at -22 dBFS, and a clear of 4 rows at -4", () => {
    expect(
      ["move", "row-4"].map((name) => soundNamed(MEASURED, name).peak),
    ).toEqual([expect.closeTo(-22, 6), expect.closeTo(-4, 6)]);
  });
});

describe("finish", () => {
  /** A tenth of a second at a steady level, off the middle. */
  const make = (): Signal => new Float64Array(0.1 * SR).fill(0.5);

  /** Returns a finished sound's level a number of samples from its end. */
  const fromEnd = (x: Signal, samples: number): number =>
    x[x.length - 1 - samples] ?? Number.NaN;

  it("brings a sound to its peak, its start faded in over a millisecond on the design's curve and its end out over 3 ms, so it starts and ends at zero", () => {
    const x = SOUND_BUILD.finish({ name: "level", peak: -6, make });

    const top = 10 ** (-6 / 20);
    expect({
      first: x[0],
      quarterIn: x[Math.round(0.00025 * SR)],
      held: x[Math.round(0.05 * SR)],
      halfwayOut: fromEnd(x, Math.round(0.0015 * SR)),
      last: x.at(-1),
    }).toEqual({
      first: 0,
      quarterIn: expect.closeTo(top * Math.sin(Math.PI / 8) ** 2, 6) as unknown,
      held: expect.closeTo(top, 6) as unknown,
      halfwayOut: expect.closeTo(top / 2, 2) as unknown,
      last: 0,
    });
  });

  it("fades a sound's end out over its recipe's fade, where it gives one", () => {
    const x = SOUND_BUILD.finish({
      name: "level",
      peak: -6,
      fadeOut: 0.05,
      make,
    });

    expect(fromEnd(x, Math.round(0.025 * SR))).toBeCloseTo(
      10 ** (-6 / 20) / 2,
      2,
    );
  });
});

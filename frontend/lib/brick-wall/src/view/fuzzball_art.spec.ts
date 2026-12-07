import {
  FUZZBALL_STRANDS,
  combedStrands,
  eyesCommands,
  fuzzballCommands,
  fuzzballWearing,
  wornFlames,
  wornSparks,
} from "@fz/phaser/fuzzball";
import { type ArtScale, centered } from "@fz/phaser/shapes";
import { billionths } from "@fz/phaser/testing/pure";
import {
  FUZZBALL_EYE_LOOK,
  FUZZBALL_GRID_UNIT,
  FUZZBALL_OUTLINE_WIDTH,
  FUZZBALL_SIDE,
  FUZZBALL_SPARK_WIDTH,
  fuzzballBodyFrame,
  fuzzballEyesAt,
  fuzzballEyesFrame,
  fuzzballGrid,
  fuzzballOutline,
  fuzzballSpark,
  hotShotFrame,
} from "./fuzzball_art";

const PALETTE = {
  fuzzball: 0x2f7d4f,
  hotShot: 0xc62828,
  mark: 0xffffff,
  spark: 0xa84b06,
};

const SCALE: ArtScale = { unit: 120, pixelRatio: 1 };

describe("fuzzball constants and scale helpers", () => {
  it("exports the exact fuzzball art constants in field units", () => {
    expect({
      side: FUZZBALL_SIDE,
      outline: FUZZBALL_OUTLINE_WIDTH,
      gridUnit: FUZZBALL_GRID_UNIT,
      spark: FUZZBALL_SPARK_WIDTH,
      look: {
        across: billionths(FUZZBALL_EYE_LOOK.across),
        up: billionths(FUZZBALL_EYE_LOOK.up),
      },
    }).toEqual({
      side: 0.8,
      outline: 0.03,
      gridUnit: 0.025,
      spark: 0.025,
      look: { across: 0.0325, up: 0.0225 },
    });
  });

  it("scales grid units and outline/spark widths above the CSS-pixel floor", () => {
    // At unit 120, pixelRatio 1: grid = 120 * 0.8 / 32 = 3, outline = round(3.6) = 4, spark = round(3) = 3.
    expect({
      grid: fuzzballGrid(SCALE),
      outline: fuzzballOutline(PALETTE, SCALE),
      spark: fuzzballSpark(PALETTE, SCALE),
    }).toEqual({
      grid: 3,
      outline: { color: PALETTE.mark, width: 4 },
      spark: { color: PALETTE.spark, width: 3 },
    });
  });

  it("floors outline and spark widths to one CSS pixel on small units", () => {
    const small: ArtScale = { unit: 24, pixelRatio: 2 };

    expect({
      outlineWidth: fuzzballOutline(PALETTE, small).width,
      sparkWidth: fuzzballSpark(PALETTE, small).width,
    }).toEqual({ outlineWidth: 2, sparkWidth: 2 });
  });
});

describe("fuzzballBodyFrame", () => {
  it("draws an outlined body in palette.fuzzball by default without sparks", () => {
    const outline = { color: PALETTE.mark, width: 4 };

    expect(
      fuzzballBodyFrame("ball-0", PALETTE, SCALE, { fur: FUZZBALL_STRANDS }),
    ).toEqual(
      centered(
        "ball-0",
        fuzzballCommands(3, {
          color: PALETTE.fuzzball,
          outline,
          fur: FUZZBALL_STRANDS,
        }),
      ),
    );
  });

  it("draws custom color and static sparks when requested", () => {
    const outline = { color: PALETTE.mark, width: 4 };
    const spark = { color: PALETTE.spark, width: 3 };
    const fur = combedStrands(1);

    expect(
      fuzzballBodyFrame("ball-spark", PALETTE, SCALE, {
        color: 0x123456,
        fur,
        sparking: true,
      }),
    ).toEqual(
      centered(
        "ball-spark",
        fuzzballWearing(
          3,
          { color: 0x123456, outline, fur },
          wornSparks(3, spark, outline),
        ),
      ),
    );
  });
});

describe("hotShotFrame", () => {
  it("draws the hot shot in hotShot color with fur on end and flames by default", () => {
    const outline = { color: PALETTE.mark, width: 4 };

    expect(hotShotFrame("hot-shot", PALETTE, SCALE)).toEqual(
      centered(
        "hot-shot",
        fuzzballWearing(
          3,
          { color: PALETTE.hotShot, outline, fur: combedStrands(1) },
          wornFlames(3, PALETTE.spark, outline),
        ),
      ),
    );
  });

  it("accepts custom fur strands when provided", () => {
    const outline = { color: PALETTE.mark, width: 4 };
    const fur = combedStrands(0.5);

    expect(hotShotFrame("hot-half", PALETTE, SCALE, fur)).toEqual(
      centered(
        "hot-half",
        fuzzballWearing(
          3,
          { color: PALETTE.hotShot, outline, fur },
          wornFlames(3, PALETTE.spark, outline),
        ),
      ),
    );
  });
});

describe("fuzzballEyesFrame", () => {
  it("draws open eyes by default and rounds fractional pixelRatio up for sleepy lids", () => {
    const fractional: ArtScale = { unit: 32, pixelRatio: 1.5 };
    const by = 0.8;

    expect({
      open: fuzzballEyesFrame("eyes", PALETTE, fractional),
      sleepy: fuzzballEyesFrame("yawn", PALETTE, fractional, {
        pose: { face: "sleepy" },
      }),
      customLeast: fuzzballEyesFrame("yawn-thick", PALETTE, fractional, {
        pose: { face: "sleepy" },
        leastLine: 3,
      }),
    }).toEqual({
      open: centered(
        "eyes",
        eyesCommands(by, { color: PALETTE.mark, leastLine: 2 }),
      ),
      sleepy: centered(
        "yawn",
        eyesCommands(
          by,
          { color: PALETTE.mark, leastLine: 2 },
          { face: "sleepy" },
        ),
      ),
      customLeast: centered(
        "yawn-thick",
        eyesCommands(
          by,
          { color: PALETTE.mark, leastLine: 3 },
          { face: "sleepy" },
        ),
      ),
    });
  });
});

describe("fuzzballEyesAt", () => {
  it("shifts eyes upward when stationary", () => {
    const into = { x: 0, y: 0 };

    const result = fuzzballEyesAt({ x: 4.5, y: 0.25, dx: 0, dy: 0 }, into);

    expect({
      sameRef: result === into,
      x: billionths(result.x),
      y: billionths(result.y),
    }).toEqual({ sameRef: true, x: 4.5, y: 0.2725 });
  });

  it("shifts eyes downward when down holds regardless of velocity", () => {
    const into = { x: 0, y: 0 };

    const result = fuzzballEyesAt(
      { x: 4.5, y: 2, dx: 3, dy: 4, down: true },
      into,
    );

    expect({
      x: billionths(result.x),
      y: billionths(result.y),
    }).toEqual({ x: 4.5, y: 1.9775 });
  });

  it("shifts eyes along the normalized flight heading", () => {
    const into = { x: 0, y: 0 };

    const result = fuzzballEyesAt({ x: 4.5, y: 2, dx: 3, dy: 4 }, into);

    // 3/5 = 0.6 * 0.0325 = 0.0195; 4/5 = 0.8 * 0.0225 = 0.018.
    expect({
      x: billionths(result.x),
      y: billionths(result.y),
    }).toEqual({ x: 4.5195, y: 2.018 });
  });
});

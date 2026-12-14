// The fuzzballs' eyes: the house fuzzball's, `@fz/phaser/fuzzball`'s
// `eyesCommands()` at each of its faces, and worry, the game's own, `eep`'s
// eyes under two short brows, each a frame of its own, which the scene sets
// over a body where its kind's eyes sit and moves as it looks. They are as
// large for the body as the house's are, and centered across it, as Fuzz
// Flux centers them, where the house's mark has them a little to the right.

import type { Shift } from "@fz/core/motion";
import { colorNumber } from "@fz/phaser/color";
import {
  type EyesStyle,
  KIND_BODY,
  KIND_SQUARE,
  eyesCommands,
} from "@fz/phaser/fuzzball";
import {
  type ArtFrame,
  type ArtScale,
  type DrawCommand,
  centered,
  placed,
  shifted,
  stroke,
} from "@fz/phaser/shapes";
import {
  type EyeEllipse,
  type EyeMark,
  FUZZBALL,
  type FuzzballFace,
  type FuzzballLook,
  eyesOf,
  lookOffset,
  restingLook,
} from "@fz/style/fuzzball";
import type { KindId } from "../../rules/clumps/shapes";
import { seatOf } from "./bodies";
import { EYES, type Eyes, eyesFrame } from "./frame_names";
import { FILL } from "./fuzzball_square";

/**
 * How many squares a unit of the house fuzzball's grid is, on a fuzzball
 * as the atlas bakes it: the unit its eyes and a look's shift of them are
 * drawn in.
 */
const HOUSE_GRID = (FILL * KIND_BODY) / FUZZBALL.body.r / KIND_SQUARE;

/**
 * How far a whole look shifts a fuzzball's eyes from where they sit, on the
 * house fuzzball's grid: as far as the design's looks shift them, 0.117 of
 * its body's radius each way.
 */
const EYES_LOOK: FuzzballLook = {
  across: 0.117 * FUZZBALL.body.r,
  down: 0.117 * FUZZBALL.body.r,
  centered: false,
};

/** How far right of its body's middle the house's mark has its eyes, between them, on its grid. */
const MARK_EYES_RIGHT =
  FUZZBALL.eyes.reduce((sum, eye) => sum + eye.cx - FUZZBALL.body.cx, 0) /
  FUZZBALL.eyes.length;

/** The house fuzzball's eyes' inks, which every kind wears, and worry's brows. */
const HOUSE_EYES: Pick<EyesStyle, "color" | "glint"> = {
  color: colorNumber(FUZZBALL.ink),
  glint: colorNumber(FUZZBALL.glint),
};

/**
 * Says how worry's brow is drawn over each of `eep`'s eyes, from its outer
 * end to its inner, each in the eye's radii from its middle, outward and
 * down, and how wide it is, in the eye's radius up and down, as the design
 * draws worry: slanting up to the middle, a little above the eye.
 */
const BROW = {
  outer: { out: 0.88, down: -1.33 },
  inner: { out: -0.59, down: -1.65 },
  width: 0.32,
} as const;

/** Returns the face whose eyes a look of the eyes draws: worry `eep`'s, and any other its own. */
function faceOf(eyes: Eyes): FuzzballFace {
  return eyes === "worry" ? "eep" : eyes;
}

/** Returns whether a mark of a face is an eye's ellipse in the eyes' ink. */
function isEye(mark: EyeMark): mark is EyeEllipse {
  return mark.kind === "ellipse" && mark.tone === "eye";
}

/** Worry's brows, a line each over `eep`'s eyes from the left, on the house fuzzball's grid, made once. */
const BROWS = eyesOf({ face: "eep", look: { x: 0, y: 0 } })
  .filter(isEye)
  .map(({ at, rx, ry }, i) => {
    const side = i === 0 ? -1 : 1;
    return {
      points: [
        {
          x: at.x + side * BROW.outer.out * rx,
          y: at.y + BROW.outer.down * ry,
        },
        {
          x: at.x + side * BROW.inner.out * rx,
          y: at.y + BROW.inner.down * ry,
        },
      ],
      width: BROW.width * ry,
    };
  });

/**
 * Returns a look of the eyes at a scale, about a body's middle and looking
 * straight out, a line of a face, and of worry's brows, a CSS pixel wide at
 * least.
 */
export function eyesDrawing(
  eyes: Eyes,
  scale: ArtScale,
): readonly DrawCommand[] {
  const by = HOUSE_GRID * scale.unit;
  const leastLine = Math.ceil(scale.pixelRatio);
  const drawn = eyesCommands(
    by,
    { ...HOUSE_EYES, leastLine },
    { face: faceOf(eyes), look: { x: 0, y: 0 } },
  );
  const brows =
    eyes === "worry"
      ? BROWS.flatMap(({ points, width }) =>
          stroke(placed(points, by), {
            color: HOUSE_EYES.color,
            width: Math.max(width * by, leastLine),
          }),
        )
      : [];
  const centering = { x: -MARK_EYES_RIGHT * by, y: 0 };
  return [...drawn, ...brows].map((command) => shifted(command, centering));
}

/** Returns each look of the eyes at a scale, a frame each about a body's middle. */
export function eyesFrames(scale: ArtScale): readonly ArtFrame[] {
  return EYES.map((eyes) =>
    centered(eyesFrame(eyes), eyesDrawing(eyes, scale)),
  );
}

/**
 * Returns how far a fuzzball's eyes sit from its square's middle, where its
 * body's frame is set, in squares: at its body's middle, shifted toward
 * where it looks, a share of the farthest each way, or as its face's own
 * look has them where it looks nowhere.
 *
 * The scene squashes and turns the eyes with the body, about the square's
 * middle, so it takes this shift through the body's scale and turn too.
 */
export function eyesOffsetOf(
  kind: KindId,
  gaze: Readonly<Shift>,
  eyes: Eyes,
): Shift {
  const seat = seatOf(kind);
  const look = gaze.x === 0 && gaze.y === 0 ? restingLook(faceOf(eyes)) : gaze;
  const shift = lookOffset(look, EYES_LOOK);
  return {
    x: (seat.x * FILL) / KIND_SQUARE + shift.x * HOUSE_GRID,
    y: (seat.y * FILL) / KIND_SQUARE + shift.y * HOUSE_GRID,
  };
}

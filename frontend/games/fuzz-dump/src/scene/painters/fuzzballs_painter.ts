import { itemAt } from "@fz/core/records";
import {
  DrawnPool,
  FuzzballSprite,
  type FuzzballSpriteFrames,
  type FuzzballSpritePose,
} from "@fz/phaser/scene";
import type { GameObjects, Scene } from "phaser";
import { KIND_IDS, SHAPES, SHAPE_IDS } from "../../rules/clumps/shapes";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import { eyesFrame, kindFrame } from "../../view/art/frame_names";
import { clumpFuzzballId } from "../../view/board/clump_ids";
import type { Frame, FuzzballDraw } from "../../view/board/frame";
import type { ClumpLook } from "../../view/timeline/clump_motion";
import { ATLAS } from "../atlas";

/** How many fuzzballs a clump has at the most. */
const MOST_IN_CLUMP = Math.max(
  ...SHAPE_IDS.map((shape) => SHAPES[shape].cells.length),
);

/**
 * How many fuzzballs the board draws at most, which the pool is made for:
 * one in each of its places, sky and all, and a clump in play. A frame
 * that draws more grows it.
 */
const MOST_FUZZBALLS = COLUMNS * ROWS + MOST_IN_CLUMP;

/** The ids the clump in play's fuzzballs are drawn under, one for each of its places. */
const CLUMP_IDS: ReadonlySet<number> = new Set(
  Array.from({ length: MOST_IN_CLUMP }, (_, place) => clumpFuzzballId(place)),
);

/** How a fuzzball no clump's motion moves is drawn: on its place, at its size. */
const UNMOVED: Readonly<ClumpLook> = { x: 0, y: 0, scaleX: 1, scaleY: 1 };

/** The frames a fuzzball's images are made in, before one is painted. */
const FIRST_FRAMES: Readonly<FuzzballSpriteFrames> = {
  body: kindFrame(itemAt(KIND_IDS, 0), "rest"),
  eyes: eyesFrame("rest"),
};

/**
 * Draws every fuzzball of the frame, each as its body and its eyes, from a
 * pool made once, in a layer of their own, ordered by their depth, those
 * of the clump in play moved as its own motions have it, and hides those
 * the frame before drew that this one doesn't.
 */
export class FuzzballsPainter {
  /** A sprite for each fuzzball the board may draw at once. */
  private readonly pool: DrawnPool<FuzzballSprite>;
  /** The pose of the fuzzball being drawn, written over for each. */
  private readonly pose: FuzzballSpritePose = {
    ...FIRST_FRAMES,
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
    turn: 0,
    alpha: 1,
    depth: 0,
    lookX: 0,
    lookY: 0,
  };

  /** Makes every fuzzball's sprite, hidden, in a layer. */
  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.pool = new DrawnPool(
      MOST_FUZZBALLS,
      () => new FuzzballSprite(scene, layer, ATLAS, FIRST_FRAMES),
      (sprite) => {
        sprite.hide();
      },
    );
  }

  /** Every fuzzball's sprite, those the frame draws first. */
  get sprites(): readonly FuzzballSprite[] {
    return this.pool.all;
  }

  /**
   * Draws each fuzzball of a frame, those of the clump in play off their
   * squares and scaled as its own motions have it, so many device pixels
   * to a square.
   */
  draw(frame: Frame, clump: Readonly<ClumpLook>, square: number): void {
    const { pool, pose } = this;
    pool.begin();
    for (const draw of frame.fuzzballs) {
      const motion = CLUMP_IDS.has(draw.id) ? clump : UNMOVED;
      poseIn(draw, motion, square, pose);
      pool.next().paint(pose);
    }
    pool.end();
  }
}

/**
 * Writes the pose of a fuzzball as the frame has it, off its place and
 * scaled further by a clump's own motions, so many device pixels to a
 * square.
 */
function poseIn(
  draw: FuzzballDraw,
  motion: Readonly<ClumpLook>,
  square: number,
  pose: FuzzballSpritePose,
): void {
  pose.body = draw.body;
  pose.eyes = draw.eyes;
  pose.x = draw.x + motion.x * square;
  pose.y = draw.y + motion.y * square;
  pose.scaleX = draw.scaleX * motion.scaleX;
  pose.scaleY = draw.scaleY * motion.scaleY;
  pose.turn = draw.turn;
  pose.alpha = draw.alpha;
  pose.depth = draw.depth;
  pose.lookX = draw.look.x;
  pose.lookY = draw.look.y;
}

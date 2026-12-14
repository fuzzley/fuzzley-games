import { itemAt } from "@fz/core/records";
import type { GameObjects, Scene } from "phaser";
import { SHAPES, SHAPE_IDS } from "../../rules/clumps/shapes";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import { clumpFuzzballId } from "../../view/board/clump_ids";
import type { Frame } from "../../view/board/frame";
import type { ClumpLook } from "../../view/timeline/clump_motion";
import { FuzzballSprite } from "./fuzzball_sprite";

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

/**
 * Draws every fuzzball of the frame, each as its body and its eyes, from a
 * pool made once, in a layer of their own, ordered by their depth, those
 * of the clump in play moved as its own motions have it, and hides those
 * the frame before drew that this one doesn't.
 */
export class FuzzballsPainter {
  /** A sprite for each fuzzball the board may draw at once. */
  private readonly pool: FuzzballSprite[];
  /** How many sprites the last frame drew. */
  private drawn = 0;

  /** Makes every fuzzball's sprite, hidden, in a layer. */
  constructor(
    private readonly scene: Scene,
    private readonly layer: GameObjects.Layer,
  ) {
    this.pool = Array.from(
      { length: MOST_FUZZBALLS },
      () => new FuzzballSprite(scene, layer),
    );
  }

  /** Every fuzzball's sprite, those the frame draws first. */
  get sprites(): readonly FuzzballSprite[] {
    return this.pool;
  }

  /**
   * Draws each fuzzball of a frame, those of the clump in play off their
   * squares and scaled as its own motions have it, so many device pixels
   * to a square.
   */
  draw(frame: Frame, clump: Readonly<ClumpLook>, square: number): void {
    const { pool } = this;
    const { fuzzballs } = frame;
    while (pool.length < fuzzballs.length) {
      pool.push(new FuzzballSprite(this.scene, this.layer));
    }
    for (let index = 0; index < fuzzballs.length; index++) {
      const draw = itemAt(fuzzballs, index);
      const motion = CLUMP_IDS.has(draw.id) ? clump : UNMOVED;
      itemAt(pool, index).paint(draw, motion, square);
    }
    for (let index = fuzzballs.length; index < this.drawn; index++) {
      itemAt(pool, index).hide();
    }
    this.drawn = fuzzballs.length;
  }
}

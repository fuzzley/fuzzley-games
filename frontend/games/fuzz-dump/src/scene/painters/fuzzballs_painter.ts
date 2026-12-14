import { itemAt } from "@fz/core/records";
import type { GameObjects, Scene } from "phaser";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import type { Frame } from "../../view/board/frame";
import { FuzzballSprite } from "./fuzzball_sprite";

/**
 * How many fuzzballs the board draws at most, which the pool is made for:
 * one in each of its places, sky and all, and a clump of four in play. A
 * frame that draws more grows it.
 */
const MOST_FUZZBALLS = COLUMNS * ROWS + 4;

/**
 * Draws every fuzzball of the frame, each as its body and its eyes, from a
 * pool made once, in a layer of their own, ordered by their depth, and
 * hides those the frame before drew that this one doesn't.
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

  /** Draws each fuzzball of a frame. */
  draw(frame: Frame): void {
    const { pool } = this;
    const { fuzzballs } = frame;
    while (pool.length < fuzzballs.length) {
      pool.push(new FuzzballSprite(this.scene, this.layer));
    }
    for (let index = 0; index < fuzzballs.length; index++) {
      itemAt(pool, index).paint(itemAt(fuzzballs, index));
    }
    for (let index = fuzzballs.length; index < this.drawn; index++) {
      itemAt(pool, index).hide();
    }
    this.drawn = fuzzballs.length;
  }
}

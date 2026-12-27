import type { CellFit } from "@fz/phaser/layout";
import type { GameObjects, Scene } from "phaser";
import { type BodyFrame, BODIES } from "../../view/art/frame_names";
import { FUZZBALLS, type Fuzzball } from "../../view/art/fuzzballs";
import type { Drawn } from "../../view/board/drawn";
import type { FuzzballDraw } from "../../view/board/frame";
import type { ArtPalette } from "../../view/colors/art_palette";

/** How large a disc is, as a share of a width. */
const DISC_SHARE = 0.84;

/** Whose body each frame of one shows. */
const WHOSE: ReadonlyMap<BodyFrame, Fuzzball> = new Map(
  FUZZBALLS.flatMap((fuzzball) =>
    BODIES[fuzzball].map(({ frame }) => [frame, fuzzball] as const),
  ),
);

/**
 * Draws each fuzzball of a frame, from discs made as a frame first needs
 * them and kept.
 *
 * Stand-in: a fuzzball is a disc in its fur's color, with no eyes.
 */
export class DiscPainter {
  /** Every disc made, of which the first draw the frame's fuzzballs, and the rest are hidden. */
  readonly discs: GameObjects.Arc[] = [];

  constructor(
    private readonly scene: Scene,
    private readonly layer: GameObjects.Layer,
  ) {}

  /** Draws a frame's fuzzballs on a layout, in a palette. */
  paint(
    fuzzballs: Drawn<FuzzballDraw>,
    { cell }: CellFit,
    palette: ArtPalette,
  ): void {
    const radius = (cell * DISC_SHARE) / 2;
    for (let index = 0; index < fuzzballs.count; index++) {
      const { x, y, depth, alpha, body } = fuzzballs.at(index);
      const disc = this.discOf(index);
      // Setting a disc's radius draws its shape anew, even to the same one.
      if (disc.radius !== radius) disc.setRadius(radius);
      disc
        .setPosition(x, y)
        .setFillStyle(furOf(body, palette), alpha)
        .setDepth(depth)
        .setVisible(true);
    }
    for (let index = fuzzballs.count; index < this.discs.length; index++) {
      this.discOf(index).setVisible(false);
    }
  }

  /** Returns the disc at a place, made if it isn't yet. */
  private discOf(index: number): GameObjects.Arc {
    return (this.discs[index] ??= this.makeDisc());
  }

  /** Returns a new disc, in the layer. */
  private makeDisc(): GameObjects.Arc {
    const disc = this.scene.add.circle(0, 0, 1);
    this.layer.add(disc);
    return disc;
  }
}

/** Returns the color of the fur a frame of a body shows. */
function furOf(body: BodyFrame, { fur }: ArtPalette): number {
  const fuzzball = WHOSE.get(body);
  if (!fuzzball) throw new RangeError(`No fuzzball has a body "${body}".`);
  return fur[fuzzball];
}

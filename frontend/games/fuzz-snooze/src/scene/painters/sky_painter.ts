import { itemAt } from "@fz/core/records";
import type { CellFit } from "@fz/phaser/layout";
import type { GameObjects, Scene } from "phaser";
import { RUG_HEIGHT } from "../../rules/field/sky";
import type { FrameName } from "../../view/art/frame_names";
import { SPECKS, SPECK_RADIUS } from "../../view/art/specks";
import { acrossOf, downOf } from "../../view/board/layout";
import type { ArtPalette } from "../../view/colors/art_palette";
import { ATLAS } from "../atlas";

/** How far round a speck each corner of its outline is from the last, as a share of the circle: further than Phaser's own, whose extra corners can't be seen on one so small, yet are drawn every frame. */
const SPECK_CORNER_EVERY = 1 / 20;

/** The rug's frame of the atlas. */
const RUG: FrameName = "rug";

/** Draws what lies still under all else: the sky's ground, the edge around it, its specks, and the rug along its foot; and over all else, the edge along its top. */
export class SkyPainter {
  /** The edge, as a block that reaches an edge's width past the ground on every side. */
  readonly edge: GameObjects.Rectangle;
  /** The ground, over the edge. */
  readonly ground: GameObjects.Rectangle;
  /** The specks, over the ground. */
  readonly specks: readonly GameObjects.Arc[];
  /** The rug, over the ground. */
  readonly rug: GameObjects.Image;
  /** The edge along the sky's top again, which a flock comes in from behind and a woken sleeper floats off behind. */
  readonly lintel: GameObjects.Rectangle;

  /** Makes each part, for {@link place} and {@link paint} to put and color: the edge along the top in a layer over all else, and the rest in one under it. */
  constructor(scene: Scene, layer: GameObjects.Layer, over: GameObjects.Layer) {
    this.edge = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    this.ground = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    this.specks = SPECKS.map(() =>
      scene.add.circle(0, 0, 1).setIterations(SPECK_CORNER_EVERY),
    );
    this.rug = scene.add.image(0, 0, ATLAS, RUG).setOrigin(0);
    layer.add([this.edge, this.ground, ...this.specks, this.rug]);
    this.lintel = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    over.add(this.lintel);
  }

  /** Puts the sky where a layout has it, the rug drawn so many times the size it was baked at. */
  place(layout: CellFit, zoom: number): void {
    const { x, y, cell, width, height, frame } = layout;
    this.edge
      .setPosition(x - frame, y - frame)
      .setSize(width + 2 * frame, height + 2 * frame);
    this.lintel
      .setPosition(x - frame, y - frame)
      .setSize(width + 2 * frame, frame);
    this.ground.setPosition(x, y).setSize(width, height);
    this.specks.forEach((speck, at) => {
      const place = itemAt(SPECKS, at);
      speck
        .setPosition(acrossOf(layout, place.x), downOf(layout, place.y))
        .setRadius(SPECK_RADIUS * cell);
    });
    this.rug.setPosition(x, downOf(layout, RUG_HEIGHT)).setScale(zoom);
  }

  /** Colors what isn't baked: the ground, its edge and its specks. */
  paint(palette: ArtPalette): void {
    this.edge.setFillStyle(palette.edge);
    this.lintel.setFillStyle(palette.edge);
    this.ground.setFillStyle(palette.ground);
    for (const speck of this.specks) speck.setFillStyle(palette.speck);
  }
}

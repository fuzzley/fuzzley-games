import type { PixelRect } from "@fz/phaser/layout";
import type { GameObjects, Scene } from "phaser";
import { COLUMNS, ROWS, SKY_ROWS } from "../../rules/tray/tray";
import type { TrayPart } from "../../view/art/frame_names";
import { laneFrame } from "../../view/art/tray";
import type { Frame } from "../../view/board/frame";
import type { BoardLayout } from "../../view/board/layout";
import type { TrayPalette } from "../../view/colors/palette";
import { ATLAS } from "../atlas";
import { TileRun } from "./tile_run";

/** How many squares long a lane is: the tray's rows, from the rim to the floor. */
const LANE_TILES = ROWS - SKY_ROWS;

/**
 * How many squares long a rail may be, at the most: a lane, and the rise
 * above the rim, which the art rounds from 1.1 squares, so less than two.
 * A rail that takes more makes them as it is laid.
 */
const RAIL_TILES = LANE_TILES + 2;

/** Draws one rail: its empty part above the static, the static climbing it with its round top, and the knob on its top. */
class RailPainter {
  /** The empty rail, above the static. */
  readonly empty: TileRun;
  /** The static's straight part, under its round top. */
  readonly fill: TileRun;
  /** The static's round top. */
  readonly end: GameObjects.Image;
  /** The knob on the rail's top. */
  readonly knob: GameObjects.Image;

  constructor(
    private readonly scene: Scene,
    layer: GameObjects.Layer,
  ) {
    this.empty = new TileRun(scene, layer, "rail", RAIL_TILES);
    this.fill = new TileRun(scene, layer, "rail-fill", RAIL_TILES);
    this.end = scene.add
      .image(0, 0, ATLAS, "rail-fill-end")
      .setOrigin(0)
      .setVisible(false);
    this.knob = scene.add.image(0, 0, ATLAS, "rail-knob");
    layer.add([this.end, this.knob]);
  }

  /**
   * Draws the rail in its room: the static as high as it stands, at an alpha,
   * its round top inside it, cut down to the static's height where that is
   * less, the empty rail, centered in the room, only above it, and the knob
   * on the room's top, full while the rails spark.
   */
  draw(
    rail: PixelRect,
    standing: PixelRect,
    alpha: number,
    sparks: boolean,
  ): void {
    const empty = this.scene.textures.getFrame(ATLAS, "rail").width;
    this.empty.lay(
      "rail",
      rail.x + (rail.width - empty) / 2,
      rail.y,
      standing.y - rail.y,
    );
    this.drawStatic(standing, alpha);
    const knob: TrayPart = sparks ? "rail-knob-full" : "rail-knob";
    if (this.knob.frame.name !== knob) this.knob.setFrame(knob);
    this.knob.setPosition(rail.x + rail.width / 2, rail.y);
  }

  /** Draws the static as high as it stands, at an alpha, its round top inside it, or none while it stands at nothing. */
  private drawStatic(standing: PixelRect, alpha: number): void {
    const { end } = this;
    if (standing.height <= 0) {
      end.setVisible(false);
      this.fill.hide();
      return;
    }
    const top = this.scene.textures.getFrame(ATLAS, "rail-fill-end");
    const shown = Math.min(top.height, standing.height);
    end
      .setCrop(0, top.height - shown, top.width, shown)
      .setPosition(standing.x, standing.y + shown - top.height)
      .setAlpha(alpha)
      .setVisible(true);
    this.fill.lay(
      "rail-fill",
      standing.x,
      standing.y + shown,
      standing.height - shown,
      alpha,
    );
  }
}

/**
 * Draws the tray: its wall and its ground, sky and all; each lane, lit
 * under the clump in play, laid down from the rim to the floor; each rail
 * and the static climbing it; the floor; and the dashed rim, its line on
 * the line between the sky and the tray.
 */
export class TrayPainter {
  /** The wall, as a block a wall's width wider than the board on every side. */
  readonly wall: GameObjects.Rectangle;
  /** The board's ground, sky, tray, rails and floor, over the wall. */
  readonly tray: GameObjects.Rectangle;
  /** Each column's lane, from the left wall. */
  readonly lanes: readonly TileRun[];
  /** The left rail and the right. */
  readonly rails: { readonly left: RailPainter; readonly right: RailPainter };
  /** The floor under the tray and both rails. */
  readonly floor: GameObjects.Image;
  /** The dashed rim. */
  readonly rim: GameObjects.Image;

  /** Makes the tray's ground, its wall and its parts, in a layer, back to front. */
  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.wall = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    this.tray = scene.add.rectangle(0, 0, 1, 1).setOrigin(0);
    layer.add([this.wall, this.tray]);
    this.lanes = Array.from(
      { length: COLUMNS },
      () => new TileRun(scene, layer, "lane", LANE_TILES),
    );
    this.rails = {
      left: new RailPainter(scene, layer),
      right: new RailPainter(scene, layer),
    };
    this.floor = scene.add.image(0, 0, ATLAS, "floor").setOrigin(0);
    this.rim = scene.add.image(0, 0, ATLAS, "rim").setOrigin(0);
    layer.add([this.floor, this.rim]);
  }

  /** Lays the ground and the wall where the layout puts the board: the ground over the whole of it, and the wall round it. */
  layout({ board, wall }: BoardLayout): void {
    const { x, y, width, height } = board;
    this.wall
      .setPosition(x - wall, y - wall)
      .setSize(width + 2 * wall, height + 2 * wall);
    this.tray.setPosition(x, y).setSize(width, height);
  }

  /** Paints the ground and the wall in a palette. */
  paint(palette: TrayPalette): void {
    this.wall.setFillStyle(palette.wall);
    this.tray.setFillStyle(palette.tray);
  }

  /** Draws the tray's parts as a frame has them, on the board as laid out. */
  draw(frame: Frame, layout: BoardLayout): void {
    for (let column = 0; column < COLUMNS; column++) {
      const lane = layout.lanes[column];
      const shows = laneFrame(column, frame.lanesLit[column] ?? false);
      if (lane === undefined || shows === null) {
        this.lanes[column]?.hide();
      } else {
        this.lanes[column]?.lay(shows, lane.x, lane.y, lane.height);
      }
    }
    const { railStatic, railStaticAlpha, railsSpark } = frame;
    const { left, right } = layout.rails;
    this.rails.left.draw(left, railStatic.left, railStaticAlpha, railsSpark);
    this.rails.right.draw(right, railStatic.right, railStaticAlpha, railsSpark);
    this.floor.setPosition(layout.floor.x, layout.floor.y);
    const { tray } = layout;
    this.rim.setPosition(
      tray.x,
      tray.y - Math.floor(this.rim.frame.height / 2),
    );
  }
}

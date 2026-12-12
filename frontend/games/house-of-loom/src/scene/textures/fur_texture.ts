// The fur, painted into a texture of its own, under a key of its own, each
// frame its shape moves, and held still at rest: its cut, its dyes, its
// charge, its sway, its trim and the hat that presses it flat, or stands it
// up as it lands, at the palette and the fuzzball's scale.
// A new dye or pattern soaks up it in a wipe: the new fur painted over the
// old, inside a group clipped below a line that rises.

import { paintTexture } from "@fz/phaser/scene";
import { group } from "@fz/phaser/shapes";
import type { GameObjects, Scene } from "phaser";
import type { DyeId } from "../../rules/catalog/dyes";
import type { CutId } from "../../rules/catalog/cuts";
import type { PatternId } from "../../rules/catalog/patterns";
import type { Look } from "../../rules/look/look";
import type { ArtPalette } from "../../view/art/art_palette";
import type { Press } from "../../view/art/doll_cuts";
import type { MomentFrame } from "../../view/moment/moment";
import { hatPress, shownFurArt } from "../../view/stage/fur_art";
import { furPose, poseRecord } from "../../view/stage/poses";
import type { PartsShown } from "../parts";
import type { PartTextures } from "./textures";

/** How far from the fuzzball's middle its fur reaches at most, in its units, at any cut, pattern and dye, charged as far as a moment charges it and swaying: the reach of the texture the fur is painted in, held by a spec to the view's art through the view's paintedArea(). */
export const FUR_REACH = 200;

/** Describes the fur as it was last painted. */
interface FurPainted {
  cut: CutId | null;
  dye: DyeId | null;
  pattern: PatternId | null;
  second: DyeId | undefined;
  palette: ArtPalette | null;
  charge: number;
  sway: number;
  trim: number;
  /** The span its hat pressed flat, or none. */
  press: Press | undefined;
  scale: number;
  /** Whether a new look was soaking up it. */
  soaking: boolean;
}

/** Returns whether two spans of the fur pressed flat are the same, as two hats may press, or both none. */
function samePress(one: Press | undefined, other: Press | undefined): boolean {
  return (
    one === other ||
    (one !== undefined &&
      other !== undefined &&
      one.every((value, at) => value === other[at]))
  );
}

/** Paints the fur into a texture of its own as its shape moves, and shows it in the fur's layer. */
export class FurTexture {
  /** The image the fur is shown in. */
  readonly image: GameObjects.Image;
  private readonly painted: FurPainted = {
    cut: null,
    dye: null,
    pattern: null,
    second: undefined,
    palette: null,
    charge: 0,
    sway: 0,
    trim: 0,
    press: undefined,
    scale: 0,
    soaking: false,
  };
  /** The side of the fur's texture, in device pixels, or 0 before it was first painted. */
  private side = 0;
  private readonly pose = poseRecord();

  /** Makes the fur's image, in its layer, its texture painted under a key and counted among the cache's. */
  constructor(
    private readonly scene: Scene,
    private readonly key: string,
    layer: GameObjects.Container,
    private readonly textures: PartTextures,
  ) {
    paintTexture(scene, key, 1, 1, []);
    textures.hold(key, 1, 1);
    this.image = scene.add.image(0, 0, key);
    layer.add(this.image);
  }

  /**
   * Paints the fur again where its shape has moved since it was last
   * painted, or a new look soaks up it, and lays it where the frame moves
   * it, at the fuzzball's middle in the body, its sway painted rather than
   * turned.
   */
  draw(shown: Readonly<PartsShown>, frame: Readonly<MomentFrame>): void {
    const { look, palette, charge, dollScale, soak } = shown;
    if (
      soak !== undefined ||
      this.moved(look, palette, charge, frame, dollScale)
    ) {
      this.paint(shown, frame);
    }
    const pose = furPose(frame.fur, this.pose);
    this.image
      .setPosition(pose.x, pose.y)
      .setScale(pose.scaleX / dollScale, pose.scaleY / dollScale)
      .setAlpha(pose.alpha);
  }

  /** Returns whether the fur's shape has moved since it was last painted, its hat pressing another span or none, or a soak it was painted with has ended. */
  private moved(
    look: Look,
    palette: ArtPalette,
    charge: number,
    frame: Readonly<MomentFrame>,
    scale: number,
  ): boolean {
    const painted = this.painted;
    return (
      painted.soaking ||
      look.cut !== painted.cut ||
      look.dye !== painted.dye ||
      look.pattern !== painted.pattern ||
      look.second !== painted.second ||
      palette !== painted.palette ||
      charge !== painted.charge ||
      frame.fur.turn !== painted.sway ||
      frame.trim !== painted.trim ||
      !samePress(hatPress(look, frame.unpressed), painted.press) ||
      scale !== painted.scale
    );
  }

  /** Paints the fur as the frame shows it, a texture large enough to hold it at its farthest, pressed under its hat as the frame has it, and the soaking look over it, clipped below its line. */
  private paint(
    shown: Readonly<PartsShown>,
    frame: Readonly<MomentFrame>,
  ): void {
    const { look, palette, charge, dollScale: scale, soak } = shown;
    const sway = frame.fur.turn;
    const { trim, unpressed } = frame;
    const side = Math.ceil(2 * FUR_REACH * scale);
    const middle = side / 2;
    paintTexture(this.scene, this.key, side, side, [
      group(shownFurArt(look, soak, palette, charge, frame), {
        transform: `translate(${String(middle)} ${String(middle)}) scale(${String(scale)})`,
      }),
    ]);
    if (side !== this.side) {
      this.side = side;
      this.textures.hold(this.key, side, side);
      // The image takes its new size from the texture's frame.
      this.image.setTexture(this.key);
    }
    const painted = this.painted;
    painted.cut = look.cut;
    painted.dye = look.dye;
    painted.pattern = look.pattern;
    painted.second = look.second;
    painted.palette = palette;
    painted.charge = charge;
    painted.sway = sway;
    painted.trim = trim;
    painted.press = hatPress(look, unpressed);
    painted.scale = scale;
    painted.soaking = soak !== undefined;
  }
}

import {
  DrawnPool,
  FuzzballSprite,
  type FuzzballSpritePose,
} from "@fz/phaser/scene";
import type { GameObjects, Scene } from "phaser";
import type { Drawn } from "../../view/board/drawn";
import type { FuzzballDraw } from "../../view/board/frame";
import { ATLAS } from "../atlas";

/** How many fuzzballs are made at first: as many as most frames draw, a large flock among them, as a frame that draws more makes more. */
const FUZZBALLS_AT_FIRST = 48;

/** Draws every fuzzball of a frame in a layer of their own, each from its body's frame of the atlas and its eyes'. */
export class FuzzballsPainter {
  private readonly pool: DrawnPool<FuzzballSprite>;
  /** The fuzzball being drawn, scaled from the size it was baked at, written over for each. */
  private readonly pose: FuzzballSpritePose = {
    body: "",
    eyes: "",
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

  /** Makes the fuzzballs in a layer, hidden till a frame draws them. */
  constructor(scene: Scene, layer: GameObjects.Layer) {
    this.pool = new DrawnPool(
      FUZZBALLS_AT_FIRST,
      () => new FuzzballSprite(scene, layer, ATLAS),
      (fuzzball) => {
        fuzzball.hide();
      },
    );
  }

  /** Every fuzzball made, those the last frame drew first, in the frame's order. */
  get fuzzballs(): readonly FuzzballSprite[] {
    return this.pool.all;
  }

  /** Draws a frame's fuzzballs, each over those before it and so many times the size it was baked at, and hides those the last frame drew that this one doesn't. */
  draw(fuzzballs: Drawn<FuzzballDraw>, zoom: number): void {
    const { pool, pose } = this;
    pool.begin();
    for (let at = 0; at < fuzzballs.count; at++) {
      const fuzzball: Readonly<Omit<FuzzballSpritePose, "depth">> =
        fuzzballs.at(at);
      Object.assign(pose, fuzzball);
      pose.depth = at;
      pose.scaleX = fuzzball.scaleX * zoom;
      pose.scaleY = fuzzball.scaleY * zoom;
      // The sprite stretches the look with the body, but the look is
      // already as long as it is on the canvas.
      pose.lookX = fuzzball.lookX / zoom;
      pose.lookY = fuzzball.lookY / zoom;
      pool.next().paint(pose);
    }
    pool.end();
  }
}

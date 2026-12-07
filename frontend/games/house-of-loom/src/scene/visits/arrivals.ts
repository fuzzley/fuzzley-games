// A visitor taking the stage from the fuzzball before it, as the moment of
// a visit begun shows them one after the other: the stage draws the
// visitor in the parts and the layers it drew the one before in, through
// the same cache of textures, and as the visitor first stands there lets
// go of every texture the frame doesn't show, the one before's and what
// stood about it, so a fuzzball gone holds none of the stage's budget.

import type { Moment } from "../../view/moment/moment";
import type { PartTextures } from "../textures/textures";

/** Lets go of the textures of the fuzzball a visitor takes the stage from, once a moment, at the first frame that reaches its arrival, or as another moment cuts it short. */
export class Arrivals {
  /** The moment met last, or null before the first. */
  private met: Moment | null = null;
  /** When into the moment met last its visitor arrives, or none where it has arrived or the moment has none. */
  private arriving: number | undefined = undefined;

  /**
   * Lets go of every part the frame hasn't shown where a visitor takes the
   * stage at it: the frame, so far into the moment the stage plays, has
   * reached the time its visitor arrives, or the moment is another than one
   * whose visitor was still to arrive, which starts from the visitor
   * standing there.
   *
   * Called once the frame's parts are drawn, so it spares the visitor's.
   */
  reach(moment: Moment | null, ms: number, textures: PartTextures): void {
    if (moment !== this.met) {
      const cut = this.arriving !== undefined;
      this.met = moment;
      this.arriving = moment?.arrivalMs;
      if (cut) textures.letGoOfUnshown();
    }
    if (this.arriving === undefined || ms < this.arriving) return;
    this.arriving = undefined;
    textures.letGoOfUnshown();
  }
}

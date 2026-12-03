import { cssHex } from "@fz/phaser/color";
import type { Thread } from "../../view/colors/thread";

/** Describes a thread as the custom properties a felt patch reads, for a patch sewn in a thread of its own rather than the page's. */
export interface ThreadStyle {
  readonly "--thread": string;
  readonly "--thread-felt": string;
  readonly "--thread-tint": string;
}

/** Returns a thread as the custom properties a felt patch reads: its stitch, the felt of the trim under it, and the tint of the wave along its foot. */
export function threadStyle({ stitch, felt, tint }: Thread): ThreadStyle {
  return {
    "--thread": cssHex(stitch),
    "--thread-felt": cssHex(felt),
    "--thread-tint": cssHex(tint),
  };
}

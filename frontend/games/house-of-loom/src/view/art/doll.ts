// The fuzzball as a doll, drawn on the kit: a disc of one color with fur
// drawn as round-ended strokes, in 12 cuts and at any charge of static from
// Sleek to Frizzy, dyed in 6 patterns, on a thin rim wherever the dye at the
// fur's edge has one. Cut geometry lives in doll_cuts.ts and pattern painting
// in doll_patterns.ts.

import type { PaintCommand } from "@fz/phaser/shapes";
import type { CutId } from "../../rules/catalog/cuts";
import type { PatternId } from "../../rules/catalog/patterns";
import type { DyeInks } from "./art_palette";
import {
  type Press,
  type Tuft,
  type TuftPath,
  furOf,
  pressedBy,
  tuftPath,
} from "./doll_cuts";
import {
  drawTufts,
  endsIn,
  paintFurTufts,
  patternDiscRim,
  patternOver,
} from "./doll_patterns";
import { type Art, disc } from "./kit";

export {
  type Bump,
  type Curl,
  type Dot,
  type Fur,
  type Press,
  RADIUS,
  type Spike,
  type Strand,
  type Tuft,
  type TuftPath,
  furOf,
  pressedBy,
  tuftPath,
} from "./doll_cuts";

/** Describes how the fur is moved for one frame. */
export interface FurMotion {
  /** Degrees every tuft leans, as fur trails a move. */
  readonly sway?: number;
  /** The charge shown, where it is between two. */
  readonly charge?: number;
  /** The spans of the edge that something worn presses flat. */
  readonly pressed?: readonly Press[];
}

/** Describes how the fur is cut, charged and dyed. */
export interface Coat {
  readonly cut: CutId;
  /** From 0, Sleek, to 3, Frizzy. */
  readonly charge: number;
  readonly dye: DyeInks;
  /** Its pattern, Plain where it gives none. */
  readonly pattern?: PatternId;
  /** The second dye its pattern takes, its first where it gives none. */
  readonly second?: DyeInks;
}

/** How far a dye's rim reaches beyond the fur, in the doll's units. */
const RIM = 3;

/**
 * Returns the fuzzball's body: its fur, its disc and its pattern, on a
 * thin rim wherever the dye at the fur's edge has one.
 *
 * Every rim is drawn before any fur, so no rim lies over a neighbor; the
 * tufts a pattern ends in its second dye wear that dye's rim, and Dipped's
 * lower half of the disc shows its rim between the tufts.
 */
export function body(coat: Coat, motion: FurMotion = {}): Art {
  const charge = motion.charge ?? coat.charge;
  const sway = motion.sway ?? 0;
  const fur = furOf(coat.cut, charge);
  const { radius } = fur;
  const tufts = fur.tufts.map((tuft) => pressedBy(tuft, motion.pressed ?? []));
  // Each tuft's path is worked out once, for every pass that draws it.
  const laid = tufts.map(
    (tuft) => [tuft, tuftPath(tuft, radius, sway)] as const,
  );
  const pathsOf = (keep: (tuft: Tuft) => boolean): readonly TuftPath[] =>
    laid.flatMap(([tuft, path]) => (keep(tuft) ? [path] : []));
  const main = coat.dye.main;
  const other = coat.second ?? coat.dye;
  const second = other.main;
  const pattern = coat.pattern ?? "plain";
  const ends = endsIn(pattern);
  const rim = coat.dye.rim;
  const endRim = other.rim ?? rim;
  const out: PaintCommand[] = [];
  if (rim !== undefined) {
    out.push(
      ...drawTufts(
        pathsOf((tuft) => !ends(tuft)),
        rim,
        RIM,
      ),
      ...disc(0, 0, radius + RIM, rim),
    );
  }
  if (endRim !== undefined) {
    out.push(...drawTufts(pathsOf(ends), endRim, RIM));
  }
  out.push(
    ...patternDiscRim(pattern, radius, RIM, other.rim),
    ...paintFurTufts(pattern, laid, main, second),
    ...disc(0, 0, radius, main),
    ...patternOver(pattern, { tufts, radius, sway }, second),
  );
  return out;
}

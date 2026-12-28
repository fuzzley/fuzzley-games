import { PINNED_TUNING, type Tuning } from "../../rules/tuning";
import { type Feel, PINNED_FEEL } from "../feel";

/** Describes every number the debug menu tunes, the rules' and the feel's in one record, each by a name of its own. */
export type TunedNumbers = Tuning & Feel;

/** Every number the debug menu tunes, at the design's. */
export const TUNED_DESIGN: TunedNumbers = { ...PINNED_TUNING, ...PINNED_FEEL };

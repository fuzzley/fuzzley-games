/**
 * The design's folder, `docs/archive/fuzz-dress-up/` at the repository's root,
 * named once for the game's scripts, as `src/testing/design_files.ts` names it
 * once for its specs.
 */
import { join } from "node:path";

/** The design's folder, `docs/archive/fuzz-dress-up/`, as an absolute path. */
export const DESIGN_FOLDER = join(
  import.meta.dirname,
  "../../../../docs/archive/fuzz-dress-up",
);

/** The folder of the design's drawings, each written as an SVG file of its own. */
export const DESIGN_SVG_FOLDER = join(DESIGN_FOLDER, "art/svg");

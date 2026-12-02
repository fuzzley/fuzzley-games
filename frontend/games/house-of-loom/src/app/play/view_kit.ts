// The view's parts the shell plays the game with: the moments a tap plays
// as, at the design's feel.
// The shell loads this file with import(), and takes it by type alone
// elsewhere, so only a chunk of its own carries the moments' and the art's
// code, as the art's module is the shelf's pictures' and the scene's.

import { stillMoment } from "../../view/moment/build";
import { FEEL } from "../../view/moment/feel";
import { momentOf } from "../../view/moment/moment_of";

/** The view's parts the shell plays the game with. */
export const VIEW_KIT = { FEEL, momentOf, stillMoment } as const;

/** Describes the view's parts the shell plays the game with, as {@link VIEW_KIT} holds them. */
export type ViewKit = typeof VIEW_KIT;

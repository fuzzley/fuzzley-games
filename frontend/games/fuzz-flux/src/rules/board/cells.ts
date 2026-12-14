// A board's size, apart from what stands on it: all that a board's lanes,
// its turns and its squares' neighbors ask of it.

import type { Board } from "./board";

/** Describes a board's size: how many squares it is across and down. */
export type BoardSize = Pick<Board, "width" | "height">;

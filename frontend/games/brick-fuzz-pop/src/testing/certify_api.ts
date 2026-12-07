import { DEPTHS } from "@fz/brick-wall/rules/field";
import { parFrom } from "@fz/brick-wall/rules/par";
import { levelAt } from "@fz/core/levels";
import { LEVELS, parseLevel } from "../rules/levels/levels";
import { PAR_SHARE } from "../rules/tuning";
import type { CertifyApi } from "./script_api";
import {
  type CertifiedShot,
  type Solved,
  lineHolds,
  replayLine,
  solveLevel,
} from "./solver";

/**
 * Solves a level by its number on a depth, replaying the line it finds
 * before handing it back and throwing if it doesn't hold.
 */
export function checkedSolve(
  number: number,
  depth: number,
  solve: typeof solveLevel = solveLevel,
): Solved<CertifiedShot> | null {
  const level = parseLevel(levelAt(LEVELS, number).data);
  const solved = solve(level, depth);
  if (
    solved !== null &&
    !lineHolds(solved.line, replayLine(level, depth, solved.line))
  ) {
    throw new Error(
      `The solver's line for level ${String(number)} on a field ${String(depth)} deep doesn't hold.`,
    );
  }
  return solved;
}

/**
 * What `tools/certify-levels.mjs` plays, which each of its threads loads
 * through Vite: the levels, the depths and the solver, each line it finds
 * replayed before it is handed back, as the specs replay it, and thrown
 * for if it doesn't hold.
 */
export const CERTIFY_API: CertifyApi = {
  levels: LEVELS,
  depths: DEPTHS,
  solve: (number, depth) => checkedSolve(number, depth),
  parFrom: (rounds) => parFrom(rounds, PAR_SHARE),
};

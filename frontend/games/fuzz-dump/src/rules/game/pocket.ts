import { bringIn } from "./arrival";
import type { Game } from "./game";
import { canPocket } from "./shown";

/**
 * Tucks the clump in play into the pocket, once between rests, and brings
 * in the shape that was there, or the next where it was empty; returns
 * whether it did.
 */
export function usePocket(game: Game): boolean {
  const { clump } = game;
  if (clump === null || !canPocket(game)) {
    return false;
  }
  const kept = game.pocket;
  game.pocket = clump.shape;
  game.pocketUsed = true;
  bringIn(game, kept);
  return true;
}

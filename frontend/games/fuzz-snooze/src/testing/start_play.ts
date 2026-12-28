import type { GameService } from "../app/play/game.service";
import { MOST_FRAME_MS, STEP_MS } from "../rules/stepper";
import { STILL, type Steer } from "../rules/you/steer";

/** Returns what `GAME_RANDOM` draws from to lay every new game out from one seed. */
export function dealing(seed: number): () => number {
  // The middle of the seed's share of the numbers from 0 to 1.
  return () => (seed + 0.5) / 2 ** 32;
}

/** Starts the game waiting for the player's first move, as a player holding sparks does. */
export function startPlay(game: GameService): void {
  game.tick(STEP_MS, { ...STILL, sparks: true }, () => undefined);
}

/** The longest a flock is given to land, in frames as long as the clock takes. */
const FRAMES_TO_LAND = 3000;

/**
 * Plays a game under way to its end, its player asking for the same all
 * along, nothing unless told, so that the flock lands.
 *
 * @param afterFrame Called after each frame.
 * @throws {Error} For a flock that doesn't land.
 */
export function playToLanding(
  game: GameService,
  steer: Steer = STILL,
  afterFrame: () => void = () => undefined,
): void {
  for (let frame = 0; frame < FRAMES_TO_LAND; frame++) {
    if (game.ended()) return;
    game.tick(MOST_FRAME_MS, steer, () => undefined);
    afterFrame();
  }
  throw new Error("The flock never landed.");
}

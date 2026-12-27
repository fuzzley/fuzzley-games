import type { GameService } from "../app/play/game.service";
import { STEP_MS } from "../rules/stepper";
import { STILL } from "../rules/you/steer";

/** Starts the game waiting for the player's first move, as a player holding sparks does. */
export function startPlay(game: GameService): void {
  game.tick(STEP_MS, { ...STILL, sparks: true }, () => undefined);
}

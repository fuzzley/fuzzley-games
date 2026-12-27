import type { Provider } from "@angular/core";
import { createRandom } from "@fz/core/random";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { shellSpecProviders } from "@fz/game-ui/testing";

/**
 * Returns what the setup file hands each test's app: what every game's
 * does, and a seeded source to deal from, so it deals the same fields on
 * every run.
 */
export function specProviders(): Provider[] {
  return [
    ...shellSpecProviders(),
    { provide: GAME_RANDOM, useFactory: () => createRandom(1) },
  ];
}

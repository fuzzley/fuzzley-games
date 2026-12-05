import type { EnvironmentProviders, Provider } from "@angular/core";
import { createRandom } from "@fz/core/random";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { provideReportPicture } from "@fz/game-ui/testing";
import { provideMemoryStorage } from "@fz/ui/testing";

/**
 * Returns what the setup file hands each test's app: a store of its own, so
 * nothing it keeps leaks into the next, a seeded source to deal from, so it
 * deals the same fields on every run, and bug reports with no picture,
 * which jsdom can't draw.
 */
export function specProviders(): (Provider | EnvironmentProviders)[] {
  return [
    provideMemoryStorage(),
    { provide: GAME_RANDOM, useFactory: () => createRandom(1) },
    provideReportPicture(),
  ];
}

import type { EnvironmentProviders, Provider } from "@angular/core";
import { provideReportPicture } from "@fz/game-ui/testing";
import { provideMemoryStorage } from "@fz/ui/testing";

/**
 * Returns what the setup file hands each test's app: a store of its own, so
 * nothing it keeps leaks into the next, and bug reports with no picture,
 * which jsdom can't draw.
 */
export function testProviders(): (Provider | EnvironmentProviders)[] {
  return [provideMemoryStorage(), provideReportPicture()];
}

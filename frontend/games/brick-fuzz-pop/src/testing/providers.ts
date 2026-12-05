import type { EnvironmentProviders, Provider } from "@angular/core";
import { provideReportPicture } from "@fz/game-ui/testing";
import { provideMemoryStorage } from "@fz/ui/testing";

/**
 * Returns what the setup file hands each test's app: a store of its own, so
 * nothing it keeps leaks into the next, and a report's picture of the
 * spec's own, not the page's.
 */
export function specProviders(): (Provider | EnvironmentProviders)[] {
  return [provideMemoryStorage(), provideReportPicture()];
}

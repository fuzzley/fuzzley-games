import type { Provider } from "@angular/core";
import { provideReportPicture } from "@fz/game-ui/testing";
import { provideMemoryStorage } from "@fz/ui/testing";

/**
 * Returns what the test setup hands each test: a store of its own, so
 * nothing the app keeps leaks into the next, and a report's picture of the
 * spec's own, not the page's.
 */
export function testProviders(): Provider[] {
  return [provideMemoryStorage(), provideReportPicture()];
}

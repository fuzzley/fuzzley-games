import type { Provider } from "@angular/core";
import { provideReportPicture } from "@fz/game-ui/testing";
import { provideMemoryStorage } from "@fz/ui/testing";

/**
 * Returns what the test setup hands each test, and what a render before a
 * file's first test (`renderOnceFirst()`) takes too, as the setup's hook
 * runs only after it: a store of its own, so nothing the app keeps leaks
 * into the next test, and a bug report's picture of a spec's own, not the
 * page's.
 */
export function testProviders(): Provider[] {
  return [provideMemoryStorage(), provideReportPicture()];
}

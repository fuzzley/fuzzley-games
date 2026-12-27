import type { Provider } from "@angular/core";
import { provideReportPicture } from "@fz/game-ui/testing";
import { provideMemoryStorage } from "@fz/ui/testing";

/**
 * Returns what the test setup hands each test: a store of its own, so
 * nothing the app keeps leaks into the next, and bug reports with no
 * picture, which jsdom can't draw.
 */
export function testProviders(): Provider[] {
  return [provideMemoryStorage(), provideReportPicture()];
}

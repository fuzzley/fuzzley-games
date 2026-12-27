import type { Provider } from "@angular/core";
import { provideMemoryStorage } from "@fz/ui/testing";
import { provideReportPicture } from "./report_picture";

/**
 * Returns what a game's setup file hands each test of its shell: a store of
 * its own, so nothing the app keeps leaks into the next, and bug reports
 * with no picture, which jsdom can't draw.
 */
export function shellSpecProviders(): Provider[] {
  return [provideMemoryStorage(), provideReportPicture()];
}

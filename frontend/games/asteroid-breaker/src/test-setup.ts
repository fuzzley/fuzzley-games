import "@angular/compiler";
import "@testing-library/jest-dom/vitest";
import { configure } from "@testing-library/dom";
import { TestBed, getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { installDialogPolyfill } from "@fz/ui/testing";
import { testProviders } from "./testing/test_providers";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting(),
);

// jsdom has no modal dialogs, which the question before a new game is.
installDialogPolyfill(window);

// Nor fonts to load, which the board waits for before the scene writes in
// them: the page's are there at once, and a spec makes one arrive late by
// holding back `load()` and answering `check()`.
Object.defineProperty(document, "fonts", {
  configurable: true,
  value: { load: () => Promise.resolve([]), check: () => true },
});

// Testing Library's findBy and waitFor give up after 1 s unless told,
// which a render on a busy machine can outlast; a test's own 5 s leaves
// room above 3. vi.waitFor() reads none of this: a call of it on real
// async work passes its own { timeout }.
configure({ asyncUtilTimeout: 3_000 });

beforeEach(() => {
  TestBed.configureTestingModule({ providers: testProviders() });
});

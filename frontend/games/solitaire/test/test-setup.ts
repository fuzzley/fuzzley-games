import "@angular/compiler";
import { TestBed } from "@angular/core/testing";
import { setupTestBed } from "@analogjs/vitest-angular/setup-testbed";
import { createRandom } from "@fz/core/random";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { installDialogPolyfill } from "@fz/ui/testing";
import { configure } from "@testing-library/dom";
import type { MockInstance } from "vitest";
import { specProviders } from "./support/spec_providers";

setupTestBed({
  zoneless: true,
});

// Only the specs running in the jsdom environment have a window. Their
// overlays are native <dialog> elements, which jsdom parses but does not
// implement, and their boards run real Phaser, which must find what it needs
// before anything imports it.
if (typeof window !== "undefined") {
  installDialogPolyfill(window);
  installHeadlessPhaser();
}

// Testing Library's `findBy*` and `waitFor` give up after 1 s, which a busy
// runner can take to render and settle a page. 3 s leaves a test with one
// such wait room to fail inside its 5 s, with what the page showed.
configure({ asyncUtilTimeout: 3000 });

// A game deals from `Math.random` unless it is handed a source, so each test
// draws from a seeded one, and deals the same cards on every run.
let seeded: MockInstance<() => number> | undefined;

beforeEach(() => {
  seeded = vi.spyOn(Math, "random").mockImplementation(createRandom(1));
});

afterEach(() => {
  seeded?.mockRestore();
});

beforeEach(() => {
  TestBed.configureTestingModule({ providers: specProviders() });
});

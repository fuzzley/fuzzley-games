import "@angular/compiler";
import { TestBed } from "@angular/core/testing";
import { setupTestBed } from "@analogjs/vitest-angular/setup-testbed";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { installDialogPolyfill } from "@fz/ui/testing";
import { configure } from "@testing-library/dom";
import { specProviders } from "./testing/spec_providers";

setupTestBed({
  zoneless: true,
});

// The overlays are native <dialog> elements, which jsdom parses but does not
// implement, and the boards run real Phaser, which must find what it needs
// before anything imports it.
installDialogPolyfill(window);
installHeadlessPhaser();

// Testing Library's `findBy*` and `waitFor` give up after 1 s, which a busy
// runner can take to render and settle a page. 3 s leaves a test with one
// such wait room to fail inside its 5 s, with what the page showed.
configure({ asyncUtilTimeout: 3000 });

beforeEach(() => {
  TestBed.configureTestingModule({ providers: specProviders() });
});

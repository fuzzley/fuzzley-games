import "@angular/compiler";
import "@testing-library/jest-dom/vitest";
import { TestBed, getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";
import { provideReportPicture } from "@fz/game-ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { installDialogPolyfill, provideMemoryStorage } from "@fz/ui/testing";
import { configure } from "@testing-library/dom";
import { pageTimeout } from "./testing/painted";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting(),
);

// jsdom has no modal dialogs, which @fz/ui's are.
installDialogPolyfill(window);

// Testing Library's `findBy*` and `waitFor` give up after 1 s, which a busy
// runner can take to fetch a chunk the page loads as it is first wanted,
// to render and settle a page, or to pack a bug report with gzip. 3 s
// leaves a test with one such wait room to fail inside its 5 s, with what
// the page showed.
configure({ asyncUtilTimeout: 3000 });

// jsdom can't encode a canvas as an image. A picture painted on one is a
// file of its type that names the canvas's size, as "600x600", so a spec
// can tell what size was painted. It is handed over on a later task, as a
// browser hands it, of the page's own timer, which a spec's fake timers
// leave running.
HTMLCanvasElement.prototype.toBlob = function toBlob(
  this: HTMLCanvasElement,
  callback: BlobCallback,
  type = "image/png",
): void {
  const size = `${String(this.width)}x${String(this.height)}`;
  pageTimeout(callback, 0, new Blob([size], { type }));
};

// Each test's app stores in a store of its own, so nothing it keeps leaks
// into the next, and takes its bug reports with no picture, which jsdom
// can't draw.
beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(), provideReportPicture()],
  });
});

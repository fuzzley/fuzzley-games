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

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

getTestBed().initTestEnvironment(
  BrowserTestingModule,
  platformBrowserTesting(),
);

// jsdom has no modal dialogs, which @fz/ui's are.
installDialogPolyfill(window);

// jsdom can't encode a canvas as an image. A picture painted on one is a
// file of its type that names the canvas's size, as "600x600", so a spec
// can tell what size was painted.
HTMLCanvasElement.prototype.toBlob = function toBlob(
  this: HTMLCanvasElement,
  callback: BlobCallback,
  type = "image/png",
): void {
  const size = `${String(this.width)}x${String(this.height)}`;
  setTimeout(callback, 0, new Blob([size], { type }));
};

// Each test's app stores in a store of its own, so nothing it keeps leaks
// into the next, and takes its bug reports with no picture, which jsdom
// can't draw.
beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(), provideReportPicture()],
  });
});

// Imported first so `@angular/compiler` loads before any module below
// triggers Angular's partial-compilation static initializers.
import { setupAngularTests } from "@fz/ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { pageTimeout } from "./testing/painted";
import { specProviders } from "./testing/providers";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

setupAngularTests({ providers: specProviders });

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

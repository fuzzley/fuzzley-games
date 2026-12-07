// Must come first so `@angular/compiler` loads before any Angular module.
import { provideMemoryStorage, setupAngularTests } from "@fz/ui/testing";
import { provideReportPicture } from "@fz/game-ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

// The page a wall game's shell runs in, as a game's setup gives it: modal
// dialogs, fonts ready at once, and a fresh store and report picture per test.
setupAngularTests({
  fonts: true,
  providers: () => [provideMemoryStorage(), provideReportPicture()],
});

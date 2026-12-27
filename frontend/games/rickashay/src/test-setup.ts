// `@fz/ui/testing` first so `@angular/compiler` loads before Angular's static
// initializers in anything imported below.
import { setupAngularTests } from "@fz/ui/testing";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

setupAngularTests({ fonts: true, providers: shellSpecProviders });

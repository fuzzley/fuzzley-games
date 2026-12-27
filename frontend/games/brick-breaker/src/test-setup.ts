// `@fz/ui/testing` must be imported first so `@angular/compiler` loads before
// any other module triggers Angular's static initializers.
import { setupAngularTests } from "@fz/ui/testing";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

setupAngularTests({ providers: shellSpecProviders });

// Must be imported first so `@angular/compiler` loads before any module that
// triggers Angular's static initializers.
import { setupAngularTests } from "@fz/ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { testProviders } from "./testing/test_providers";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

setupAngularTests({ providers: testProviders });

// `@fz/ui/testing` first so `@angular/compiler` loads before Angular's static
// initializers in anything imported below.
import { setupAngularTests } from "@fz/ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { testProviders } from "./testing/test_providers";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

setupAngularTests({ fonts: true, providers: testProviders });

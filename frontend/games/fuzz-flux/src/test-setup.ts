// First so @angular/compiler is registered before any @angular/* module loads.
import { setupAngularTests } from "@fz/ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { testProviders } from "./testing/test_providers";

// Before anything imports Phaser, so the scene's specs run it for real.
installHeadlessPhaser();

setupAngularTests({ providers: testProviders });

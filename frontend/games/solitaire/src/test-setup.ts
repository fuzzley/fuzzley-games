// Imported first so `@angular/compiler` loads before any module below
// triggers Angular's partial-compilation static initializers.
import { setupAngularTests } from "@fz/ui/testing";
import { installHeadlessPhaser } from "@fz/phaser/testing";
import { specProviders } from "./testing/spec_providers";

// Before anything imports Phaser, so the boards' specs run it for real.
installHeadlessPhaser();
setupAngularTests({ providers: specProviders });

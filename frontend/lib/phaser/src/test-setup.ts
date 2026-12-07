// Must come first so `@angular/compiler` loads before any Angular module.
import { setupAngularTests } from "@fz/ui/testing";
import { installHeadlessPhaser } from "./testing";

installHeadlessPhaser();
setupAngularTests({ dialogs: false });

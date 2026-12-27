// `@fz/ui/testing` must be imported first so `@angular/compiler` loads before
// any `@angular/*` module runs its static initializers.
import { setupAngularTests } from "@fz/ui/testing";
import { shellSpecProviders } from "@fz/game-ui/testing";

setupAngularTests({ providers: shellSpecProviders });

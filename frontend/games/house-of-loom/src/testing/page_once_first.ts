// Angular's first render of the whole page, done before a spec's tests. It
// takes up the page's components, so only a page's spec, in the `dom`
// project, may use it.

import type { EnvironmentProviders, Provider } from "@angular/core";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { FakeResizeObserver } from "@fz/phaser/testing";
import { paintRolesWhile } from "@fz/style/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render } from "@testing-library/angular";
import { AppComponent } from "../app/app.component";
import { ViewKitService } from "../app/play/view_kit.service";
import { STAGE_ROLES } from "../view/colors/palette";
import { MIDNIGHT_ROLES } from "./stage_roles";

/**
 * Renders the whole page once before the tests of the describe it is
 * called in, with the providers given, painted in a dark palette, the
 * view's parts arrived, and a fake ResizeObserver standing in for jsdom's
 * missing one, so the first test doesn't pay for Angular's first render
 * of every part of the page.
 */
export function renderPageOnceFirst(
  providers: readonly (Provider | EnvironmentProviders)[],
): void {
  renderOnceFirst(async () => {
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    try {
      await paintRolesWhile(STAGE_ROLES, MIDNIGHT_ROLES, async () => {
        const { fixture } = await render(AppComponent, {
          providers: [...providers],
        });
        await fixture.debugElement.injector.get(ViewKitService).arrived;
        await fixture.whenStable();
      });
    } finally {
      vi.unstubAllGlobals();
    }
  }, shellSpecProviders());
}

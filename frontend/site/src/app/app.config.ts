import { ViewportScroller } from "@angular/common";
import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from "@angular/core";
import {
  TitleStrategy,
  provideRouter,
  withComponentInputBinding,
  withInMemoryScrolling,
} from "@angular/router";
import { routes } from "./routes";
import { CanonicalLink } from "./service/canonical_link.service";
import { SiteTitleStrategy } from "./service/site_title.strategy";

/**
 * The app's providers.
 *
 * Change detection is zoneless, Angular's default, which works because every
 * component reads signals.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: "enabled",
        anchorScrolling: "enabled",
      }),
    ),
    { provide: TitleStrategy, useClass: SiteTitleStrategy },
    provideAppInitializer(() => {
      // Started before the first navigation, so it names the first page too.
      inject(CanonicalLink);
      // A heading a link jumps to stops a little below the window's top, as
      // the router's scrolling reads no CSS scroll margin.
      inject(ViewportScroller).setOffset([0, 16]);
    }),
  ],
};

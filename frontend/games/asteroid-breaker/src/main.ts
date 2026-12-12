import {
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { reloadOnStaleChunks } from "@fz/ui/stale_chunks";
import { THEME_COLOR_ROLE } from "@fz/ui/theme";
import { AppComponent } from "./app/app.component";
import { provideAsteroidBreakerBugReports } from "./app/bug_report/asteroid_breaker_bug_reports";
import { SavedGameService } from "./app/play/saved_game.service";
import { provideAsteroidBreakerHistory } from "./app/stats/history";
import "./app/styles/global.scss";

reloadOnStaleChunks();

// The browser's toolbar takes the page's color: on a phone the bar stands at
// the bottom, and the page runs to the top.
bootstrapApplication(AppComponent, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: THEME_COLOR_ROLE, useValue: "page" },
    // The settings drawer offers Report a bug, filed with the run's state.
    provideAsteroidBreakerBugReports(),
    // The settings drawer offers Clear history, which forgets the records.
    provideAsteroidBreakerHistory(),
    // Takes up the run a reload interrupted, before the board first shows.
    provideAppInitializer(() => {
      inject(SavedGameService);
    }),
  ],
}).catch((err: unknown) => {
  console.error(err);
});

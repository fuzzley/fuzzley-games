import {
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { reloadOnStaleChunks } from "@fz/ui/stale_chunks";
import { THEME_COLOR_ROLE } from "@fz/ui/theme";
import { AppComponent } from "./app/app.component";
import { provideFuzzSnoozeBugReports } from "./app/bug_report/fuzz_snooze_bug_reports";
import { SavedGameService } from "./app/play/saved_game.service";
import { provideFuzzSnoozeHistory } from "./app/stats/history";
import "./app/styles/global.scss";

reloadOnStaleChunks();

// The browser's toolbar takes the page's color: on a phone the bar stands at
// the bottom, and the page runs to the top.
bootstrapApplication(AppComponent, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: THEME_COLOR_ROLE, useValue: "page" },
    // The settings drawer offers Report a bug, filed with the settings and the
    // game on the board.
    provideFuzzSnoozeBugReports(),
    // The settings drawer offers Clear history, which forgets the records.
    provideFuzzSnoozeHistory(),
    // The game under way is taken up as the page loads.
    provideAppInitializer(() => {
      inject(SavedGameService);
    }),
  ],
}).catch((err: unknown) => {
  console.error(err);
});

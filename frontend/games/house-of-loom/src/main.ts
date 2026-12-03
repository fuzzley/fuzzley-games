import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { THEME_COLOR_ROLE } from "@fz/ui/theme";
import { AppComponent } from "./app/app.component";
import { provideHouseOfLoomBugReports } from "./app/bug_report/house_of_loom_bug_reports";
import { provideHouseOfLoomHistory } from "./app/play/history";
import "./app/styles/global.scss";

// The browser's toolbar takes the page's color: on a phone the bar stands at
// the bottom, and the page runs to the top.
bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    { provide: THEME_COLOR_ROLE, useValue: "page" },
    // The settings drawer offers Report a bug where a game provides this.
    provideHouseOfLoomBugReports(),
    // The settings drawer offers Clear history, which begins a new game.
    provideHouseOfLoomHistory(),
  ],
}).catch((err: unknown) => {
  console.error(err);
});

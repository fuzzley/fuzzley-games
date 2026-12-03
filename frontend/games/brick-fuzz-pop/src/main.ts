import {
  inject,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { AppComponent } from "./app/app.component";
import { provideBugReports } from "./app/bug_report/bug_report_source";
import { provideGame } from "./app/play/game.service";
import { SavedGameService } from "./app/play/saved_game.service";
import { provideHistory } from "./app/stats/history";
import "./app/styles/global.scss";

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    provideGame(),
    // The settings drawer offers Report a bug where a game provides this.
    provideBugReports(),
    // The settings drawer offers Clear history, which forgets the records.
    provideHistory(),
    // The saved game takes a kept run up as it is made, so it is made
    // as the app starts, before anything else asks for the game.
    provideAppInitializer(() => {
      inject(SavedGameService);
    }),
  ],
}).catch((err: unknown) => {
  console.error(err);
});

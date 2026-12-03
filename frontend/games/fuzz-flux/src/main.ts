import {
  inject,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { AppComponent } from "./app/app.component";
import { provideFuzzFluxBugReports } from "./app/bug_report/fuzz_flux_bug_reports";
import { SavedGameService } from "./app/play/saved_game.service";
import { provideFuzzFluxHistory } from "./app/stats/history";
import "./app/styles/global.scss";

bootstrapApplication(AppComponent, {
  providers: [
    provideZonelessChangeDetection(),
    // The settings drawer offers Report a bug where a game provides this.
    provideFuzzFluxBugReports(),
    // The settings drawer offers Clear history, which forgets the records.
    provideFuzzFluxHistory(),
    // The saved game takes the level kept up as it is made, so it is made
    // as the app starts, before anything else asks for the game.
    provideAppInitializer(() => {
      inject(SavedGameService);
    }),
  ],
}).catch((err: unknown) => {
  console.error(err);
});

import { bootstrapApplication } from "@angular/platform-browser";
import {
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from "@angular/core";
import { reloadOnStaleChunks } from "@fz/ui/stale_chunks";
import { THEME_COLOR_ROLE } from "@fz/ui/theme";
import { provideSolitaireReports } from "./bug_report/solitaire_report_source";
import { provideSolitaireHistory } from "./history/solitaire_history";
import { AppComponent } from "./app.component";
import { SavedGameService } from "./play/saved_game.service";
import { RecentGamesService } from "./browser/recent_games.service";
import { provideAppRouter } from "./routes";
import "./styles/global.scss";

reloadOnStaleChunks();

// The browser's toolbar takes the felt, which AppComponent sets, since a
// player may choose one apart from the palette.
//
// The saved game is restored before the first render, and the recent games
// start following the table from the first game dealt. Providing the reports
// lets Report a bug file the game on the table, and providing the history
// lets Clear history forget the recent games.
bootstrapApplication(AppComponent, {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppRouter(),
    { provide: THEME_COLOR_ROLE, useValue: null },
    provideSolitaireReports(),
    provideSolitaireHistory(),
    provideAppInitializer(() => {
      inject(SavedGameService);
      inject(RecentGamesService);
    }),
  ],
}).catch((err: unknown) => {
  console.error(err);
});

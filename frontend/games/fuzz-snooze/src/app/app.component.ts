import {
  Component,
  ElementRef,
  ViewContainerRef,
  computed,
  inject,
  inputBinding,
  signal,
  viewChild,
} from "@angular/core";
import { barCardOpening } from "@fz/game-ui/bar_card";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { HELP_FAILED_WORDS } from "@fz/game-ui/help_dialog";
import { followLessMotion } from "@fz/game-ui/motion";
import { PlayRoomDirective, refocusWhenUncovered } from "@fz/game-ui/play_room";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { BarComponent } from "./bar/bar.component";
import { AroundSkyComponent } from "./board/around_sky.component";
import { BoardComponent } from "./board/board.component";
import { LOAD_HELP } from "./help/load_help";
import { GameService } from "./play/game.service";
import { ResultComponent } from "./result/result.component";
import { SettingsComponent } from "./settings/settings.component";
import { SettingsService } from "./settings/settings.service";

/**
 * Shows the game: the bar, the board in the room the bar leaves it with what
 * stands around the sky, the live region that says what happens, the card
 * over an ended game, and the dialogs.
 *
 * How to play is a chunk of its own, loaded as the bar's menu or the card the
 * game starts from first asks for it, with both their buttons busy meanwhile
 * (`barCardOpening()`).
 *
 * The board takes the focus as a game begins, as the page loads or after a
 * new game, after the bar's Resume, and whenever the last dialog over it
 * closes, so the keys play at once. The game pauses whenever the player looks
 * away from the room it is played in (`[fzPlayRoom]`).
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    AroundSkyComponent,
    BarComponent,
    BoardComponent,
    BugReportDialogComponent,
    ConfirmDialogComponent,
    PlayRoomDirective,
    ResultComponent,
    SettingsComponent,
  ],
  host: {
    "[class.compact]": "viewport.isCompact()",
    "[attr.data-bar]": "viewport.barPlacement()",
  },
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.scss",
})
export class AppComponent {
  protected readonly viewport = inject(GameViewportService);
  protected readonly game = inject(GameService);
  private readonly store = inject(SettingsService);
  protected readonly settings = this.store.settings;
  private readonly board = viewChild.required(BoardComponent);
  private readonly bar = viewChild.required<
    BarComponent,
    ElementRef<HTMLElement>
  >(BarComponent, { read: ElementRef });
  private readonly helpHost = viewChild.required("helpHost", {
    read: ViewContainerRef,
  });

  protected readonly settingsOpen = signal(false);

  /**
   * Opens How to play, and asks the scene for its pictures only while it is
   * open, since the scene encodes them only as they are asked for.
   *
   * Moving on from the card's button while it loads drops the opening, as
   * leaving the bar does.
   */
  protected readonly help = barCardOpening(
    {
      load: inject(LOAD_HELP),
      failedWords: HELP_FAILED_WORDS,
      bindings: (open) => [
        inputBinding(
          "pictures",
          computed(() =>
            open() ? (this.board().pictures()?.() ?? null) : null,
          ),
        ),
        inputBinding("way", () => this.settings().way),
      ],
    },
    () => this.helpHost(),
    () => this.bar().nativeElement,
  );

  constructor() {
    followLessMotion(this.store.lessMotion);
    refocusWhenUncovered(this.board, this.game.runs);
  }

  /** Starts another game, as the ended one's card asks, its button's sound played. */
  protected tryAgain(): void {
    this.game.sounds.add("button");
    void this.game.newGame();
  }
}

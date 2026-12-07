import {
  Component,
  ElementRef,
  ViewContainerRef,
  computed,
  inject,
  inputBinding,
  linkedSignal,
  signal,
  viewChild,
} from "@angular/core";
import { LEVELS_INTRO } from "@fz/brick-wall/app/levels_intro";
import { ResultComponent, type RunEnd } from "@fz/brick-wall/app/result";
import { barCardOpening } from "@fz/game-ui/bar_card";
import { BugReportDialogComponent } from "@fz/game-ui/bug_report";
import { HELP_FAILED_WORDS } from "@fz/game-ui/help_dialog";
import { LevelsComponent, levelMarksOf } from "@fz/game-ui/levels";
import { PlayRoomDirective, refocusWhenUncovered } from "@fz/game-ui/play_room";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { MOST_STARS, starCount } from "../rules/run/stars";
import { BarComponent } from "./bar/bar.component";
import { BoardComponent } from "./board/board.component";
import { DebugService } from "./debug/debug.service";
import type { HelpPictures } from "./help/help.component";
import { GameService } from "./play/game.service";
import { SettingsComponent } from "./settings/settings.component";
import { ProgressService } from "./stats/progress.service";
import { StatsService } from "./stats/stats.service";
import { GAME_LEVELS, LOAD_HELP } from "./tokens";

/**
 * Shows the game: the bar, the board in the room the bar leaves it, the
 * live region that says what happens, the result card over an ended run,
 * the Levels dialog it and the bar offer, How to play and the settings the
 * bar opens (`<app-settings>`), the Report a bug dialog the settings open,
 * and the question before a run is thrown away, each wired to
 * `GameService`.
 * The bar's Nudges and Release steer the board's scene.
 *
 * How to play is a chunk of its own, loaded as it first opens
 * (`barCardOpening()`): the bar shows its button busy meanwhile, Escape, or
 * the focus, a press or a key outside the bar, drops the opening, and the
 * announcer says so if the load fails.
 *
 * The board takes the focus as a run begins, as the page loads, after a
 * dialog over it closes, and after the bar's Resume, so the keys steer at
 * once. The level in play pauses whenever the player looks away from the
 * room (`[fzPlayRoom]`), a flight in the air landing at once first as the
 * page is hidden.
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    BarComponent,
    BoardComponent,
    // In the main chunk, though few pages show it: loaded on demand, it
    // shares the shell's components, and Rolldown then splits the main
    // chunk into several that weigh more gzipped than the dialog does.
    BugReportDialogComponent,
    ConfirmDialogComponent,
    LevelsComponent,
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
  private readonly board = viewChild.required(BoardComponent);
  private readonly bar = viewChild.required<
    BarComponent,
    ElementRef<HTMLElement>
  >(BarComponent, { read: ElementRef });
  private readonly helpHost = viewChild.required("helpHost", {
    read: ViewContainerRef,
  });
  private readonly debug = inject(DebugService);
  private readonly stats = inject(StatsService);
  private readonly progress = inject(ProgressService);
  protected readonly levels = inject(GAME_LEVELS);

  protected readonly levelsOpen = signal(false);
  protected readonly settingsOpen = signal(false);

  /**
   * The last run's end, kept as the next run begins, so the result card
   * closes through its `open`, giving the focus back as a dialog closing
   * does, rather than leaving the page while it is open.
   */
  protected readonly lastEnd = linkedSignal<RunEnd | null, RunEnd | null>({
    source: this.game.runEnd,
    computation: (end, previous) => end ?? previous?.value ?? null,
  });

  /**
   * How to play's opening from the bar: loaded on demand, its pictures asked
   * of the scene only while it is open, as the scene encodes them only as
   * they are asked for.
   */
  protected readonly help = barCardOpening(
    {
      load: inject(LOAD_HELP),
      failedWords: HELP_FAILED_WORDS,
      bindings: (open) => [
        inputBinding(
          "pictures",
          computed((): HelpPictures | null => {
            const pictures = this.game.pictures();
            return open() && pictures !== null ? pictures() : null;
          }),
        ),
      ],
    },
    () => this.helpHost(),
    () => this.bar().nativeElement,
  );

  /** What the Levels dialog says under its heading: what choosing a level does. */
  protected readonly levelsIntro = LEVELS_INTRO;

  /** The most stars a level earns, as the Levels dialog counts them. */
  protected readonly mostStars = MOST_STARS;

  /**
   * How far each level has been played, as the Levels dialog shows it: its
   * stars and its best rally from the stats, once it is cleared, every
   * level open while the debug menu opens them.
   */
  protected readonly marks = computed(() =>
    levelMarksOf(
      this.levels,
      this.progress.cleared(),
      this.stats.stats().levels,
      ({ stars, rally }) => ({ stars: starCount(stars), best: rally }),
      this.debug.everyLevelOpen(),
    ),
  );

  constructor() {
    refocusWhenUncovered(this.board, this.game.runs);
  }

  /** Goes on with the paused level, as the bar's Resume asks, and hands the board the focus back from it. */
  protected resumeRun(): void {
    this.game.resume();
    this.board().focus();
  }

  /** Starts a new run at the level the last one started at, asking first if one is in progress. */
  protected newGame(): void {
    void this.game.newGame();
  }

  /** Starts a run at the level chosen, asking first if one is in progress, and closes the Levels dialog once it has. */
  protected async startAt(level: number): Promise<void> {
    if (await this.game.startAt(level)) this.levelsOpen.set(false);
  }

  /** Puts the result card away and opens the Levels dialog, as the card's Choose a level asks. */
  protected chooseLevel(): void {
    this.game.closeResult();
    this.levelsOpen.set(true);
  }
}

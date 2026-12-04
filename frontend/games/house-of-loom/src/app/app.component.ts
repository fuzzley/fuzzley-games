import {
  Component,
  ElementRef,
  ViewContainerRef,
  computed,
  inject,
  viewChild,
} from "@angular/core";
import { followLessMotion } from "@fz/game-ui/motion";
import { PlayRoomDirective } from "@fz/game-ui/play_room";
import { GameViewportService } from "@fz/game-ui/viewport";
import { AnnouncerComponent } from "@fz/ui/announcer";
import { ConfirmDialogComponent } from "@fz/ui/confirm";
import { looksOpening } from "./album/looks_opening";
import { BarComponent } from "./bar/bar.component";
import { LiftedComponent } from "./drag/lifted.component";
import { helpOpening } from "./help/help_opening";
import { houseOpening } from "./house/house_opening";
import { FeltClothDirective } from "./panel/felt_cloth.directive";
import { PanelComponent } from "./panel/panel.component";
import { pictureOpening } from "./picture/picture_opening";
import { GameService } from "./play/game.service";
import { SavedGameService } from "./play/saved_game.service";
import { SettingsService } from "./play/settings.service";
import { StagePaletteService } from "./play/stage_palette.service";
import { settingsOpening } from "./settings/settings_opening";
import {
  type OnFuzzball,
  ShelvesComponent,
  type TileAt,
} from "./shelves/shelves.component";
import { StageComponent } from "./stage/stage.component";
import { stageTapOf } from "./stage/stage_keys";
import { visitCardsOpening } from "./visit/visit_cards_opening";
import { welcomeOpening } from "./welcome/welcome_opening";

/**
 * Shows the game: the top panel, the stage and the shelves on the cloth
 * of the page, sewn in the thread of the fuzzball's dye, and the bar with
 * Liana's mark and the game's name, beside what the page holds from the
 * start, the live region that says what happens and the question asked
 * before something is lost. The stage's keys play
 * wherever the focus is in the room the game is played in. A tile's thing
 * dragged onto the fuzzball (C21) is put on where the stage says it lands,
 * its picture lifted over the page.
 *
 * How to play and the settings open as the bar asks, each a chunk of its
 * own loaded as it first opens (`helpOpening()`, `settingsOpening()`), the
 * settings' with the Report a bug dialog their drawer opens; the house card
 * as the player comes to it, a chunk of its own too (`houseOpening()`);
 * and the visits' cards, the front door's among them, a chunk of their
 * own loaded as the player first nears a visit (`visitCardsOpening()`).
 * Looks opens as the top panel asks, a chunk of its own loaded as it first
 * opens (`looksOpening()`), and Your picture as each picture is taken, a
 * chunk of its own loaded as the first is (`pictureOpening()`). Liana's
 * welcome is a chunk of its own too, loaded only for a game it waits on
 * (`welcomeOpening()`).
 * The page's stylesheets keep to Less motion, as the stage does
 * (`followLessMotion()`).
 */
@Component({
  selector: "app-root",
  imports: [
    AnnouncerComponent,
    BarComponent,
    ConfirmDialogComponent,
    FeltClothDirective,
    LiftedComponent,
    PanelComponent,
    PlayRoomDirective,
    ShelvesComponent,
    StageComponent,
  ],
  host: {
    "[class.compact]": "viewport.isCompact()",
    "[attr.data-bar]": "viewport.barPlacement()",
    "[style.--thread]": "felt()?.thread",
    "[style.--thread-felt]": "felt()?.threadFelt",
    "[style.--thread-tint]": "felt()?.threadTint",
    "[style.--padded]": "felt()?.padded",
    "[style.--padded-main]": "felt()?.paddedMain",
    "[style.--weave]": "felt()?.weave",
    "[style.--fz-wish-granted]": "wish()?.granted",
    "[style.--fz-wish-on-granted]": "wish()?.onGranted",
    "(keydown)": "pressKey($event)",
  },
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.scss",
})
export class AppComponent {
  protected readonly viewport = inject(GameViewportService);
  protected readonly settings = inject(SettingsService);
  protected readonly game = inject(GameService);
  private readonly room = viewChild.required<ElementRef<HTMLElement>>("room");
  private readonly stage = viewChild.required(StageComponent);
  private readonly bar = viewChild.required<
    BarComponent,
    ElementRef<HTMLElement>
  >(BarComponent, { read: ElementRef });
  private readonly panel = viewChild.required<
    PanelComponent,
    ElementRef<HTMLElement>
  >(PanelComponent, { read: ElementRef });
  private readonly helpHost = viewChild.required("helpHost", {
    read: ViewContainerRef,
  });
  private readonly settingsHost = viewChild.required("settingsHost", {
    read: ViewContainerRef,
  });
  private readonly houseHost = viewChild.required("houseHost", {
    read: ViewContainerRef,
  });
  private readonly visitsHost = viewChild.required("visitsHost", {
    read: ViewContainerRef,
  });
  private readonly looksHost = viewChild.required("looksHost", {
    read: ViewContainerRef,
  });
  private readonly pictureHost = viewChild.required("pictureHost", {
    read: ViewContainerRef,
  });
  private readonly welcomeHost = viewChild.required("welcomeHost", {
    read: ViewContainerRef,
  });

  /** How to play's opening, as the bar asks for it. */
  protected readonly help = helpOpening(
    () => this.helpHost(),
    () => this.bar().nativeElement,
  );

  /** Whether the house card is loading, as the player first comes to it, which shows House on the stage busy. */
  protected readonly houseLoading = houseOpening(
    () => this.houseHost(),
    () => this.stage().houseElement(),
  );

  /** Looks' opening, as the top panel asks for it. */
  protected readonly looks = looksOpening(
    () => this.looksHost(),
    () => this.panel().nativeElement,
  );

  /** The settings' opening, as the bar asks for them. */
  protected readonly settingsCard = settingsOpening(
    () => this.settingsHost(),
    () => this.bar().nativeElement,
  );

  /** The colors the felt is sewn and padded in, the thread following the fuzzball's dye, or null while the view's parts load. */
  protected readonly felt = inject(StagePaletteService).felt;

  /** The colors a granted wish's mark is drawn in wherever the page shows a visit's wishes, or null while the view's parts load. */
  protected readonly wish = inject(StagePaletteService).wish;

  /** Whether Hint is pressed, each tile showing its thing's styles, or null while no visit is in play, which leaves it off the bar. */
  protected readonly hints = computed(() =>
    this.game.game().visit === undefined ? null : this.settings.hints(),
  );

  constructor() {
    // The saved game takes the game kept up as it is made, so it is made
    // as the page starts, before anything asks for the game.
    inject(SavedGameService);
    followLessMotion(this.settings.lessMotion);
    visitCardsOpening(
      () => this.visitsHost(),
      () => this.bar().nativeElement,
    );
    pictureOpening(() => this.pictureHost());
    welcomeOpening(() => this.welcomeHost());
  }

  /** Places a tile of the shelves on the stage, which a thing put on flies from. */
  protected readonly tileAt: TileAt = (x, y) =>
    this.stage().fuzzballPointAt(x, y);

  /** Returns what says whether a tile of the shelves dragged to a point on the page lands on the fuzzball, the stage's place read once for a drag. */
  protected readonly onFuzzball: OnFuzzball = () =>
    this.stage().fuzzballLanding();

  /** Plays the tap a key pressed in the room plays on the stage, in place of what else the key would do. */
  protected pressKey(event: KeyboardEvent): void {
    const { target } = event;
    if (!(target instanceof Node && this.room().nativeElement.contains(target)))
      return;
    const tap = stageTapOf(event);
    if (tap === null) return;
    event.preventDefault();
    this.game.play(tap);
  }

  /** Hands the fuzzball the focus, as Dress up leaves the page with it, so the stage's keys play on. */
  protected focusFuzzball(): void {
    this.stage().focusFuzzball();
  }

  /** Opens How to play, as the bar asks, dropping the settings' opening while they load, so the two never open at once. */
  protected openHelp(): void {
    this.settingsCard.drop();
    void this.help.ask();
  }

  /** Opens the settings, as the bar asks, dropping How to play's opening while it loads, so the two never open at once. */
  protected openSettings(): void {
    this.help.drop();
    void this.settingsCard.ask();
  }

  /** Presses Hint, or lets it go, with the button's sound, and keeps it so. */
  protected toggleHints(): void {
    this.game.soundPress("button");
    this.settings.update({ hints: !this.settings.hints() });
  }

  /** Turns the sound on or off, with the button's sound, heard only as it turns on. */
  protected toggleSound(): void {
    this.settings.update({ sound: !this.settings.sound() });
    this.game.soundPress("button");
  }
}

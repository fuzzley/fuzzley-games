import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from "@angular/core";
import { RoomSheetDirective } from "@fz/game-ui/play_room";
import { NOW } from "@fz/game-ui/stopwatch";
import { GameViewportService } from "@fz/game-ui/viewport";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import type { Wishes } from "../../rules/judge/judged";
import { visiting } from "../../rules/game/act_visits";
import { lookWords } from "../../rules/look/look_words";
import { photoOf } from "../../rules/visits/requests";
import type { Visit } from "../../rules/visits/visit";
import { visitInPlay } from "../../rules/visits/visits";
import { risenWhenUncovered } from "../cover/page_cover";
import { DebugService } from "../debug/debug.service";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService, type PlayedAt } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { WishChipsComponent } from "../wishes/wish_chips.component";
import type { SheetSide, VisitPicture } from "./sheet";
import { sheetSide, shownHere } from "./sheet_place";
import { SheetTimers } from "./sheet_timers";
import { type VisitTold, visitTold } from "./visit_panel";

/** Describes the sheet a visit arrives with: the visit, and whether it has risen and not yet been put away. */
interface ArrivalSheet {
  readonly visit: Visit;
  readonly open: boolean;
}

/** Describes the sheet a visit arrives with as the page shows it: what the top panel tells of the visit too, which of its wishes are granted, its photo, and what describes the dialog. */
interface ShownArrival extends VisitTold {
  readonly open: boolean;
  readonly granted: Wishes<boolean>;
  readonly photo: VisitPicture | null;
  readonly describedBy: string;
}

/** Whether each wish is granted where the visit is no longer in play to judge: none. */
const NONE_GRANTED: Wishes<boolean> = [false, false, false];

const SAYS_ID = "visit-arrival-says";
const WISHES_ID = "visit-arrival-wishes";
const KEEPS_ID = "visit-arrival-keeps";

/**
 * Shows the sheet a visit arrives with, rising from the foot of the window as
 * its moment on the stage has it rise, sewn in the thread of the fuzzball's
 * fur: the line over its name, what it says beside the photo it brings, its
 * wishes as the look grants them, what it keeps beside a lock, and Start,
 * which puts the sheet away.
 *
 * It shows only while its visit is in play and the player is where it is
 * played, so one that rises while the house card is open waits for the
 * player to come back; and it rises only over a page left uncovered
 * (`risenWhenUncovered()`): one that comes due while a card the player
 * asked for, such as the settings, is open or on its way waits for it to
 * close.
 */
@Component({
  selector: "app-visit-arrival-sheet",
  imports: [
    DialogComponent,
    IconComponent,
    RoomSheetDirective,
    WishChipsComponent,
  ],
  templateUrl: "./visit_arrival_sheet.component.html",
  styleUrl: "./visit_arrival_sheet.component.scss",
})
export class VisitArrivalSheetComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly house = inject(HouseArtService);
  private readonly debug = inject(DebugService);
  private readonly viewport = inject(GameViewportService);
  private readonly now = inject(NOW);

  private readonly arrival = signal<ArrivalSheet | null>(null);
  private readonly timers = new SheetTimers();

  protected readonly saysId = SAYS_ID;
  protected readonly wishesId = WISHES_ID;
  protected readonly keepsId = KEEPS_ID;

  /** Where a sheet stands: in the middle on a screen held upright, at the end, beside the stage, on one on its side. */
  protected readonly side = computed<SheetSide>(() =>
    sheetSide(this.viewport.isPortrait()),
  );

  /** The house as it stands, which changes only as a room is decorated. */
  private readonly houseNow = computed(() => this.game.game().house);

  /** Whether the sheet is up: risen and not put away, while the player is where its visit is played, and the page was uncovered as it rose. */
  private readonly risen = risenWhenUncovered(() => {
    const sheet = this.arrival();
    return sheet?.open === true && shownHere(this.game.game(), sheet.visit);
  });

  /**
   * The photo the visit brings, the look on its backdrop as the stage shows
   * it at rest, with its words; drawn only while its sheet is up, so a tap
   * under it draws none, and null for none, or while its picture can't be
   * made.
   */
  private readonly photo = computed<VisitPicture | null>(() => {
    const sheet = this.arrival();
    const photo =
      sheet !== null && this.risen() ? photoOf(sheet.visit) : undefined;
    const kit = this.views.kit();
    if (photo === undefined || kit === null) return null;
    const picture = kit.HOUSE_CARD.dressed(
      photo,
      this.houseNow(),
      this.palettes.paletteOf(kit)(),
      this.debug.feelOr(kit.FEEL),
      this.house.art() ?? undefined,
    );
    return picture === null ? null : { picture, words: lookWords(photo) };
  });

  /** The sheet a visit arrives with, as the page shows it, or null before a visit first arrives. */
  protected readonly shownArrival = computed<ShownArrival | null>(() => {
    const sheet = this.arrival();
    if (sheet === null) return null;
    const game = this.game.game();
    const { visit } = sheet;
    const here = shownHere(game, visit);
    const judged = here ? visiting(game)?.judged : undefined;
    const told = visitTold(visit);
    return {
      ...told,
      open: this.risen(),
      granted: judged?.granted ?? NONE_GRANTED,
      photo: this.photo(),
      describedBy: [
        SAYS_ID,
        WISHES_ID,
        ...(told.keeps === null ? [] : [KEEPS_ID]),
      ].join(" "),
    };
  });

  constructor() {
    effect(() => {
      const played = this.game.lastPlayed();
      untracked(() => {
        this.answer(played);
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.timers.clear();
    });
  }

  /** Puts the sheet a visit arrives with away, as Start or Esc asks. */
  protected start(): void {
    this.arrival.update((sheet) => sheet && { ...sheet, open: false });
  }

  /**
   * Answers a tap played: a visit begun has its sheet rise as its moment
   * has the card rise, at once where it plays none; a visit judged, whose
   * result takes its place, and a game taken up have none.
   */
  private answer(played: PlayedAt | null): void {
    if (played === null || played.change.kind === "judged") {
      this.timers.clear();
      this.arrival.set(null);
      return;
    }
    if (played.change.kind !== "begin") return;
    const visit = visitInPlay(this.game.game())?.data;
    if (visit === undefined) return;
    this.timers.clear();
    this.arrival.set({ visit, open: false });
    const risesMs = played.moment?.card?.fromMs ?? 0;
    this.timers.after(played.atMs + risesMs - this.now(), () => {
      this.arrival.set({ visit, open: true });
    });
  }
}

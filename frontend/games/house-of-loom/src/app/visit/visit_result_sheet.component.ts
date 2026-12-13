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
import { cssHex } from "@fz/phaser/color";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent, type IconName } from "@fz/ui/icon";
import type { Judged, Wishes } from "../../rules/judge/judged";
import { tileOf } from "../../rules/visits/gifts";
import type { VisitGift } from "../../rules/visits/progress";
import { type Gift, keyOf } from "../../rules/visits/visit";
import { type VisitEntry, nextOf, visitEntry } from "../../rules/visits/visits";
import {
  type ResultAction,
  resultLine,
  thanksOf,
} from "../../view/words/result_words";
import { risenWhenUncovered } from "../cover/page_cover";
import { TilePicturesService } from "../pictures/tile_pictures.service";
import { GameService, type PlayedAt } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import type { ChipWish } from "../wishes/chip_wish";
import { WishChipsComponent } from "../wishes/wish_chips.component";
import { type ResultButton, resultButtons } from "./result_buttons";
import type { SheetSide } from "./sheet";
import { sheetSide, shownHere } from "./sheet_place";
import { SheetTimers } from "./sheet_timers";

/** Describes a star of the result as it shows: lit, or not yet. */
interface ShownStar {
  readonly lit: boolean;
  readonly icon: IconName;
}

/** Describes the gift as the result shows it: its picture, Liana's mark in its corner, its label ("New: ..." or "Yours: ..."), and the thanks said over it. */
interface ShownGift {
  readonly picture: string;
  readonly mark: string;
  readonly label: string;
  readonly thanks: string;
}

/** Describes the sheet a visit's Done brings: the visit judged, its gift, whether it has risen and not been put away, how many of its stars are lit, and whether its gift has come off the loom. */
interface ResultSheet {
  readonly entry: VisitEntry;
  readonly judged: Judged;
  readonly gift: VisitGift | undefined;
  readonly open: boolean;
  readonly lit: number;
  readonly giftShown: boolean;
}

/** Describes the sheet a visit's Done brings as the page shows it. */
interface ShownResult {
  readonly open: boolean;
  readonly line: string;
  readonly title: string;
  readonly stars: readonly ShownStar[];
  readonly wishes: Wishes<ChipWish>;
  readonly granted: Wishes<boolean>;
  readonly hint: string | null;
  readonly gift: ShownGift | null;
  readonly describedBy: string;
  readonly buttons: readonly ResultButton[];
}

const LINE_ID = "visit-result-line";
const HINT_ID = "visit-result-hint";
const GIFT_ID = "visit-result-gift";

/**
 * Shows the sheet a visit's Done brings, rising as Done's moment has its
 * card rise: the visit's line over the title its stars give, each star lit
 * as its sound plays, its wishes as judged, a hint at a secret wish not
 * granted, and the gift a first star weaves, once it is off the loom, drawn
 * as its shelf tile with Liana's face in its corner and `thanksOf()` under
 * it (decisions 46 and 50).
 *
 * A gift that shows once the sheet is already open, as it comes off the
 * loom or as its picture is drawn, is announced through the sheet's live
 * region; one shown as the sheet opens is part of the dialog's description
 * instead.
 *
 * It rises only over a page left uncovered (`risenWhenUncovered()`): one
 * that comes due while a card the player asked for, such as the settings,
 * is open or on its way waits for it to close.
 *
 * Its buttons are `resultButtons()`'. Next request or Next guest begins
 * the next visit, a guest in the guest room stripped for it; Keep dressing
 * or Keep decorating, and Esc, put the sheet away with the visit still in
 * play; Choose a request or Choose a guest goes to the front door.
 */
@Component({
  selector: "app-visit-result-sheet",
  imports: [
    AnnouncerComponent,
    DialogComponent,
    IconComponent,
    RoomSheetDirective,
    WishChipsComponent,
  ],
  templateUrl: "./visit_result_sheet.component.html",
  styleUrl: "./visit_result_sheet.component.scss",
  host: { "[style.--gift-stitch]": "giftStitch()" },
})
export class VisitResultSheetComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly tiles = inject(TilePicturesService);
  private readonly viewport = inject(GameViewportService);
  private readonly announcer = inject(AnnouncerService);
  private readonly now = inject(NOW);

  private readonly result = signal<ResultSheet | null>(null);
  private readonly timers = new SheetTimers();

  protected readonly lineId = LINE_ID;
  protected readonly hintId = HINT_ID;
  protected readonly giftId = GIFT_ID;

  /** The thread the gift is sewn in, Liana's berry's, as the house card's, or none while the view's parts load. */
  protected readonly giftStitch = computed(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    return cssHex(kit.HOUSE_CARD.thread(this.palettes.paletteOf(kit)()).stitch);
  });

  /** Where the sheet stands, beside the stage on a screen on its side. */
  protected readonly side = computed<SheetSide>(() =>
    sheetSide(this.viewport.isPortrait()),
  );

  /** Whether the sheet is up: risen and not put away, while the player is where its visit is played, and the page was uncovered as it rose. */
  private readonly risen = risenWhenUncovered(() => {
    const result = this.result();
    return (
      result?.open === true && shownHere(this.game.game(), result.entry.data)
    );
  });

  /** The gift as the sheet shows it, once it is off the loom, drawn only while the sheet is up, or null where it shows none or its picture can't be made. */
  private readonly gift = computed<ShownGift | null>(() => {
    const result = this.result();
    if (result?.gift === undefined || !this.risen() || !result.giftShown) {
      return null;
    }
    const kit = this.views.kit();
    if (kit === null) return null;
    const palette = this.palettes.paletteOf(kit)();
    const picture = this.pictureOf(result.gift.gift);
    if (picture === undefined) return null;
    return {
      picture,
      mark: kit.LIANA_GLAD[palette.mode],
      label: giftLabel(result.gift),
      thanks: thanksOf(result.entry.data, result.judged.granted.every(Boolean)),
    };
  });

  /** Returns a gift's picture as its shelf tile shows it, or undefined while it is drawn, which asks for any drawings it needs. */
  private pictureOf(gift: Gift): string | undefined {
    return gift.kind === "room"
      ? this.tiles.roomPictureOf(gift.id)
      : this.tiles.pictureOf(tileOf(gift));
  }

  /** The sheet as the page shows it, or null before a visit is first done. */
  protected readonly shown = computed<ShownResult | null>(() => {
    const result = this.result();
    if (result === null) return null;
    const { entry, judged } = result;
    const hint = hintOf(entry.data.wishes, judged.granted);
    const gift = this.gift();
    return {
      open: this.risen(),
      line: resultLine(entry.data),
      title: titleOf(judged.stars, judged.granted.length),
      stars: judged.granted.map((_, at) => ({
        lit: at < result.lit,
        icon: at < result.lit ? "star" : "star-outline",
      })),
      wishes: entry.data.wishes,
      granted: judged.granted,
      hint,
      gift,
      describedBy: [
        LINE_ID,
        ...(hint === null ? [] : [HINT_ID]),
        ...(gift === null ? [] : [GIFT_ID]),
      ].join(" "),
      buttons: resultButtons(
        entry.data,
        judged.stars,
        nextOf(entry) !== undefined,
      ),
    };
  });

  constructor() {
    effect(() => {
      const played = this.game.lastPlayed();
      untracked(() => {
        this.answer(played);
      });
    });
    // Whether the sheet is open with no gift: one shown next is said, where
    // one shown as the sheet opens is in the description read with it.
    let openBare = false;
    effect(() => {
      const shown = this.shown();
      const open = shown?.open === true;
      const gift = shown?.gift ?? null;
      if (open && gift !== null && openBare) {
        untracked(() => {
          this.announcer.say(`${gift.label}. ${gift.thanks}`);
        });
      }
      openBare = open && gift === null;
    });
    inject(DestroyRef).onDestroy(() => {
      this.timers.clear();
    });
  }

  /** Does what a button pressed asks: puts the sheet away, and begins the next visit or goes to the front door, where it asks. */
  protected press(action: ResultAction): void {
    this.putAway();
    switch (action) {
      case "next":
        this.game.play({ kind: "next" });
        return;
      case "choose":
        this.game.play({ kind: "frontDoor" });
        return;
      case "keep":
        return;
    }
  }

  /** Puts the sheet away, the visit still in play, as Keep dressing, Keep decorating and Esc do. */
  protected putAway(): void {
    this.timers.clear();
    this.result.update((result) => result && { ...result, open: false });
  }

  /**
   * Answers a tap played: a visit done has its sheet rise as its moment has
   * the card rise, each star lit as its sound plays and its gift shown as
   * it comes off the loom, all at once where it plays none; a visit begun
   * and a game taken up have none.
   */
  private answer(played: PlayedAt | null): void {
    if (played === null) {
      this.timers.clear();
      this.result.set(null);
      return;
    }
    const { change, moment, atMs } = played;
    if (change.kind === "begin") {
      this.timers.clear();
      this.result.set(null);
      return;
    }
    if (change.kind !== "judged") return;
    this.timers.clear();
    const entry = visitEntry(keyOf(change.visit));
    if (entry === undefined) return;
    const card = moment?.card;
    const sinceMs = this.now() - atMs;
    const { stars } = change.judged;
    const risesWithGift =
      card === undefined ||
      (card.giftMs !== undefined &&
        card.giftMs <= Math.max(card.fromMs, sinceMs));
    this.result.set({
      entry,
      judged: change.judged,
      gift: change.gift,
      open: false,
      lit: card === undefined ? stars : 0,
      giftShown: risesWithGift,
    });
    const update = (part: Partial<ResultSheet>): void => {
      this.result.update((result) => result && { ...result, ...part });
    };
    this.timers.after((card?.fromMs ?? 0) - sinceMs, () => {
      update({ open: true });
    });
    for (const [index, litMs] of (card?.litMs ?? []).entries()) {
      this.timers.after(litMs - sinceMs, () => {
        update({ lit: index + 1 });
      });
    }
    if (card?.giftMs !== undefined && !risesWithGift) {
      this.timers.after(card.giftMs - sinceMs, () => {
        update({ giftShown: true });
      });
    }
  }
}

/** Returns a gift's heading read as "New: Monocle" or "Yours: Monocle". */
function giftLabel(gift: VisitGift): string {
  return `${gift.isNew ? "New" : "Yours"}: ${gift.gift.name}`;
}

/** Returns the hint at the first secret wish not granted, or null where none is. */
function hintOf(
  wishes: Wishes<ChipWish>,
  granted: Wishes<boolean>,
): string | null {
  const untold = wishes.find(
    (wish, at) => wish.secret === true && !granted[at],
  );
  return untold?.secret === true ? `A hint: "${untold.hint}"` : null;
}

/** Returns a result's title by how many of its wishes are granted. */
function titleOf(granted: number, wishes: number): string {
  if (granted === 0) return "No wishes granted";
  if (granted === wishes) return `${String(granted)} wishes granted!`;
  return `${String(granted)} ${granted === 1 ? "wish" : "wishes"} granted`;
}

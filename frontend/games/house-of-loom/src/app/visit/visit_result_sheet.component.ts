import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from "@angular/core";
import type { Judged, Wishes } from "../../rules/judge/judged";
import type { VisitGift } from "../../rules/visits/visit_result";
import type { ChipWish } from "../wishes/chip_wish";
import type { CardButton } from "./card_button";
import {
  type ResultGift,
  VisitResultComponent,
} from "./visit_result.component";
import type { SheetSide } from "./sheet";
import { RoomSheetDirective } from "@fz/game-ui/play_room";
import { GameViewportService } from "@fz/game-ui/viewport";
import { NOW } from "@fz/game-ui/stopwatch";
import { cssHex } from "@fz/phaser/color";
import { tileOf } from "../../rules/visits/gifts";
import { type Gift, keyOf } from "../../rules/visits/visit";
import { type VisitEntry, nextOf, visitEntry } from "../../rules/visits/visits";
import {
  type ResultAction,
  resultLine,
  thanksOf,
} from "../../view/words/result_words";
import { TilePicturesService } from "../pictures/tile_pictures.service";
import { GameService, type PlayedAt } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { resultButtons } from "./result_buttons";
import { sheetSide, shownHere } from "./sheet_place";
import { SheetTimers } from "./sheet_timers";

/** Describes the sheet a visit's Done brings: the visit judged, its gift, whether it has risen and not been put away, how many of its stars are lit, and whether its gift has come off the loom. */
interface ResultSheet {
  readonly entry: VisitEntry;
  readonly judged: Judged;
  readonly gift: VisitGift<Gift> | undefined;
  readonly open: boolean;
  readonly lit: number;
  readonly giftShown: boolean;
}

/** Describes the sheet a visit's Done brings as the page shows it. */
interface ShownResult {
  readonly open: boolean;
  readonly line: string;
  readonly wishes: Wishes<ChipWish>;
  readonly granted: Wishes<boolean>;
  readonly lit: number;
  readonly gift: ResultGift | null;
  readonly buttons: readonly CardButton<ResultAction>[];
}

/**
 * Shows the sheet a visit's Done brings (`<app-visit-result>`), rising as
 * Done's moment has its card rise: the visit's line over the title its
 * stars give, each star lit as its sound plays, its wishes as judged, and
 * the gift a first star weaves, once it is off the loom, drawn as its
 * shelf tile, with Liana's face in its corner and `thanksOf()` under it
 * (decisions 46 and 50).
 *
 * Its buttons are `resultButtons()`'. Next request or Next guest begins
 * the next visit, a guest in the guest room stripped for it; Keep dressing
 * or Keep decorating, and Esc, put the sheet away with the visit still in
 * play; Choose a request or Choose a guest goes to the front door.
 */
@Component({
  selector: "app-visit-result-sheet",
  imports: [RoomSheetDirective, VisitResultComponent],
  templateUrl: "./visit_result_sheet.component.html",
  styleUrl: "./visit_sheet.scss",
  host: { "[style.--gift-stitch]": "giftStitch()" },
})
export class VisitResultSheetComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly tiles = inject(TilePicturesService);
  private readonly viewport = inject(GameViewportService);
  private readonly now = inject(NOW);

  private readonly result = signal<ResultSheet | null>(null);
  private readonly timers = new SheetTimers();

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

  /** The gift as the sheet shows it, once it is off the loom, drawn only while the sheet is up, or null where it shows none or its picture can't be made. */
  private readonly gift = computed<ResultGift | null>(() => {
    const result = this.result();
    if (result?.gift === undefined || !result.open || !result.giftShown) {
      return null;
    }
    const kit = this.views.kit();
    if (kit === null) return null;
    const palette = this.palettes.paletteOf(kit)();
    const { gift, isNew } = result.gift;
    const picture = this.pictureOf(gift);
    if (picture === undefined) return null;
    return {
      picture,
      mark: kit.LIANA_GLAD[palette.mode],
      name: gift.name,
      isNew,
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
    return {
      open: result.open && shownHere(this.game.game(), entry.data),
      line: resultLine(entry.data),
      wishes: entry.data.wishes,
      granted: judged.granted,
      lit: result.lit,
      gift: this.gift(),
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
    this.result.set({
      entry,
      judged: change.judged,
      gift: change.gift,
      open: false,
      lit: card === undefined ? stars : 0,
      giftShown: card === undefined,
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
    if (card?.giftMs !== undefined) {
      this.timers.after(card.giftMs - sinceMs, () => {
        update({ giftShown: true });
      });
    }
  }
}

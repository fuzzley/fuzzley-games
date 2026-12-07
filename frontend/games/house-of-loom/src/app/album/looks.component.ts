import {
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
  viewChildren,
} from "@angular/core";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { type ConfirmRequest, ConfirmService } from "@fz/ui/confirm";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import type { Tap } from "../../rules/game/act";
import type { Change } from "../../rules/game/change";
import { ALBUM_MOST, newestFirst } from "../../rules/look/album";
import type { Look } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { DebugService } from "../debug/debug.service";
import { HouseArtService } from "../pictures/house_art.service";
import { GameService } from "../play/game.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";

/** A picture of nothing, which a look kept shows while the view's parts, or the house's drawings a look in a room needs, load. */
const NOTHING_SHOWN = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>',
)}`;

/** What Looks asks before a look is deleted. */
const DELETE_QUESTION: ConfirmRequest = {
  title: "Delete this look?",
  message: "You can't get it back.",
  confirmLabel: "Delete",
  tone: "danger",
};

/** What Looks says as a look is put on. */
const WORN_WORDS = "Look on.";

/** What Looks shows and says where the album is full. */
const FULL_WORDS = "No room for another look. Delete a look first.";

/** Describes how the album's pictures are drawn: a look's, as an image's address, or null while the house's drawings it needs load, and those drawn so far of the looks the album keeps, by the look each shows. */
interface Drawing {
  readonly draw: (look: Look) => string | null;
  readonly drawn: Map<Look, string>;
}

/** Describes a look as Looks shows it: its place in the album, its picture, its words, and the id of its picture, which describes its Delete. */
interface ShownLook {
  readonly at: number;
  readonly picture: string;
  readonly words: string;
  readonly pictureId: string;
}

/**
 * Shows Looks (decision 18), sewn in the thread of the fuzzball's dye:
 * "5 of 24 kept", Keep this look, which keeps the look shown, and the looks
 * kept, newest first, each a picture of the fuzzball at rest as it was
 * dressed (C15), which puts it on again and closes Looks, and each with its
 * Delete.
 *
 * A look's picture is drawn the first time Looks shows it, and again only
 * as the palette, the house or the feel changes, a look in a room once the
 * house's drawings have arrived, which Looks asks for where one needs them.
 * Until the view's parts arrive, every look kept shows a picture of
 * nothing, so the count and a keep read the album all the same.
 */
@Component({
  selector: "app-looks",
  imports: [AnnouncerComponent, DialogComponent, IconComponent],
  templateUrl: "./looks.component.html",
  styleUrl: "./looks.component.scss",
})
export class LooksComponent {
  private readonly game = inject(GameService);
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly houseArt = inject(HouseArtService);
  private readonly debug = inject(DebugService);
  private readonly announcer = inject(AnnouncerService);
  private readonly confirm = inject(ConfirmService);
  private readonly injector = inject(Injector);

  private readonly keepButton =
    viewChild.required<ElementRef<HTMLElement>>("keepButton");
  private readonly wearButtons =
    viewChildren<ElementRef<HTMLElement>>("wearButton");

  /** Whether Looks is showing. */
  readonly open = input.required<boolean>();

  /** Emitted when Looks asks to close, or once a look kept is put on. */
  readonly closed = output();

  protected readonly countId = "looks-count";

  /** The looks kept, oldest first, the same value until one is kept or deleted. */
  private readonly album = computed(() => this.game.game().album);

  /** The house as it stands, which a look kept in a room shows, the same value until a room changes. */
  private readonly house = computed(() => this.game.game().house);

  /** How the looks' pictures are drawn in the palette in use, with nothing drawn yet, or null while the view's parts load. */
  private readonly drawing = computed<Drawing | null>(() => {
    const kit = this.views.kit();
    if (kit === null) return null;
    const palette = this.palettes.paletteOf(kit)();
    const house = this.house();
    const art = this.houseArt.art() ?? undefined;
    const feel = this.debug.feelOr(kit.FEEL);
    return {
      draw: (look) => kit.lookImageOf(look, house, palette, feel, art),
      drawn: new Map(),
    };
  });

  /** The looks kept as Looks shows them, newest first, while Looks is open. */
  protected readonly shown = computed<readonly ShownLook[]>(() => {
    if (!this.open()) return [];
    const drawing = this.drawing();
    const album = this.album();
    if (drawing !== null) forgetDeleted(drawing.drawn, album);
    return newestFirst(album).map(({ look, at }) => ({
      at,
      picture: drawing === null ? NOTHING_SHOWN : this.pictureOf(look, drawing),
      words: lookWords(look),
      pictureId: `looks-look-${String(at)}`,
    }));
  });

  /** How many looks the album keeps of the most it may, as it says over its heading. */
  protected readonly count = computed(
    () => `${ofMost(this.album().length)} kept`,
  );

  /** What Looks shows of a keep the game refused, or null, reset whenever Looks closes, reopens, or its looks change. */
  protected readonly notice = linkedSignal<readonly ShownLook[], string | null>(
    {
      source: this.shown,
      computation: () => null,
    },
  );

  /** Keeps the look shown in the album, or shows and says there is no room where the album is full. */
  protected keepShown(): void {
    const change = this.playChange({ kind: "keep" });
    if (change === null) return;
    if (change.kind === "kept") {
      this.announcer.say(`Look kept. ${ofMost(this.album().length)}.`);
      return;
    }
    this.notice.set(FULL_WORDS);
    this.announcer.say(FULL_WORDS);
  }

  /** Puts a look kept on again, closes Looks, and says so once the modal has closed. */
  protected wearLook(kept: ShownLook): void {
    if (this.playChange({ kind: "wearKept", at: kept.at }) === null) return;
    this.closed.emit();
    afterNextRender(
      () => {
        this.announcer.say(WORN_WORDS);
      },
      { injector: this.injector },
    );
  }

  /**
   * Asks the player whether to delete a look, at its place among those
   * shown, and on a yes deletes it, then moves focus to the look shown in
   * its place and says the new count once the confirmation has closed.
   */
  protected deleteLook(kept: ShownLook, shownAt: number): void {
    void this.confirm.ask(DELETE_QUESTION).then((yes) => {
      if (!yes) return;
      if (this.playChange({ kind: "deleteKept", at: kept.at }) === null) return;
      const count = this.album().length;
      afterNextRender(
        () => {
          this.focusShownAt(shownAt);
          this.announcer.say(`Look deleted. ${ofMost(count)} kept.`);
        },
        { injector: this.injector },
      );
    });
  }

  /** Plays a tap through the game and returns its change, or null where the game ignored it. */
  private playChange(tap: Tap): Change | null {
    const previous = this.game.lastPlayed();
    this.game.play(tap);
    const played = this.game.lastPlayed();
    return played !== null && played !== previous ? played.change : null;
  }

  /** Returns a look's picture, drawn once, or a picture of nothing while the house's drawings it needs load, which it asks for. */
  private pictureOf(look: Look, { draw, drawn }: Drawing): string {
    const kept = drawn.get(look);
    if (kept !== undefined) return kept;
    const picture = draw(look);
    if (picture === null) {
      this.houseArt.need();
      return NOTHING_SHOWN;
    }
    drawn.set(look, picture);
    return picture;
  }

  /**
   * Puts the focus on the look shown at a place, or the last one where
   * fewer are shown now, or on Keep this look where none is, so it never
   * falls off a look deleted.
   */
  private focusShownAt(shownAt: number): void {
    const looks = this.wearButtons();
    const look = looks[Math.min(shownAt, looks.length - 1)];
    (look ?? this.keepButton()).nativeElement.focus();
  }
}

/** Returns how many looks the album keeps of the most it may, such as "5 of 24". */
function ofMost(count: number): string {
  return `${String(count)} of ${String(ALBUM_MOST)}`;
}

/** Lets go of the pictures drawn of looks the album keeps no more, so a look deleted holds on to no picture. */
function forgetDeleted(drawn: Map<Look, string>, album: readonly Look[]): void {
  for (const look of drawn.keys()) {
    if (!album.includes(look)) drawn.delete(look);
  }
}

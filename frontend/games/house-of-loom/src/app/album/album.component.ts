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
import { type KeptLook, newestFirst } from "../../rules/look/kept_looks";

/** Describes a look kept, as the album is handed it: its picture and what it shows. */
export interface AlbumLook {
  /** The link its picture shows from, such as a data URL of a canvas the game painted it on. */
  readonly picture: string;
  /** What it shows, which its picture's alt says, such as "A violet fuzzball, wearing: crown." */
  readonly words: string;
}

/** What the album asks before a look is deleted. */
const DELETE_QUESTION: ConfirmRequest = {
  title: "Delete this look?",
  message: "You can't get it back.",
  confirmLabel: "Delete",
  tone: "danger",
};

/** What the album says as a look is put on. */
const WORN_WORDS = "Look on.";

/** What the album shows and says where the game refuses to keep a look. */
const FULL_WORDS = "No room for another look. Delete a look first.";

/** Describes a look as the album shows it: the look, its place, and the id of its picture, which describes its Delete. */
interface ShownLook extends KeptLook<AlbumLook> {
  readonly pictureId: string;
}

/** Tells one album's count apart from another's on the same page. */
let nextAlbum = 0;

/**
 * Shows the game's album: Keep this look, then the looks kept,
 * newest first, each as its picture, under how many it keeps of the most
 * it may.
 *
 * Keep this look asks the game to keep the look it shows through `keep`,
 * on every press, for the game to keep it or refuse as its rules do. A
 * look's picture asks for it to be put on through `wear`, and its Delete,
 * once the player says yes to `ConfirmService.ask()`, for it to be deleted
 * through `delete`, each with the look's place in the album, oldest first,
 * as `deleteLook()` takes it.
 *
 * The game changes `looks` in its handler of `keep` and of `delete`,
 * before the handler returns, and closes the album in its handler of
 * `wear`. The album reads what the game did from the next render, and
 * then says it through the announcer, and shows a keep refused, which it
 * takes for a full album, the one reason `keepLook()` refuses.
 *
 * The game puts one `<fz-confirm-dialog />` in its root template, which
 * asks over the album.
 */
@Component({
  selector: "app-album",
  imports: [AnnouncerComponent, DialogComponent, IconComponent],
  templateUrl: "./album.component.html",
  styleUrl: "./album.component.scss",
})
export class AlbumComponent {
  /** Whether the album is showing. */
  readonly open = input.required<boolean>();

  /** The album's heading, which names it too, in the game's words, such as "Looks". */
  readonly heading = input.required<string>();

  /** The looks kept, oldest first, as `keepLook()` keeps them. */
  readonly looks = input.required<readonly AlbumLook[]>();

  /** The most looks the album keeps, as `keepLook()` is handed it. */
  readonly most = input.required<number>();

  /** Emitted as Keep this look is pressed. */
  readonly keep = output();

  /** Emitted with a look's place as its picture is pressed, for the game to put it on. */
  readonly wear = output<number>();

  /** Emitted with a look's place once the player has said to delete it. */
  readonly delete = output<number>();

  /** Emitted when the album asks to close. */
  readonly closed = output();

  private readonly announcer = inject(AnnouncerService);
  private readonly confirm = inject(ConfirmService);
  private readonly injector = inject(Injector);

  private readonly keepButton =
    viewChild.required<ElementRef<HTMLElement>>("keepButton");
  private readonly wearButtons =
    viewChildren<ElementRef<HTMLElement>>("wearButton");

  private readonly albumId = `album-${String(nextAlbum++)}`;

  protected readonly countId = `${this.albumId}-count`;

  /** The looks as the album shows them, newest first, each with its place. */
  protected readonly shown = computed<readonly ShownLook[]>(() =>
    newestFirst(this.looks()).map((kept) => ({
      ...kept,
      pictureId: `${this.albumId}-look-${String(kept.at)}`,
    })),
  );

  /** How many looks the album keeps of the most it may, as it says over its heading. */
  protected readonly count = computed(
    () => `${ofMost(this.looks().length, this.most())} kept`,
  );

  /** What the album shows of a keep the game refused, or null, from when its looks last changed. */
  protected readonly notice = linkedSignal<readonly AlbumLook[], string | null>(
    { source: this.looks, computation: () => null },
  );

  /** Asks to keep the look shown, then says whether the game kept it, and shows a refusal. */
  protected keepShown(): void {
    const before = this.looks().length;
    this.keep.emit();
    this.onceHandled(() => {
      const count = this.looks().length;
      if (count > before) {
        this.announcer.say(`Look kept. ${ofMost(count, this.most())}.`);
        return;
      }
      this.notice.set(FULL_WORDS);
      this.announcer.say(FULL_WORDS);
    });
  }

  /** Asks to put a look on, then says so. */
  protected wearLook(kept: ShownLook): void {
    this.wear.emit(kept.at);
    this.onceHandled(() => {
      this.announcer.say(WORN_WORDS);
    });
  }

  /**
   * Asks the player whether to delete a look, at its place among those
   * shown, and on a yes asks the game to, then, once the game has, says so
   * and puts the focus on the look shown in its place.
   */
  protected deleteLook(kept: ShownLook, shownAt: number): void {
    void this.confirm.ask(DELETE_QUESTION).then((yes) => {
      if (!yes) return;
      const before = this.looks().length;
      this.delete.emit(kept.at);
      this.onceHandled(() => {
        const count = this.looks().length;
        if (count >= before) return;
        this.focusShownAt(shownAt);
        this.announcer.say(`Look deleted. ${ofMost(count, this.most())} kept.`);
      });
    });
  }

  /**
   * Runs what follows an ask once the page has rendered what the game did
   * with it, by then with the question or the album itself closed, so what
   * is said is heard from a region that is no longer behind it.
   */
  private onceHandled(then: () => void): void {
    afterNextRender(then, { injector: this.injector });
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

/** Returns how many looks an album keeps of the most it may, such as "5 of 24". */
function ofMost(count: number, most: number): string {
  return `${String(count)} of ${String(most)}`;
}

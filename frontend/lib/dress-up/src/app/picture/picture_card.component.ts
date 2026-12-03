import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from "@angular/core";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { DialogComponent } from "@fz/ui/dialog";
import {
  PICTURE_HANDOFF,
  type PictureOutcome,
  PictureService,
} from "@fz/ui/picture";

/** Describes a picture handed to the card: the picture, what it shows, and the file it goes as. */
export interface HandedPicture {
  /** The picture, such as a PNG of a canvas the game painted it on. */
  readonly blob: Blob;
  /** What it shows, which its alt says, such as "A violet fuzzball, wearing: crown." */
  readonly alt: string;
  /** The name of the file it is saved and shared as, such as "house-of-loom.png". */
  readonly fileName: string;
}

/** Describes the picture the card shows: the picture handed in, the link it shows from, and whether the share sheet takes it. */
interface ShownPicture extends HandedPicture {
  readonly src: string;
  readonly shareable: boolean;
}

/** Pairs a picture handed in with the link the card made for it. */
interface Linked {
  readonly blob: Blob;
  readonly src: string;
}

/** What the card shows and says as Save picture is done, by what became of the picture. */
const SAVE_WORDS = {
  saved: "Picture saved",
  failed: "Couldn't save the picture",
} as const satisfies Readonly<
  Record<Extract<PictureOutcome, "saved" | "failed">, string>
>;

/**
 * What the card shows and says as Share is done, by what became of the
 * picture: nothing where the player put the sheet away.
 */
const SHARE_WORDS = {
  shared: "Picture shared",
  cancelled: null,
  failed: "Couldn't share the picture",
} as const satisfies Readonly<
  Record<Exclude<PictureOutcome, "saved">, string | null>
>;

/** Tells one card's line apart from another's on the same page. */
let nextCard = 0;

/**
 * Shows a picture the game made on the device, with its heading and line
 * in the game's words, and a caption under it: Save picture always, and
 * Share where the browser's share sheet takes it, each through
 * `PictureService`, what became of it shown and said through the
 * announcer.
 *
 * The card shows while `picture` holds one, and asks to close through
 * `closed`, for the game to hand it null. Set around it, `--fz-print-rise`
 * says how long it rises as it opens, and `--fz-card-stitch` the color of
 * the running stitch sewn inside its edge.
 */
@Component({
  selector: "fz-picture-card",
  imports: [AnnouncerComponent, DialogComponent],
  templateUrl: "./picture_card.component.html",
  styleUrl: "./picture_card.component.scss",
})
export class PictureCardComponent {
  /** The picture shown, or null for none, which shuts the card. */
  readonly picture = input.required<HandedPicture | null>();

  /** The card's heading, which names it too, in the game's words, such as "Your picture". */
  readonly heading = input.required<string>();

  /** The line over the heading, in the game's words, such as "600 by 600, made on this device". */
  readonly line = input.required<string>();

  /** The words under the picture, and the title it is shared under, such as the game's name. */
  readonly caption = input.required<string>();

  /** Emitted when the card asks to close. */
  readonly closed = output();

  private readonly pictures = inject(PictureService);
  private readonly handoff = inject(PICTURE_HANDOFF);
  private readonly announcer = inject(AnnouncerService);

  protected readonly lineId = `fz-picture-line-${String(nextCard++)}`;

  /** The picture handed in and its link, made as it arrives and let go as it leaves. */
  private readonly linked = signal<Linked | null>(null);

  /** The picture as the card shows it, or null while it has none to show. */
  protected readonly shown = computed<ShownPicture | null>(() => {
    const picture = this.picture();
    const linked = this.linked();
    if (!picture || linked?.blob !== picture.blob) return null;
    const file = new File([picture.blob], picture.fileName, {
      type: picture.blob.type,
    });
    return {
      ...picture,
      src: linked.src,
      shareable: this.pictures.canShare(file),
    };
  });

  /** Whether the card is showing. */
  protected readonly isOpen = computed(() => this.shown() !== null);

  /** What the card says became of this picture, or null for nothing yet. */
  protected readonly notice = linkedSignal<HandedPicture | null, string | null>(
    {
      source: this.picture,
      computation: () => null,
    },
  );

  constructor() {
    effect((onCleanup) => {
      const blob = this.picture()?.blob;
      if (!blob) {
        this.linked.set(null);
        return;
      }
      const src = this.handoff.urlFor(blob);
      this.linked.set({ blob, src });
      onCleanup(() => {
        this.handoff.letGo(src);
      });
    });
  }

  /** Saves the picture under its file's name, and says what became of it. */
  protected save(shown: ShownPicture): void {
    void this.pictures.save(shown.blob, shown.fileName).then((outcome) => {
      this.tell(SAVE_WORDS[outcome]);
    });
  }

  /**
   * Opens the share sheet with the picture, under its file's name and the
   * caption, and says what became of it, unless the player put the sheet
   * away.
   */
  protected share(shown: ShownPicture): void {
    void this.pictures
      .share(shown.blob, shown.fileName, this.caption())
      .then((outcome) => {
        const words = SHARE_WORDS[outcome];
        if (words !== null) this.tell(words);
      });
  }

  /** Shows a notice in the card and says it. */
  private tell(words: string): void {
    this.notice.set(words);
    this.announcer.say(words);
  }
}

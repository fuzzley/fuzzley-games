import {
  Component,
  DestroyRef,
  ErrorHandler,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
} from "@angular/core";
import { NOW } from "@fz/game-ui/stopwatch";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { DialogComponent } from "@fz/ui/dialog";
import {
  PICTURE_HANDOFF,
  type PictureOutcome,
  PictureService,
} from "@fz/ui/picture";
import { type OnStage, decorOnStage } from "../../view/stage/stage_view";
import { pictureWords } from "../../view/words/picture_words";
import { risenWhenUncovered } from "../cover/page_cover";
import { DebugService } from "../debug/debug.service";
import { HouseArtService } from "../pictures/house_art.service";
import { StagePaletteService } from "../play/stage_palette.service";
import { ViewKitService } from "../play/view_kit.service";
import { SheetTimers } from "../visit/sheet_timers";
import { paintedPicture } from "./paint_picture";
import type { TakenPicture } from "./picture_opening";

/** What the announcer says where the picture couldn't be painted. */
export const PAINT_FAILED_WORDS = "Your picture couldn't be made. Try again.";

/** The name of the file a picture is saved and shared as. */
const FILE_NAME = "house-of-loom.png";

/** The words under the picture, and the title it is shared under. */
const CAPTION = "Liana's House of Loom";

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

/** Describes a painted picture ready to show: the PNG blob and what it shows. */
interface PaintedPicture {
  readonly blob: Blob;
  readonly alt: string;
}

/** Describes the picture the card shows: the painted picture, the object URL it shows from, and whether the share sheet takes it. */
interface ShownPicture extends PaintedPicture {
  readonly src: string;
  readonly shareable: boolean;
}

/** Pairs a painted picture blob with the object URL made for it. */
interface Linked {
  readonly blob: Blob;
  readonly src: string;
}

/**
 * Shows Your picture (decision 19, C16), sewn in the thread of the fuzzball's
 * dye: the stage at rest as it stood when the picture was taken, the fuzzball
 * happy, painted on the device 600 pixels a side in the palette in use as it
 * is painted, its alt what it shows; Save picture, and Share where the
 * browser can.
 *
 * The card shows as the picture's print rises, rising as long as the feel
 * has it; a picture of a room waits for the house's drawings, and any
 * picture for a page left uncovered (`risenWhenUncovered()`): one taken
 * while a card the player asked for is open or on its way waits for it to
 * close. Where it can't be painted, or a room's drawings can't be loaded,
 * it says so and asks to close.
 */
@Component({
  selector: "app-your-picture",
  imports: [AnnouncerComponent, DialogComponent],
  templateUrl: "./your_picture.component.html",
  styleUrl: "./your_picture.component.scss",
  host: { "[style.--print-rise]": "riseMs()" },
})
export class YourPictureComponent {
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly houseArt = inject(HouseArtService);
  private readonly debug = inject(DebugService);
  private readonly pictures = inject(PictureService);
  private readonly handoff = inject(PICTURE_HANDOFF);
  private readonly announcer = inject(AnnouncerService);
  private readonly errors = inject(ErrorHandler);
  private readonly now = inject(NOW);
  private readonly timers = new SheetTimers();

  /** The picture taken, or null where none is, which shuts the card. */
  readonly taken = input.required<TakenPicture | null>();

  /** Emitted when the card asks to close, or once a picture couldn't be painted. */
  readonly closed = output();

  protected readonly lineId = "your-picture-line";
  protected readonly caption = CAPTION;

  /** The picture painted, once its print rises, or null while none is. */
  private readonly picture = signal<PaintedPicture | null>(null);

  /** The painted picture and its object URL, made as it arrives and let go as it leaves. */
  private readonly linked = signal<Linked | null>(null);

  /** The picture as the card shows it, or null while it has none to show. */
  protected readonly shown = computed<ShownPicture | null>(() => {
    const picture = this.picture();
    const linked = this.linked();
    if (!picture || linked?.blob !== picture.blob) return null;
    const file = new File([picture.blob], FILE_NAME, {
      type: picture.blob.type,
    });
    return {
      ...picture,
      src: linked.src,
      shareable: this.pictures.canShare(file),
    };
  });

  /** Whether the card is showing: from when it has a picture to show and the page is uncovered. */
  protected readonly isOpen = risenWhenUncovered(() => this.shown() !== null);

  /** What the card says became of this picture, or null for nothing yet. */
  protected readonly notice = linkedSignal<
    PaintedPicture | null,
    string | null
  >({
    source: this.picture,
    computation: () => null,
  });

  /** How long the card's print takes to rise, as the feel has it, or nothing while the view's parts load. */
  protected readonly riseMs = computed(() => {
    const kit = this.views.kit();
    return kit === null
      ? null
      : `${String(this.debug.feelOr(kit.FEEL).printMs)}ms`;
  });

  constructor() {
    effect((onCleanup) => {
      const taken = this.taken();
      this.picture.set(null);
      if (taken === null) return;
      let wanted = true;
      onCleanup(() => {
        wanted = false;
        this.timers.clear();
      });
      untracked(() => {
        void this.show(taken, () => wanted);
      });
    });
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
    inject(DestroyRef).onDestroy(() => {
      this.timers.clear();
    });
  }

  /** Saves the picture under the game's file name, and says what became of it. */
  protected save(shown: ShownPicture): void {
    void this.pictures.save(shown.blob, FILE_NAME).then((outcome) => {
      this.tell(SAVE_WORDS[outcome]);
    });
  }

  /**
   * Opens the share sheet with the picture under the game's file name and
   * caption, and says what became of it, unless the player put the sheet
   * away.
   */
  protected share(shown: ShownPicture): void {
    void this.pictures.share(shown.blob, FILE_NAME, CAPTION).then((outcome) => {
      const words = SHARE_WORDS[outcome];
      if (words !== null) this.tell(words);
    });
  }

  /** Shows a notice in the card and says it. */
  private tell(words: string): void {
    this.notice.set(words);
    this.announcer.say(words);
  }

  /** Paints a picture taken and shows it as its print rises, while it is still wanted; where it can't be painted, says so and asks to close. */
  private async show(
    taken: TakenPicture,
    wanted: () => boolean,
  ): Promise<void> {
    const blob = await this.painted(taken.on);
    if (!wanted()) return;
    if (blob === null) {
      this.announcer.say(PAINT_FAILED_WORDS);
      this.closed.emit();
      return;
    }
    this.timers.after(taken.printsAtMs - this.now(), () => {
      this.picture.set({ blob, alt: pictureWords(taken.on) });
    });
  }

  /**
   * Returns the stage at rest painted on the device, once the view's parts
   * and a room's drawings have arrived, or null where it can't be painted,
   * as the app's error handler is told.
   */
  private async painted(on: OnStage): Promise<Blob | null> {
    try {
      const kit = await this.views.arrived;
      const roomArt =
        decorOnStage(on) === null ? undefined : await this.houseArt.drawings();
      // The house's drawings told the error handler why they didn't come.
      if (roomArt === null) return null;
      const painting = kit.PICTURE.of(
        on,
        this.palettes.paletteOf(kit)(),
        this.debug.feelOr(kit.FEEL),
        roomArt,
      );
      return await paintedPicture(painting, kit.PICTURE.side);
    } catch (error) {
      this.errors.handleError(error);
      return null;
    }
  }
}

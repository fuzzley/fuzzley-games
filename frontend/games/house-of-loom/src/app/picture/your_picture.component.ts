import {
  Component,
  DestroyRef,
  ErrorHandler,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from "@angular/core";
import {
  type HandedPicture,
  PictureCardComponent,
} from "@fz/dress-up/app/picture";
import { NOW } from "@fz/game-ui/stopwatch";
import { AnnouncerService } from "@fz/ui/announcer";
import { type OnStage, decorOnStage } from "../../view/stage/stage_view";
import { pictureWords } from "../../view/words/picture_words";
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

/**
 * Shows Your picture (decision 19, C16), `<fz-picture-card>` in the game's
 * words, sewn in the thread of the fuzzball's dye: the stage at rest as it
 * stood when the picture was taken, the fuzzball happy, painted on the
 * device 600 pixels a side in the palette in use as it is painted, its alt
 * what it shows; Save picture, and Share where the browser can.
 *
 * The card shows as the picture's print rises, rising as long as the feel
 * has it; a picture of a room waits for the house's drawings. Where it
 * can't be painted, or a room's drawings can't be loaded, it says so and
 * asks to close.
 */
@Component({
  selector: "app-your-picture",
  imports: [PictureCardComponent],
  templateUrl: "./your_picture.component.html",
  styleUrl: "./your_picture.component.scss",
  host: { "[style.--fz-print-rise]": "riseMs()" },
})
export class YourPictureComponent {
  private readonly views = inject(ViewKitService);
  private readonly palettes = inject(StagePaletteService);
  private readonly houseArt = inject(HouseArtService);
  private readonly debug = inject(DebugService);
  private readonly announcer = inject(AnnouncerService);
  private readonly errors = inject(ErrorHandler);
  private readonly now = inject(NOW);
  private readonly timers = new SheetTimers();

  /** The picture taken, or null where none is, which shuts the card. */
  readonly taken = input.required<TakenPicture | null>();

  /** Emitted when the card asks to close, or once a picture couldn't be painted. */
  readonly closed = output();

  /** The picture shown, painted, once its print rises, or null while none is. */
  protected readonly picture = signal<HandedPicture | null>(null);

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
    inject(DestroyRef).onDestroy(() => {
      this.timers.clear();
    });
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
      this.picture.set({
        blob,
        alt: pictureWords(taken.on),
        fileName: FILE_NAME,
      });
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

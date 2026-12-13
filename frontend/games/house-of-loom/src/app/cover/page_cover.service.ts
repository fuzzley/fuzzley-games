import {
  Injectable,
  type Signal,
  computed,
  inject,
  signal,
} from "@angular/core";
import { DialogService } from "@fz/ui/dialog";

/**
 * Says whether the page is covered: a dialog is open over it, or a card the
 * player asked for, such as the settings, is on its way.
 */
@Injectable({ providedIn: "root" })
export class PageCoverService {
  private readonly dialogs = inject(DialogService);

  /** The `open` of each card the player asks for, which holds from the press, through its load, until it closes. */
  private readonly asked = signal<readonly Signal<boolean>[]>([]);

  /** Whether the page is covered, which a card the game raises by itself waits out (`risenWhenUncovered()`). */
  readonly covered = computed(
    () => this.dialogs.anyOpen() || this.asked().some((open) => open()),
  );

  /**
   * Counts a card the player asks for as covering the page while its `open`
   * holds, and returns what stops counting it.
   */
  cover(open: Signal<boolean>): () => void {
    this.asked.update((asked) => [...asked, open]);
    return () => {
      this.asked.update((asked) => asked.filter((one) => one !== open));
    };
  }
}

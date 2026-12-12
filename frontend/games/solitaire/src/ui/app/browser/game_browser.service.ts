import { DOCUMENT } from "@angular/common";
import {
  Injectable,
  PendingTasks,
  computed,
  inject,
  signal,
} from "@angular/core";
import { GameDocumentationService } from "../help/game_documentation.service";

/** Opens and closes the game browser, from wherever a game can be chosen. */
@Injectable({ providedIn: "root" })
export class GameBrowserService {
  private readonly document = inject(DOCUMENT);
  private readonly docs = inject(GameDocumentationService);
  private readonly pendingTasks = inject(PendingTasks);

  private readonly isOpenSignal = signal(false);

  /** Whether the browser is showing. */
  readonly isOpen = this.isOpenSignal.asReadonly();

  /** Whether the browser waits on the rules pages to open. */
  readonly loading = computed(() => this.docs.waitingPage() === "browser");

  /** The keyboard shortcut that opens the browser, as `aria-keyshortcuts` names it. */
  readonly shortcutKeys = "Control+K Meta+K";

  /** The keyboard shortcut as a player on this platform would write it. */
  readonly shortcutLabel = /Mac|iPhone|iPad/.test(
    this.document.defaultView?.navigator.userAgent ?? "",
  )
    ? "⌘K"
    : "Ctrl K";

  /**
   * Opens the browser once the rules pages its previews quote have loaded,
   * or failed to, so no preview changes its words as they arrive, unless a
   * later ask has taken its place by then.
   */
  async open(): Promise<void> {
    const opened = this.pendingTasks.add();
    try {
      const loaded = await this.docs.loadFor("browser");
      if (loaded !== null) this.isOpenSignal.set(true);
    } finally {
      opened();
    }
  }

  /** Closes the browser. */
  close(): void {
    this.isOpenSignal.set(false);
  }

  /** Returns whether a key press is the browser's shortcut, Ctrl or Command with K. */
  opensBrowser(event: KeyboardEvent): boolean {
    const modified = event.ctrlKey || event.metaKey;
    if (!modified || event.altKey || event.shiftKey) return false;
    return event.key.toLowerCase() === "k";
  }

  /**
   * Opens the browser if a key press is its shortcut, keeping the key from the
   * browser's own use of it.
   */
  async openOnShortcut(event: KeyboardEvent): Promise<void> {
    if (!this.opensBrowser(event)) return;

    event.preventDefault();
    await this.open();
  }
}

import {
  ErrorHandler,
  Injectable,
  PendingTasks,
  computed,
  inject,
  signal,
} from "@angular/core";
import { HELP_FAILED_WORDS } from "@fz/game-ui/help_dialog";
import { AnnouncerService } from "@fz/ui/announcer";
import { GameCatalogService } from "../catalog/game_catalog.service";
import type { GameDocumentation } from "../catalog/game_documentation.model";
import {
  type GameDocumentationRegistry,
  LOAD_GAME_DOCUMENTATION,
} from "../catalog/load_game_documentation";

/** A page that quotes the rules pages, and so waits on them to open. */
export type RulesPage = "help" | "browser";

/** An ask to open a page once the rules pages are here. */
interface WaitingOpen {
  readonly page: RulesPage;
}

/** Manages game documentation lookup and the visibility of the help modal. */
@Injectable({ providedIn: "root" })
export class GameDocumentationService {
  private readonly catalog = inject(GameCatalogService);
  private readonly load = inject(LOAD_GAME_DOCUMENTATION);
  private readonly pendingTasks = inject(PendingTasks);
  private readonly errorHandler = inject(ErrorHandler);
  private readonly announcer = inject(AnnouncerService);

  /** The rules pages, empty until they have loaded. */
  private readonly registry = signal<GameDocumentationRegistry>({});

  /** The load under way or done; one that failed is let go, to try again. */
  private loading: Promise<boolean> | undefined;

  /** The latest ask to open a page while the rules pages load, if any. */
  private readonly waiting = signal<WaitingOpen | null>(null);

  private readonly isOpenSignal = signal(false);

  /** The game asked for by name, or null for the game on the table. */
  private readonly requestedId = signal<string | null>(null);

  /** Whether the documentation modal is showing. */
  readonly isOpen = this.isOpenSignal.asReadonly();

  /**
   * The id of the game whose rules the modal shows: the one it was opened
   * for, or else the game on the table.
   */
  readonly shownGameId = computed(
    () => this.requestedId() ?? this.catalog.selectedId(),
  );

  /** The page waiting on the rules pages to open, or null if none is. */
  readonly waitingPage = computed(() => this.waiting()?.page ?? null);

  /** Whether the documentation modal waits on the rules pages to open. */
  readonly helpLoading = computed(() => this.waitingPage() === "help");

  /** Documentation for the game shown, or undefined if not documented. */
  readonly activeGameDoc = computed<GameDocumentation | undefined>(
    () => this.registry()[this.shownGameId()],
  );

  /**
   * Loads the rules pages the first time they are asked for, and resolves
   * whether they are here; it never rejects.
   */
  loadDocumentation(): Promise<boolean> {
    this.loading ??= this.load().then(
      (registry) => {
        this.registry.set(registry);
        return true;
      },
      (error: unknown) => {
        this.errorHandler.handleError(error);
        this.loading = undefined;
        return false;
      },
    );
    return this.loading;
  }

  /**
   * Loads the rules pages for a page that quotes them, and resolves whether
   * they are here, or null if a later ask, or `dropWaitingOpen()`, has taken
   * its place, so the page should not open. It never rejects.
   */
  async loadFor(page: RulesPage): Promise<boolean | null> {
    const ask: WaitingOpen = { page };
    this.waiting.set(ask);
    const loaded = await this.loadDocumentation();
    if (this.waiting() !== ask) return null;
    this.waiting.set(null);
    return loaded;
  }

  /** Keeps the page waiting on the rules pages, if any, from opening. */
  dropWaitingOpen(): void {
    this.waiting.set(null);
  }

  /**
   * Opens the documentation modal on a game's rules, by default the game on
   * the table, once the rules pages have loaded, or says they couldn't be.
   */
  async openHelp(gameId?: string): Promise<void> {
    const opened = this.pendingTasks.add();
    try {
      const loaded = await this.loadFor("help");
      if (loaded) {
        this.requestedId.set(gameId ?? null);
        this.isOpenSignal.set(true);
      } else if (loaded === false) {
        this.announcer.say(HELP_FAILED_WORDS);
      }
    } finally {
      opened();
    }
  }

  /** Closes the documentation modal, or keeps it from opening if it waits. */
  closeHelp(): void {
    if (this.helpLoading()) this.dropWaitingOpen();
    this.isOpenSignal.set(false);
    this.requestedId.set(null);
  }

  /**
   * Returns the documentation for a game, or undefined if it has none or the
   * rules pages haven't loaded.
   */
  getDocumentation(gameId: string): GameDocumentation | undefined {
    return this.registry()[gameId];
  }
}

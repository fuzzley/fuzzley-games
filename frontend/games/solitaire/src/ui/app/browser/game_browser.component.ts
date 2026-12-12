import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { count } from "@fz/core/format";
import { clamp } from "@fz/core/math";
import { AnnouncerComponent, AnnouncerService } from "@fz/ui/announcer";
import { DialogComponent } from "@fz/ui/dialog";
import { IconComponent } from "@fz/ui/icon";
import type {
  GameOptionSpec,
  GameOptionValues,
} from "../catalog/catalog_entry";
import { GAME_PROFILES } from "../catalog/game_profile_data";
import { browserItems } from "./game_browser_item";
import { DIFFICULTY_LABELS, Difficulty } from "../catalog/game_profile.model";
import { type GameFilters, NO_FILTERS, hasFilters } from "./game_search";
import {
  type BrowserRow,
  type BrowserSection,
  type BrowserTable,
  browserSections,
  choosableOptions,
  overviewOf,
  toggled,
} from "./game_browser_view";
import { GameBrowserService } from "./game_browser.service";
import { GameCatalogService } from "../catalog/game_catalog.service";
import { GameDocumentationService } from "../help/game_documentation.service";
import { GameLifecycleService } from "../play/game_lifecycle.service";
import { RecentGamesService } from "./recent_games.service";
import { GameViewportService } from "@fz/game-ui/viewport";
import { GamePreviewComponent } from "./game_preview.component";

/** How long typing must pause before the result count is announced. */
const ANNOUNCE_DELAY_MS = 500;

/** Describes one filter a player can turn on or off. */
interface FilterChip {
  readonly label: string;
  readonly pressed: boolean;
  readonly toggle: () => void;
}

/**
 * Lets the player find a game by name or by what it is like, see it before
 * dealing it, and play it.
 *
 * Focus stays in the search field while the arrow keys move through the list
 * and the preview follows. On a narrow screen the preview is a page of its
 * own, reached by tapping a game.
 */
@Component({
  selector: "app-game-browser",
  host: { "(keydown)": "onKeydown($event)" },
  imports: [
    AnnouncerComponent,
    DialogComponent,
    IconComponent,
    GamePreviewComponent,
  ],
  templateUrl: "./game_browser.component.html",
  styleUrl: "./game_browser.component.scss",
})
export class GameBrowserComponent {
  protected readonly browser = inject(GameBrowserService);
  protected readonly viewport = inject(GameViewportService);
  private readonly catalog = inject(GameCatalogService);
  private readonly lifecycle = inject(GameLifecycleService);
  private readonly recentGames = inject(RecentGamesService);
  private readonly docs = inject(GameDocumentationService);
  private readonly profiles = inject(GAME_PROFILES);
  private readonly announcer = inject(AnnouncerService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  /** Every game the browser offers, in the order it lists them. */
  private readonly items = browserItems(this.catalog.games, this.profiles);

  protected readonly placeholder = `Search ${this.items.length} games`;

  protected readonly query = signal("");
  protected readonly filters = signal<GameFilters>(NO_FILTERS);

  /** The row the player moved to, or null for the first. */
  private readonly activeId = signal<string | null>(null);

  /** Whether a narrow screen is showing the preview rather than the list. */
  protected readonly showingDetail = signal(false);

  private readonly preview = viewChild(GamePreviewComponent);
  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>("heading");
  private readonly search =
    viewChild.required<ElementRef<HTMLInputElement>>("search");

  /** Whether any filter is on. */
  protected readonly filtering = computed(() => hasFilters(this.filters()));

  /** Whether the search or the filters are narrowing the list. */
  protected readonly narrowing = computed(
    () => this.query().trim() !== "" || this.filtering(),
  );

  /** The game on the table, and the rules each game would be dealt by. */
  private readonly table = computed<BrowserTable>(() => ({
    gameId: this.catalog.selectedId(),
    values: this.catalog.optionValues(),
    valuesFor: (gameId) => this.catalog.optionValuesFor(gameId),
    optionsOf: (gameId) => this.optionsOf(gameId),
  }));

  /**
   * The list: the matches of a search, best first; or else the recent games
   * and then every game family by family.
   */
  protected readonly sections = computed<readonly BrowserSection[]>(() =>
    browserSections({
      table: this.table(),
      items: this.items,
      families: this.profiles.families,
      query: this.query(),
      filters: this.filters(),
      recent: this.recentGames.games(),
    }),
  );

  /** Every row, in the order the arrow keys move through them. */
  private readonly rows = computed(() =>
    this.sections().flatMap((s) => s.rows),
  );

  /** The row the preview shows, which Enter plays. */
  protected readonly activeRow = computed<BrowserRow | null>(() => {
    const rows = this.rows();
    return rows.find((row) => row.id === this.activeId()) ?? rows[0] ?? null;
  });

  /** The rules the active game lets the player choose before dealing it. */
  protected readonly activeOptions = computed<readonly GameOptionSpec[]>(() => {
    const item = this.activeRow()?.item;
    return item ? choosableOptions(this.optionsOf(item.gameId), item) : [];
  });

  /** How the active game plays, from its rules page. */
  protected readonly activeOverview = computed(() => {
    const item = this.activeRow()?.item;
    return item
      ? overviewOf(item, this.docs.getDocumentation(item.gameId))
      : "";
  });

  /** The filters, grouped by facet. */
  protected readonly filterGroups = computed<readonly FilterChip[][]>(() => {
    const filters = this.filters();
    return [
      Object.values(Difficulty).map((level) => ({
        label: DIFFICULTY_LABELS[level],
        pressed: filters.difficulties.includes(level),
        toggle: () => {
          this.updateFilters((f) => ({
            ...f,
            difficulties: toggled(f.difficulties, level),
          }));
        },
      })),
      [1, 2].map((decks) => ({
        label: count(decks, "deck", "decks"),
        pressed: filters.decks.includes(decks),
        toggle: () => {
          this.updateFilters((f) => ({ ...f, decks: toggled(f.decks, decks) }));
        },
      })),
      [
        {
          label: "All cards visible",
          pressed: filters.allCardsVisible,
          toggle: () => {
            this.updateFilters((f) => ({
              ...f,
              allCardsVisible: !f.allCardsVisible,
            }));
          },
        },
      ],
    ];
  });

  /** What the list says when nothing is in it. */
  protected readonly emptyMessage = computed(() =>
    this.query().trim() !== ""
      ? `No games match “${this.query().trim()}”.`
      : "No games match these filters.",
  );

  constructor() {
    // Open on the game on the table, with the search cleared. The filters
    // stay as they were left.
    effect(() => {
      if (!this.browser.isOpen()) return;
      untracked(() => {
        this.query.set("");
        this.showingDetail.set(false);
        const playing = this.rows().find((row) => row.playing && !row.recent);
        this.activeId.set(playing?.id ?? null);
      });
    });

    // Say how many games were found once typing pauses, and nothing while
    // the whole list shows.
    effect((onCleanup) => {
      const found = this.rows().filter((row) => !row.recent).length;
      const text = !this.narrowing()
        ? ""
        : found === 0
          ? "No games match."
          : `${count(found, "game", "games")}.`;
      const timer = setTimeout(() => {
        if (text) this.announcer.say(text);
        else this.announcer.clear();
      }, ANNOUNCE_DELAY_MS);
      onCleanup(() => {
        clearTimeout(timer);
      });
    });
  }

  /** Searches for the given text, moving back to the best match. */
  protected setQuery(query: string): void {
    this.query.set(query);
    this.activeId.set(null);
  }

  /** Turns off every filter and clears the search. */
  protected clearAll(): void {
    this.filters.set(NO_FILTERS);
    this.setQuery("");
  }

  /** Turns off every filter. */
  protected clearFilters(): void {
    this.updateFilters(() => NO_FILTERS);
  }

  /** Moves through the list, plays the active game, or clears the search. */
  protected onSearchKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case "ArrowDown":
        this.moveActive(1);
        break;
      case "ArrowUp":
        this.moveActive(-1);
        break;
      case "Enter": {
        const row = this.activeRow();
        if (row) void this.play(row, row.values);
        break;
      }
      case "Escape":
        // A first Escape clears the search, and only a second closes.
        if (this.query() === "") return;
        this.setQuery("");
        event.stopPropagation();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  /**
   * Takes the shortcut that opened the browser back to the search, from
   * wherever focus is in it, selecting the search so typing replaces it.
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (!this.browser.opensBrowser(event)) return;

    event.preventDefault();
    this.showingDetail.set(false);
    // A narrow screen's preview hides the field until it has gone.
    afterNextRender(
      () => {
        const field = this.search().nativeElement;
        field.focus();
        field.select();
      },
      { injector: this.injector },
    );
  }

  /**
   * Shows a row in the preview, which a narrow screen does as a page of its
   * own.
   */
  protected select(row: BrowserRow): void {
    this.activeId.set(row.id);
    if (!this.viewport.isCompact()) return;

    this.showingDetail.set(true);
    afterNextRender(() => this.preview()?.focusTitle(), {
      injector: this.injector,
    });
  }

  /** Goes back from a narrow screen's preview to the list. */
  protected back(): void {
    this.showingDetail.set(false);
    afterNextRender(
      () => {
        this.heading().nativeElement.focus();
      },
      {
        injector: this.injector,
      },
    );
  }

  /**
   * Handles Escape or a click outside, which from a narrow screen's preview
   * goes back to the list rather than closing.
   */
  protected onCloseRequest(): void {
    if (this.showingDetail()) {
      this.back();
      return;
    }
    this.browser.close();
  }

  /** Deals a row's game by the given rules, closing once it is dealt. */
  protected async play(
    row: BrowserRow,
    values: GameOptionValues,
  ): Promise<void> {
    const played = await this.lifecycle.playGame(
      row.item.gameId,
      values,
      row.item.name,
    );
    if (played) this.browser.close();
  }

  /** Opens the full rules of a row's game over the browser. */
  protected showRules(row: BrowserRow): void {
    void this.docs.openHelp(row.item.gameId);
  }

  /** Changes the filters, moving back to the best match. */
  private updateFilters(change: (filters: GameFilters) => GameFilters): void {
    this.filters.update(change);
    this.activeId.set(null);
  }

  /** Moves the active row by a step, stopping at either end. */
  private moveActive(step: number): void {
    const rows = this.rows();
    const index = rows.findIndex((row) => row.id === this.activeRow()?.id);
    const next = rows[clamp(index + step, 0, rows.length - 1)];
    if (!next) return;

    this.activeId.set(next.id);
    afterNextRender(
      () => {
        this.host.nativeElement
          .querySelector(`#${next.id}`)
          ?.scrollIntoView({ block: "nearest" });
      },
      { injector: this.injector },
    );
  }

  /** Returns the rules a game offers. */
  private optionsOf(gameId: string): readonly GameOptionSpec[] {
    return (
      this.catalog.games.find((entry) => entry.id === gameId)?.options ?? []
    );
  }
}

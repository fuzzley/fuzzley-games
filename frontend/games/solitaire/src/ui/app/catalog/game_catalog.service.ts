import { Injectable, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs";
import { GAME_CATALOG, catalogEntry } from "./game_catalog";
import {
  type CatalogEntry,
  type CatalogSession,
  type GameOptionSpec,
  type GameOptionValues,
  optionValue,
} from "./catalog_entry";
import { isRecord } from "@fz/core/json";
import {
  LocalStorageService,
  type StoredSignal,
  storedSignal,
} from "@fz/ui/storage";

const STORAGE_KEY = "fsolitaire-game";
const OPTIONS_STORAGE_KEY = "fsolitaire-game-options";
/** The shape the game chosen is kept in. */
const STORAGE_VERSION = 1;
/** The shape the rules chosen are kept in. */
const OPTIONS_STORAGE_VERSION = 1;

/** Maps each game id to the rule options chosen for it. */
type StoredOptions = Record<string, GameOptionValues>;

/**
 * Owns which game is on the table, and the dealt session of it.
 *
 * The choice is also a route, so a game is linkable and the back button moves
 * between games.
 */
@Injectable({ providedIn: "root" })
export class GameCatalogService {
  private readonly storage = inject(LocalStorageService);
  private readonly router = inject(Router);

  /** Every game that can be played, in the order they are offered. */
  readonly games: readonly CatalogEntry[] = GAME_CATALOG;

  /** The id of the game on the table, kept as the last one played. */
  private readonly selectedIdSignal = this.keptChoice();

  /**
   * The game to open on when the URL names none: the last one played, or else
   * the first in the catalog.
   */
  readonly initialGameId = this.selectedIdSignal();

  /** The id of the game currently on the table. */
  readonly selectedId = this.selectedIdSignal.asReadonly();

  /** Every game's chosen rule options, whether or not it is in play. */
  private readonly optionsSignal = this.keptOptions();

  private readonly sessionSignal = signal<CatalogSession>(
    catalogEntry(this.initialGameId).create(
      this.optionsSignal()[this.initialGameId] ?? {},
    ),
  );

  /** The dealt game currently on the table. */
  readonly session = this.sessionSignal.asReadonly();

  /** The rules the game on the table lets the player choose. */
  readonly options = computed<readonly GameOptionSpec[]>(
    () => catalogEntry(this.selectedIdSignal()).options,
  );

  /** The rules a player picks, for the settings panel. */
  readonly ruleOptions = computed<readonly GameOptionSpec[]>(() =>
    this.options().filter((option) => !option.debugOnly),
  );

  /** The development-only rules, which the debug panel shows separately. */
  readonly debugOptions = computed<readonly GameOptionSpec[]>(() =>
    this.options().filter((option) => option.debugOnly),
  );

  /** The chosen value of every option of the game on the table. */
  readonly optionValues = computed<GameOptionValues>(() =>
    this.valuesFor(this.selectedIdSignal(), this.optionsSignal()),
  );

  /**
   * Returns the chosen value of every option of a game, whether or not it is
   * on the table.
   */
  optionValuesFor(gameId: string): GameOptionValues {
    return this.valuesFor(gameId, this.optionsSignal());
  }

  /** Returns the declaration of one rule of the game on the table. */
  optionSpec(optionId: string): GameOptionSpec | undefined {
    return this.options().find((option) => option.id === optionId);
  }

  /** Returns the value chosen for a rule of the game on the table. */
  valueOf(optionId: string): number | null {
    const spec = this.optionSpec(optionId);
    return spec ? optionValue(this.optionValues(), spec) : null;
  }

  /** Plays the current game by a different rule, dealt afresh. */
  setOption(optionId: string, value: number): void {
    const entry = this.selectedEntry;
    const spec = entry.options.find((option) => option.id === optionId);
    if (!spec?.choices.some((choice) => choice.value === value)) {
      return;
    }
    if (optionValue(this.optionValues(), spec) === value) {
      return;
    }

    this.storeOptions(entry, { [optionId]: value });
    this.deal(entry);
  }

  /**
   * Puts the named game on the table by the given rules and routes to it,
   * dealing once however many rules change.
   *
   * Rules it does not name keep their chosen values, and a value the game does
   * not offer falls back to the default. The game already on the table, by the
   * same rules, is left alone.
   */
  load(id: string, values: GameOptionValues): void {
    const entry = catalogEntry(id);
    const switching = entry.id !== this.selectedIdSignal();
    const before = this.valuesFor(entry.id, this.optionsSignal());
    this.storeOptions(entry, values);
    const after = this.valuesFor(entry.id, this.optionsSignal());
    const sameRules = entry.options.every(
      (spec) => before[spec.id] === after[spec.id],
    );
    if (!switching && sameRules) return;

    this.deal(entry);
    if (switching) this.route(entry.id);
  }

  /** Records rule values for a game, keeping those it does not name. */
  private storeOptions(entry: CatalogEntry, values: GameOptionValues): void {
    const stored = this.optionsSignal();
    const merged = {
      ...stored,
      [entry.id]: { ...stored[entry.id], ...values },
    };
    const updated: StoredOptions = {
      ...stored,
      [entry.id]: this.valuesFor(entry.id, merged),
    };
    this.optionsSignal.set(updated);
  }

  /** Deals a game onto the table by its chosen rules, and remembers it. */
  private deal(entry: CatalogEntry): void {
    this.selectedIdSignal.set(entry.id);
    this.sessionSignal.set(
      entry.create(this.valuesFor(entry.id, this.optionsSignal())),
    );
  }

  /**
   * Returns the id of the game last played, kept as it changes, once the id
   * a build before versions stored bare is rewritten in this build's shape.
   */
  private keptChoice(): StoredSignal<string> {
    const earlier = this.storage.readString(STORAGE_KEY);
    if (earlier !== null && !earlier.startsWith("{")) {
      this.storage.writeVersioned(STORAGE_KEY, STORAGE_VERSION, {
        gameId: catalogEntry(earlier).id,
      });
    }
    return storedSignal({
      key: STORAGE_KEY,
      version: STORAGE_VERSION,
      read: (saved) => {
        const gameId = saved?.["gameId"];
        return catalogEntry(typeof gameId === "string" ? gameId : null).id;
      },
      write: (gameId) => ({ gameId }),
    });
  }

  /**
   * Returns every game's chosen rules, kept as they change, once the rules a
   * build before versions stored bare are rewritten in this build's shape.
   */
  private keptOptions(): StoredSignal<StoredOptions> {
    const earlier = this.storage.readObject(OPTIONS_STORAGE_KEY);
    if (isRecord(earlier) && !("version" in earlier)) {
      this.storage.writeVersioned(
        OPTIONS_STORAGE_KEY,
        OPTIONS_STORAGE_VERSION,
        {
          games: earlier,
        },
      );
    }
    return storedSignal({
      key: OPTIONS_STORAGE_KEY,
      version: OPTIONS_STORAGE_VERSION,
      read: (saved) => {
        const games = saved?.["games"];
        // Checked as each game's are read, by `valuesFor`.
        return isRecord(games) ? (games as StoredOptions) : {};
      },
      write: (games) => ({ games }),
    });
  }

  /** Returns the stored values for a game, dropping anything unrecognised. */
  private valuesFor(gameId: string, stored: StoredOptions): GameOptionValues {
    const values = stored[gameId] ?? {};
    const cleaned: Record<string, number> = {};
    for (const spec of catalogEntry(gameId).options) {
      cleaned[spec.id] = optionValue(values, spec);
    }
    return cleaned;
  }

  constructor() {
    // Follow the URL, so the back button and pasted links choose the game. A
    // navigation this service started names the game already in play, which
    // `applySelection` ignores, and the route's guard has already confirmed
    // any other that would throw away a game under way.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        const id = this.gameIdFromUrl();
        if (id) this.applySelection(id);
      });
  }

  /** Returns the game the current URL names, or null if it names none. */
  private gameIdFromUrl(): string | null {
    const [id] = this.router.url.split(/[/?#]/).filter(Boolean);
    return id !== undefined && GAME_CATALOG.some((entry) => entry.id === id)
      ? id
      : null;
  }

  /** The catalog entry currently selected. */
  get selectedEntry(): CatalogEntry {
    return catalogEntry(this.selectedIdSignal());
  }

  /**
   * Deals a different game onto the table and routes to it, ignoring the game
   * already in play.
   *
   * The board changes at once rather than when the navigation lands, so the
   * player never waits on the router to see the game they picked.
   */
  select(id: string): void {
    const entry = catalogEntry(id);
    if (entry.id === this.selectedIdSignal()) return;

    this.applySelection(entry.id);
    this.route(entry.id);
  }

  /** Records the game on the table in the URL. */
  private route(id: string): void {
    // The board already shows the game, so a failed navigation is only logged.
    this.router.navigate([id]).catch((e: unknown) => {
      console.warn(`Failed to route to "${id}":`, e);
    });
  }

  /**
   * Deals the named game onto the table without touching the URL, for a
   * navigation that has already happened.
   */
  private applySelection(id: string): void {
    const entry = catalogEntry(id);
    if (entry.id === this.selectedIdSignal()) return;

    this.deal(entry);
  }
}

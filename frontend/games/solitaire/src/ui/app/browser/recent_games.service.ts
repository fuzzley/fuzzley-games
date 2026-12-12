import { Injectable, effect, inject, untracked } from "@angular/core";
import {
  readList,
  readNumber,
  readObject,
  readRecord,
  readString,
} from "@/engine/core/common/json_reader";
import {
  type GameOptionValues,
  sameOptionValues,
} from "../catalog/catalog_entry";
import { GameCatalogService } from "../catalog/game_catalog.service";
import {
  LocalStorageService,
  type StoredFields,
  storedSignal,
} from "@fz/ui/storage";

const STORAGE_KEY = "fsolitaire-recent-games";
const STORAGE_VERSION = 1;

/** How many games are remembered. */
const REMEMBERED = 8;

/** Names a game played recently, by the rules it was played by. */
export interface RecentGame {
  readonly gameId: string;
  readonly values: GameOptionValues;
}

/**
 * Remembers the games played most recently, newest first, each by the rules it
 * was played by.
 *
 * A game is remembered once it is dealt, whether or not a card is moved.
 */
@Injectable({ providedIn: "root" })
export class RecentGamesService {
  private readonly storage = inject(LocalStorageService);
  private readonly catalog = inject(GameCatalogService);

  private readonly recent = storedSignal({
    key: STORAGE_KEY,
    version: STORAGE_VERSION,
    read: (saved) => this.read(saved),
    write: (games) => ({ games }),
  });

  /** The games played most recently, newest first. */
  readonly games = this.recent.asReadonly();

  constructor() {
    effect(() => {
      const played: RecentGame = {
        gameId: this.catalog.selectedId(),
        values: this.catalog.optionValues(),
      };
      untracked(() => {
        this.remember(played);
      });
    });
  }

  /** Forgets every game played, as Clear history does. */
  clear(): void {
    this.recent.forget();
  }

  /** Puts a game first, dropping any earlier record of it by the same rules. */
  private remember(played: RecentGame): void {
    const recent = this.recent();
    if (recent[0] && isSame(recent[0], played)) return;

    const others = recent.filter((game) => !isSame(game, played));
    this.recent.set([played, ...others].slice(0, REMEMBERED));
  }

  /** Reads the stored games, dropping any the catalog no longer has. */
  private read(saved: StoredFields | null): readonly RecentGame[] {
    const stored = saved ? saved["games"] : this.readEarlier();
    if (stored === null) return [];
    try {
      return readList(stored, "recent", readRecentGame).filter((game) =>
        this.catalog.games.some((entry) => entry.id === game.gameId),
      );
    } catch (e) {
      console.warn("The recent games are malformed:", e);
      return [];
    }
  }

  /**
   * Returns the bare list builds before versions stored, unchecked, or null
   * when there is none.
   */
  private readEarlier(): unknown {
    const earlier = this.storage.readObject(STORAGE_KEY);
    return Array.isArray(earlier) ? earlier : null;
  }
}

/** Returns whether two records name the same game by the same rules. */
function isSame(a: RecentGame, b: RecentGame): boolean {
  return a.gameId === b.gameId && sameOptionValues(a.values, b.values);
}

/** Reads one stored record of a recent game. */
function readRecentGame(value: unknown, path: string): RecentGame {
  const game = readObject(value, path);
  return {
    gameId: readString(game["gameId"], `${path}.gameId`),
    values: readRecord(game["values"], `${path}.values`, readNumber),
  };
}

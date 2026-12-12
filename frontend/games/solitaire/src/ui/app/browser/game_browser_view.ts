import {
  type GameOptionSpec,
  type GameOptionValues,
  sameOptionValues,
} from "../catalog/catalog_entry";
import type { GameDocumentation } from "../catalog/game_documentation.model";
import {
  DIFFICULTY_LABELS,
  Difficulty,
  type GameFamilyProfile,
  difficultyFor,
  difficultyRange,
} from "../catalog/game_profile.model";
import { type GameBrowserItem, isPlayedBy } from "./game_browser_item";
import {
  type GameFilters,
  type TextSegment,
  hasFilters,
  searchGames,
} from "./game_search";
import type { RecentGame } from "./recent_games.service";

/** How many recent games the list shows. */
const RECENT_SHOWN = 4;

/**
 * How many recent games there must be before the list shows them, since the
 * one game on the table is already marked in its family.
 */
const RECENT_MIN = 2;

/** Describes one row of the browser's list. */
export interface BrowserRow {
  /** The row's element id, distinct even for a game listed twice. */
  readonly id: string;
  readonly item: GameBrowserItem;
  /** The rules the row deals its game by. */
  readonly values: GameOptionValues;
  /** Whether it is listed as a recent game, by the rules it was played by. */
  readonly recent: boolean;
  readonly nameSegments: readonly TextSegment[];
  /** The rules a recent row was played by, such as "Draw 1". */
  readonly rules: string;
  readonly difficulty: string;
  /** Which of the three difficulty dots are filled. */
  readonly dots: readonly boolean[];
  readonly playing: boolean;
  /** The id of the element holding the tagline, which describes the row. */
  readonly taglineId: string;
  /** What a screen reader calls the row. */
  readonly label: string;
}

/** Describes a titled run of rows. */
export interface BrowserSection {
  readonly id: string;
  readonly headingId: string;
  readonly name: string;
  readonly rows: readonly BrowserRow[];
}

/**
 * Describes the table the browser's rows are measured against: the game on
 * it, and the rules each game would be dealt by.
 */
export interface BrowserTable {
  /** The id of the game on the table. */
  readonly gameId: string;
  /** The rules the game on the table is played by. */
  readonly values: GameOptionValues;
  /** Returns the rules a game would be dealt by now. */
  readonly valuesFor: (gameId: string) => GameOptionValues;
  /** Returns the rules a game offers. */
  readonly optionsOf: (gameId: string) => readonly GameOptionSpec[];
}

/** Describes what the browser's list is built from. */
export interface BrowserListSource {
  readonly table: BrowserTable;
  /** Every game the browser offers, in the order it lists them. */
  readonly items: readonly GameBrowserItem[];
  readonly families: readonly GameFamilyProfile[];
  readonly query: string;
  readonly filters: GameFilters;
  /** The games played most recently, newest first. */
  readonly recent: readonly RecentGame[];
}

/**
 * Returns the list: the matches of a search, best first; or else the recent
 * games and then every game family by family.
 */
export function browserSections({
  table,
  items,
  families,
  query,
  filters,
  recent,
}: BrowserListSource): BrowserSection[] {
  const results = searchGames(items, query, filters);
  if (query.trim() !== "") {
    const rows = results.map((result) =>
      browserRow(
        table,
        `match-${result.item.key}`,
        result.item,
        result.nameSegments,
      ),
    );
    return rows.length > 0 ? [section("matches", "Best matches", rows)] : [];
  }

  const recentRows = hasFilters(filters) ? [] : rowsOf(table, items, recent);
  const familySections = families.map((family) =>
    section(
      family.id,
      family.name,
      results
        .filter((result) => result.item.family.id === family.id)
        .map((result) =>
          browserRow(
            table,
            `game-${result.item.key}`,
            result.item,
            result.nameSegments,
          ),
        ),
    ),
  );
  return [
    ...(recentRows.length >= RECENT_MIN
      ? [section("recent", "Recent", recentRows)]
      : []),
    ...familySections.filter((family) => family.rows.length > 0),
  ];
}

/**
 * Returns a row of the list: a game dealt by its pinned rules and the
 * player's other choices or, for a recent game, by the rules it was
 * played by.
 */
function browserRow(
  table: BrowserTable,
  id: string,
  item: GameBrowserItem,
  nameSegments: readonly TextSegment[],
  remembered?: GameOptionValues,
): BrowserRow {
  const recent = remembered !== undefined;
  const values = remembered ?? {
    ...table.valuesFor(item.gameId),
    ...item.pinned,
  };
  const playing = recent
    ? item.gameId === table.gameId && sameOptionValues(values, table.values)
    : isPlayedBy(item, table.gameId, table.values);
  // A recent game was played by known rules; any other spans its rules.
  const exact = difficultyFor(item.difficulty, values);
  const [easiest, hardest] = recent
    ? ([exact, exact] as const)
    : difficultyRange(item.difficulty);
  const levels = (easiest === hardest ? [hardest] : [easiest, hardest]).map(
    (level) => DIFFICULTY_LABELS[level],
  );
  const rules = recent ? rulesOf(table, item, values) : [];
  const elementId = `game-browser-${id}`;
  return {
    id: elementId,
    item,
    values,
    recent,
    nameSegments:
      nameSegments.length > 0
        ? nameSegments
        : [{ text: item.name, match: false }],
    rules: rules.join(" · "),
    difficulty: levels.join("–"),
    dots: Object.values(Difficulty).map((level) => level <= hardest),
    playing,
    taglineId: `${elementId}-tagline`,
    label: [
      item.name,
      item.parentName ? `variant of ${item.parentName}` : "",
      // Commas and "to", which a screen reader pauses at and says, where
      // the screen shows a dot and a dash, which it may skip.
      ...rules,
      levels.join(" to "),
      item.decks === 2 ? "2 decks" : "",
      playing ? "playing now" : "",
    ]
      .filter(Boolean)
      .join(", "),
  };
}

/**
 * Returns which of a game's rules the player may choose before dealing an
 * item of it: those it neither pins nor keeps for debugging.
 */
export function choosableOptions(
  options: readonly GameOptionSpec[],
  item: GameBrowserItem,
): readonly GameOptionSpec[] {
  return options.filter(
    (option) => !option.debugOnly && !(option.id in item.pinned),
  );
}

/**
 * Returns how a game plays: a named variant's own explanation from its
 * game's rules page, or else the page's goal, or the game's tagline where
 * the page isn't there.
 */
export function overviewOf(
  item: GameBrowserItem,
  doc: GameDocumentation | undefined,
): string {
  if (!doc) return item.tagline;
  if (item.parentName) {
    for (const [optionId, value] of Object.entries(item.pinned)) {
      const explanation = doc.settingsAndVariants
        .find((option) => option.optionId === optionId)
        ?.choicesExplanation.find((choice) => choice.value === value);
      if (explanation) return explanation.effect;
    }
  }
  return doc.summary.goal;
}

/** Returns a list with a value added if it was missing, or removed if not. */
export function toggled<T>(list: readonly T[], value: T): T[] {
  return list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];
}

/** Returns the rows of the games played most recently. */
function rowsOf(
  table: BrowserTable,
  items: readonly GameBrowserItem[],
  recent: readonly RecentGame[],
): BrowserRow[] {
  return recent.slice(0, RECENT_SHOWN).flatMap((game, index) => {
    const item = items.find((i) => isPlayedBy(i, game.gameId, game.values));
    return item
      ? [browserRow(table, `recent-${index}`, item, [], game.values)]
      : [];
  });
}

/** Names the rules a row deals by that its game lets the player choose. */
function rulesOf(
  table: BrowserTable,
  item: GameBrowserItem,
  values: GameOptionValues,
): readonly string[] {
  const options = choosableOptions(table.optionsOf(item.gameId), item);
  return options.flatMap((option) => {
    const choice = option.choices.find((c) => c.value === values[option.id]);
    return choice ? [choice.label] : [];
  });
}

/** Returns a titled run of rows. */
function section(
  id: string,
  name: string,
  rows: readonly BrowserRow[],
): BrowserSection {
  return { id, headingId: `game-browser-section-${id}`, name, rows };
}

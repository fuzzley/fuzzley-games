import type { PlayableGame } from "@/engine/tableau/session/playable_game";
import type { TableLayoutSpec } from "@/engine/render/layout/table_layout";
import type { ArrangedLayouts } from "@/engine/render/layout/board_layouts";

/**
 * Describes a value a rule option can take, and its name for a player.
 *
 * @template T The rule the game is handed, such as one of its variants.
 */
export interface GameOptionChoice<T = unknown> {
  /**
   * The number the choice is stored as, kept primitive so it round-trips
   * through storage, and kept stable so a saved preference still finds it.
   */
  readonly value: number;
  /** What the game is handed when this is chosen. */
  readonly rule: T;
  /** What the choice is called. */
  readonly label: string;
  /** What choosing it does, in a line, shown when the option is a list. */
  readonly description?: string;
}

/**
 * Describes a rule a game lets the player choose.
 *
 * @template T The rule the game is handed, which {@link optionRule} reads, so a
 *   game gets its own variant type while storage keeps a number.
 */
export interface GameOptionSpec<T = unknown> {
  /** Stable id, used for storage and for setting the value. */
  readonly id: string;
  /** What the option is called. */
  readonly label: string;
  /** A sentence explaining what choosing differently does. */
  readonly description?: string;
  /** The values on offer, in the order they are shown. */
  readonly choices: readonly GameOptionChoice<T>[];
  /**
   * How the choices are offered: side by side, or one to a row with each
   * choice's description in place of the option's.
   *
   * A list is for choices too many or too long to share a row of the
   * settings drawer.
   */
  readonly control?: "segmented" | "list";
  /** The stored value used when the player has expressed no preference. */
  readonly defaultValue: number;
  /** Whether this is a development aid rather than a rule a player picks. */
  readonly debugOnly?: boolean;
}

/** Maps each option id to its chosen value. */
export type GameOptionValues = Readonly<Record<string, number>>;

/**
 * Describes a game the application can put on the table: its name, its rules,
 * its grid, and how to deal one.
 *
 * Generic in the game it deals so the board registry can be checked against it.
 */
export interface CatalogEntry<TGame extends PlayableGame = PlayableGame> {
  /** Stable id, also the URL fragment that selects it. */
  readonly id: string;
  /** Name shown to a player. */
  readonly name: string;
  /** The rules this game lets the player choose. */
  readonly options: readonly GameOptionSpec[];
  /** The grid this game's board lies on, renderer-agnostic. */
  readonly layout: TableLayoutSpec;
  /**
   * How a player may arrange this game's board, on every shape of screen; a
   * game without it lies on {@link layout} everywhere.
   */
  readonly arrangement?: CatalogArrangement;
  /** Creates a dealt game playing by the given options. */
  create(values: GameOptionValues): CatalogSession<TGame>;
}

/**
 * Describes the grids a game's board lies on in every arrangement, and what the
 * settings drawer calls the piles the arrangement moves.
 */
export interface CatalogArrangement {
  /** The grids, on every shape of screen. */
  readonly layouts: ArrangedLayouts;
  /**
   * The piles that go at the top or the bottom, as a player calls them after
   * "the", such as "stock and foundations".
   */
  readonly pilesName: string;
  /**
   * The pile the side setting places, as a player calls it after "the", such
   * as "stock" or "free cells"; given exactly when the grids name a side pile.
   */
  readonly sideName?: string;
}

/** Holds a dealt game. */
export interface CatalogSession<TGame extends PlayableGame = PlayableGame> {
  readonly game: TGame;
}

/** Reads an option's stored value, falling back to its default. */
export function optionValue(
  values: GameOptionValues,
  spec: GameOptionSpec,
): number {
  const chosen = spec.choices.find(
    (choice) => choice.value === values[spec.id],
  );
  return chosen ? chosen.value : spec.defaultValue;
}

/** Reads the rule an option hands its game, falling back to its default. */
export function optionRule<T>(
  values: GameOptionValues,
  spec: GameOptionSpec<T>,
): T {
  const value = optionValue(values, spec);
  const chosen = spec.choices.find((choice) => choice.value === value);
  if (!chosen) throw new Error(`The option "${spec.id}" has no default.`);
  return chosen.rule;
}

/**
 * Builds an option whose stored default is the choice handing the game its own
 * default rule, so the two cannot disagree.
 *
 * @throws Error when no choice hands the game that rule.
 */
export function gameOption<T>(
  spec: Omit<GameOptionSpec<T>, "defaultValue"> & { readonly defaultRule: T },
): GameOptionSpec<T> {
  const { defaultRule, ...rest } = spec;
  const fallback = spec.choices.find((choice) => choice.rule === defaultRule);
  if (!fallback) {
    throw new Error(`The option "${spec.id}" does not offer its default.`);
  }
  return { ...rest, defaultValue: fallback.value };
}

/** Returns whether two sets of rule values agree on every rule. */
export function sameOptionValues(
  a: GameOptionValues,
  b: GameOptionValues,
): boolean {
  const ids = new Set([...Object.keys(a), ...Object.keys(b)]);
  return [...ids].every((id) => a[id] === b[id]);
}

/** Deals a game and holds it as a session. */
export function dealt<TGame extends PlayableGame>(
  game: TGame,
): CatalogSession<TGame> {
  game.startNewGame();
  return { game };
}

// Shared layout checks for wall games (`@fz/brick-wall` / `fz-wall-board`):
// the field's `PhaserBoard` description, page inspections for the game bar's
// title, Coming next panel and wall-field geometry, `BeforeLoad` state
// seeding, and pass naming.
//
// `inspectBarTitle()`, `inspectComingNext()` and `inspectWallField()` run in
// the page, sent as their source with `WALL_LAYOUT_HELPERS` (which
// `wallLayoutCheck()` passes automatically). This module imports only types
// from `./layout.ts` and `./page.ts`, keeping it lightweight for jsdom specs.

import {
  type BoardBox,
  type CanvasRect,
  PHASER_CANVAS_READY,
  type PhaserBoard,
  sidePanelDeck,
} from "./board_page.ts";
import type { BeforeLoad, LayoutCheck, LayoutProblem } from "./layout.ts";
import type { PageFunction } from "./page.ts";

/**
 * The wall field as `@fz/dev/layout` inspects a board drawn with Phaser: from
 * the lintel's top to the floor's band's bottom, with left and right side
 * panels shown both wherever the room spares them, or neither.
 */
export const WALL_FIELD: PhaserBoard = {
  name: "field",
  element: "fz-wall-board",
  drawnAt: "data-field",
  across: "--across",
  down: "--down",
  placeholder: ".placeholder .field",
  ring: ".ring",
  card: ".card",
  deck: sidePanelDeck(),
};

/**
 * Returns what is wrong with the game bar's title: cut short wherever the bar
 * shows it. It runs in the page, sent as its source, so it uses nothing from
 * outside itself.
 */
export function inspectBarTitle(): string[] {
  const title = document.querySelector("fz-game-bar .title");
  if (
    title &&
    !title.classList.contains("fz-visually-hidden") &&
    title.scrollWidth > title.clientWidth
  ) {
    return [
      `The bar cuts the game's name short: ${String(title.clientWidth)} of its ${String(title.scrollWidth)} CSS px show.`,
    ];
  }
  return [];
}

/**
 * Returns what is wrong with `fz-coming-next`, wherever the board shows it:
 * a row of its wall's picture cut in two, or extra empty space between the
 * level's name, its wall's picture and the words under it. It runs in the
 * page, sent as its source, so it uses nothing from outside itself.
 */
export function inspectComingNext(): string[] {
  const problems: string[] = [];
  const comingNext = document.querySelector("fz-coming-next");
  const rows = comingNext?.querySelector(".rows");
  const level = rows?.previousElementSibling;
  const words = rows?.nextElementSibling;
  const box = rows?.getBoundingClientRect();
  const shown = [...(rows?.children ?? [])]
    .map((row) => row.getBoundingClientRect())
    .filter((row) => box && row.left < box.right);
  const [first] = shown;
  if (comingNext && rows && level && words && box && first) {
    const gap = parseFloat(getComputedStyle(comingNext).rowGap) || 0;
    const rowGap = parseFloat(getComputedStyle(rows).rowGap) || 0;
    const room =
      shown.length < rows.children.length ? first.height + rowGap : 1;
    const top = Math.min(...shown.map((row) => row.top));
    const bottom = Math.max(...shown.map((row) => row.bottom));
    const above = Math.round(top - level.getBoundingClientRect().bottom - gap);
    const below = Math.round(words.getBoundingClientRect().top - bottom - gap);
    if (
      shown.some(
        (row) => row.top < box.top - 0.5 || row.bottom > box.bottom + 0.5,
      )
    ) {
      problems.push("Coming next cuts a row of its wall's picture in two.");
    }
    if (above > room) {
      problems.push(
        `Coming next leaves ${String(above)} CSS px empty between the level's name and its wall's picture.`,
      );
    }
    if (below > 1) {
      problems.push(
        `Coming next leaves ${String(below)} CSS px empty between its wall's picture and the words under it.`,
      );
    }
  }
  return problems;
}

/**
 * Returns what is wrong with a wall game's bar title, Coming next panel,
 * field unit and shape, room fill and wall row: on the row a level opens on
 * while waiting for its first shot, or on the row `window.keptWallRow` kept
 * it on over a paused run taken up.
 *
 * It runs in the page, sent with {@link WALL_LAYOUT_HELPERS} (which
 * {@link wallLayoutCheck} passes automatically).
 */
export function inspectWallField(field?: BoardBox): string[] {
  const problems: string[] = [...inspectBarTitle(), ...inspectComingNext()];
  const board = document.querySelector("fz-wall-board");
  if (!field || !board) return problems;

  // `COLUMNS`, `LEAST_DEPTH` and `MOST_DEPTH` in `@fz/brick-wall/rules/field`,
  // and `FLOOR_BAND` and `LINTEL` in `@fz/brick-wall/view/field_metrics`.
  const columns = 9;
  const fewestRows = 11;
  const mostRows = 22;
  const band = { least: 0.6, most: 1.1 };
  const lintel = { least: 0.5, most: 1 };
  const leastUnit = 24;

  if (field.unit < leastUnit) {
    problems.push(
      `The field's unit is ${String(field.unit)} CSS px, under ${String(leastUnit)}.`,
    );
  }

  /** Parses an `"x y width height"` attribute locally so no imported reader is rewritten by Vitest. */
  function parseRect(written: string | null): CanvasRect | null {
    const numbers = (written ?? "").trim().split(/\s+/).map(Number);
    const [
      x = Number.NaN,
      y = Number.NaN,
      width = Number.NaN,
      height = Number.NaN,
    ] = numbers;
    return numbers.length === 4 && numbers.every(Number.isFinite)
      ? { x, y, width, height }
      : null;
  }

  const style = getComputedStyle(board);
  const ratio = parseFloat(style.getPropertyValue("--pixel-ratio"));
  const drawn = parseRect(board.getAttribute("data-field"));
  // The board's own inspection reports a missing pixel ratio or field rect.
  if (!drawn || !Number.isFinite(ratio)) return problems;
  const room = parseRect(board.getAttribute("data-room"));
  // The panels' inspection reports a missing room rect.
  if (!room) return problems;

  /** Rounds down to a whole number, a hair under one counting as it. */
  function whole(size: number): number {
    return Math.floor(size + 1e-6);
  }

  const roomWidth = Math.round(room.width * ratio);
  const roomHeight = Math.round(room.height * ratio);
  const thinnest = band.least + lintel.least;
  const unit = Math.max(
    1,
    whole(Math.min(roomWidth / columns, roomHeight / (fewestRows + thinnest))),
  );
  const depth = Math.min(
    mostRows,
    Math.max(fewestRows, whole(roomHeight / unit - thinnest)),
  );
  const spare = Math.max(0, roomHeight / unit - depth - thinnest);
  const toBand = Math.min(spare, band.most - band.least);
  const toLintel = Math.min(spare - toBand, lintel.most - lintel.least);
  const asked = depth + thinnest + toBand + toLintel;
  const drawnUnit = field.unit * ratio;
  if (Math.abs(drawnUnit - unit) > 0.01) {
    problems.push(
      `The field's unit is ${String(drawnUnit)} device px, where its room, ${String(roomWidth)} × ${String(roomHeight)}, asks for ${String(unit)}.`,
    );
  }
  const laidDepth = Number(board.getAttribute("data-depth"));
  if (laidDepth !== depth) {
    problems.push(
      `The field is ${String(board.getAttribute("data-depth"))} rows deep, where its room asks for ${String(depth)}.`,
    );
  }
  const bandPx = whole((band.least + toBand) * unit);
  const lintelPx = Math.ceil((lintel.least + toLintel) * unit - 1e-6);
  const drawnBand = parseFloat(style.getPropertyValue("--band")) * ratio;
  const drawnLintel = parseFloat(style.getPropertyValue("--lintel")) * ratio;
  if (!Number.isFinite(drawnBand)) {
    problems.push("fz-wall-board gives no --band.");
  } else if (Math.abs(drawnBand - bandPx) > 0.01) {
    problems.push(
      `The floor's band is ${String(drawnBand)} device px, where the field's room asks for ${String(bandPx)}.`,
    );
  }
  if (!Number.isFinite(drawnLintel)) {
    problems.push("fz-wall-board gives no --lintel.");
  } else if (Math.abs(drawnLintel - lintelPx) > 0.01) {
    problems.push(
      `The lintel is ${String(drawnLintel)} device px, where the field's room asks for ${String(lintelPx)}.`,
    );
  }

  if (
    drawn.x < room.x - 0.01 ||
    drawn.y < room.y - 0.01 ||
    drawn.x + drawn.width > room.x + room.width + 0.01 ||
    drawn.y + drawn.height > room.y + room.height + 0.01
  ) {
    problems.push("The field runs out of its room.");
  }
  const leftAcross = roomWidth - Math.round(drawn.width * ratio);
  const leftDown = roomHeight - Math.round(drawn.height * ratio);
  if (depth > fewestRows && leftAcross >= columns) {
    problems.push(
      `The field, ${String(depth)} rows deep, leaves ${String(leftAcross)} device px of its room's width.`,
    );
  } else if (depth === fewestRows && leftDown >= Math.ceil(asked)) {
    problems.push(
      `The field, ${String(depth)} rows deep, leaves ${String(leftDown)} device px of its room's height.`,
    );
  }

  const outcome = board.getAttribute("data-outcome");
  const wall = board.getAttribute("data-wall");
  const keptRow: unknown = Reflect.get(window, "keptWallRow");
  if (keptRow === undefined) {
    problems.push("Nothing said which run the page shows.");
    return problems;
  }
  if (typeof keptRow === "number") {
    if (outcome !== "paused") {
      problems.push(
        `The run kept isn't taken up paused: it is ${String(outcome)}.`,
      );
    } else if (Number(wall) !== keptRow) {
      problems.push(
        `The wall stands on row ${String(wall)}, where the run kept it on ${String(keptRow)}.`,
      );
    }
    return problems;
  }
  // `thirdsOf()`'s `opensOn` in `@fz/brick-wall/rules/wall`: two jumps under the ceiling.
  const opensOn = laidDepth - 2 * Math.floor((laidDepth - 1) / 3);
  if (outcome !== "ready") {
    problems.push(
      `The level doesn't wait for its first shot: it is ${String(outcome)}.`,
    );
  } else if (Number(wall) !== opensOn) {
    problems.push(
      `The wall stands on row ${String(wall)}, where a level ${String(laidDepth)} rows deep opens on ${String(opensOn)}.`,
    );
  }
  return problems;
}

/** The page helpers {@link inspectWallField} calls by their names. */
export const WALL_LAYOUT_HELPERS: readonly PageFunction[] = [
  inspectBarTitle,
  inspectComingNext,
];

/**
 * Seeds `localStorage` entries, records `window.keptWallRow` (`null` for a
 * level waiting for its first shot, or the row number for a paused run), and
 * sets any extra `window` flags for a game's own inspection. It runs in the
 * page before its own scripts, sent as its source, so it uses nothing from
 * outside itself.
 */
export function keepWallState(
  entries: Readonly<Record<string, string>>,
  wallRow: number | null,
  flags: Readonly<Record<string, unknown>> = {},
): void {
  for (const [key, value] of Object.entries(entries)) {
    localStorage.setItem(key, value);
  }
  Reflect.set(window, "keptWallRow", wallRow);
  for (const [key, value] of Object.entries(flags)) {
    Reflect.set(window, key, value);
  }
}

/** Describes what a wall-game layout pass seeds before page scripts run. */
export interface WallPassOptions {
  /** Entries to store in `localStorage`, by key (such as a saved run and settings). */
  readonly stored?: Readonly<Record<string, string>>;
  /** The wall row expected on a paused run, or `null` for a level waiting for its first shot. */
  readonly wallRow: number | null;
  /** Extra `window` properties to set for a game's own inspection. */
  readonly flags?: Readonly<Record<string, unknown>>;
}

/**
 * Returns the {@link BeforeLoad} descriptor that seeds storage,
 * `window.keptWallRow`, and any extra `window` flags for a wall-game layout
 * pass.
 */
export function wallPassBefore({
  stored = {},
  wallRow,
  flags = {},
}: WallPassOptions): BeforeLoad<Parameters<typeof keepWallState>> {
  return { run: keepWallState, args: [stored, wallRow, flags] };
}

/** Returns layout problems with each shape labeled by its pass name. */
export function namedLayoutProblems(
  problems: readonly LayoutProblem[],
  pass: string,
): LayoutProblem[] {
  return problems.map(({ shape, problem }) => ({
    shape: `${shape}, ${pass}`,
    problem,
  }));
}

/** Customizes a wall game's {@link LayoutCheck}. */
export interface WallLayoutCheckOptions {
  /**
   * Replaces or wraps {@link inspectWallField}. When provided,
   * {@link inspectWallField} is automatically included in `helpers` so the
   * custom function can call `inspectWallField(box)`.
   */
  readonly inspect?: (box?: BoardBox) => string[];
  /** Extra helpers sent to the page alongside {@link WALL_LAYOUT_HELPERS}. */
  readonly helpers?: readonly PageFunction[];
  /** Custom ready timeout forwarded to {@link LayoutCheck.readyTimeoutMs}. */
  readonly readyTimeoutMs?: number;
}

/**
 * Returns a {@link LayoutCheck} for a wall game served at `url`, wired to
 * {@link WALL_FIELD}, {@link PHASER_CANVAS_READY}, {@link inspectWallField},
 * and {@link WALL_LAYOUT_HELPERS}.
 */
export function wallLayoutCheck(
  url: string,
  options: WallLayoutCheckOptions = {},
): LayoutCheck {
  const baseHelpers =
    options.inspect === undefined || options.inspect === inspectWallField
      ? WALL_LAYOUT_HELPERS
      : [...WALL_LAYOUT_HELPERS, inspectWallField];
  const helpers = [...new Set([...baseHelpers, ...(options.helpers ?? [])])];
  return {
    url,
    ready: PHASER_CANVAS_READY,
    board: WALL_FIELD,
    inspect: options.inspect ?? inspectWallField,
    helpers,
    ...(options.readyTimeoutMs === undefined
      ? {}
      : { readyTimeoutMs: options.readyTimeoutMs }),
  };
}

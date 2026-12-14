// Self-contained DOM functions sent into headless Chrome by `@fz/dev/check-report`
// to wait for a game, open bug reports, inspect report pictures, and test the
// `?debug` state loader. Imports only types so every function serializes
// cleanly via `Page.evaluateWith()`.

import type { PageFunction } from "./chrome.ts";

/** Describes a picture a report took, as the page read it back. */
export interface Picture {
  /** The PNG's size in bytes. */
  readonly bytes: number;
  readonly width: number;
  readonly height: number;
  /** How many colors it shows, counted to a limit. */
  readonly colors: number;
  /** How many colors each canvas's part of it shows. */
  readonly boards: readonly number[];
}

/** Describes a report the page couldn't open, or read, and why. */
export interface ReportFailure {
  readonly problem: string;
}

/**
 * Describes a report the page opened: how long it took to show, from the
 * press, its picture, and Open GitHub's link.
 */
export interface ReportRead {
  readonly ms: number;
  readonly picture: Picture | null;
  readonly url: string;
}

/** What opening a single bug report in the page came to. */
export type OpenedReport = ReportFailure | ReportRead;

/**
 * Describes what the loader made of a state: whether the game took it, what
 * the loader said where it didn't, and the question the game asked first.
 */
export interface Loading {
  readonly problem?: string;
  readonly asked?: string | null;
}

/**
 * Returns the name a screen reader gives an element, as far as the games'
 * controls and dialogs give one: its label, the text it is labelled by, its
 * text, or its title. It runs in the page.
 */
export function accessibleName(element: Element): string {
  const words = (text: string | null | undefined): string =>
    (text ?? "").replace(/\s+/g, " ").trim();
  const label = element.getAttribute("aria-label");
  if (label) return words(label);
  const labelledBy = element.getAttribute("aria-labelledby");
  if (labelledBy) {
    return words(
      labelledBy
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent)
        .join(" "),
    );
  }
  return words(element.textContent) || words(element.getAttribute("title"));
}

/**
 * Returns the first element under `root` that matches a selector, shows,
 * and has a name, or null. It runs in the page.
 */
export function shownNamed(
  root: ParentNode,
  selector: string,
  name: string,
): HTMLElement | null {
  for (const element of root.querySelectorAll(selector)) {
    if (
      element instanceof HTMLElement &&
      element.getClientRects().length > 0 &&
      accessibleName(element) === name
    ) {
      return element;
    }
  }
  return null;
}

/** Returns the open dialog with a name, or null. It runs in the page. */
export function openDialog(name: string): HTMLDialogElement | null {
  for (const dialog of document.querySelectorAll("dialog[open]")) {
    if (
      dialog instanceof HTMLDialogElement &&
      accessibleName(dialog) === name
    ) {
      return dialog;
    }
  }
  return null;
}

/**
 * Resolves to what `look` finds, once it finds something, looking every 10
 * milliseconds, or to null once `timeoutMs` has passed. It runs in the page.
 */
export function waitFor<T>(
  look: () => T | null,
  timeoutMs: number,
): Promise<T | null> {
  const end = performance.now() + timeoutMs;
  return new Promise((resolve) => {
    const again = (): void => {
      const found = look();
      if (found !== null) resolve(found);
      else if (performance.now() > end) resolve(null);
      else setTimeout(again, 10);
    };
    again();
  });
}

/**
 * Opens the settings, from their button or, where a game keeps them in its
 * bar's menu, from there, failing where it can't, and returns the drawer.
 * It runs in the page.
 */
export async function openSettings(
  timeoutMs: number,
): Promise<HTMLDialogElement> {
  let button = shownNamed(document, "button", "Settings");
  const menu = shownNamed(document, "button", "More actions");
  if (!button && menu) {
    menu.click();
    button = await waitFor(
      () => shownNamed(document, '[role="menuitem"]', "Settings"),
      timeoutMs,
    );
    if (!button) throw new Error("The bar's menu offers no Settings.");
  }
  if (!button) throw new Error("The page has no Settings button.");
  button.click();
  const drawer = await waitFor(() => openDialog("Settings"), timeoutMs);
  if (!drawer) throw new Error("The settings didn't open.");
  return drawer;
}

/**
 * Waits for the game to show, its Settings button there, or its bar's
 * More actions where it keeps them in that menu, and every canvas board
 * drawn or failed, then, once its fonts have loaded, gives it a
 * second and a half to settle, so the first picture's time isn't the
 * game's start's. It resolves to what went wrong, or to "" once the game
 * shows. It runs in the page.
 */
export async function waitForGame(
  ready: string,
  settled: string,
  timeoutMs: number,
): Promise<string> {
  const boards = (): number =>
    document.querySelectorAll("fz-phaser-canvas").length;
  const shown = await waitFor(
    () =>
      (shownNamed(document, "button", "Settings") ??
        shownNamed(document, "button", "More actions")) &&
      document.querySelectorAll(settled).length === boards()
        ? true
        : null,
    timeoutMs,
  );
  if (!shown) return "The game never showed.";
  if (document.querySelectorAll(ready).length < boards()) {
    return "A board failed to draw.";
  }
  await document.fonts.ready;
  await new Promise((done) => setTimeout(done, 1500));
  return "";
}

/**
 * Reads a picture back: its size, its dimensions, and how many colors it
 * shows, in all and in each canvas's part of the page. It counts colors
 * four bits a channel, and stops at a few, as it asks only whether the
 * picture is blank. It runs in the page.
 */
export async function readPicture(image: HTMLImageElement): Promise<Picture> {
  const blob = await (await fetch(image.src)).blob();
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("The page can't read the picture back.");
  context.drawImage(bitmap, 0, 0);
  const colorsIn = (
    x: number,
    y: number,
    width: number,
    height: number,
  ): number => {
    if (width < 1 || height < 1) return 0;
    const { data } = context.getImageData(x, y, width, height);
    const pixels = new Uint32Array(
      data.buffer,
      data.byteOffset,
      data.byteLength >>> 2,
    );
    const seen = new Set<number>();
    for (const pixel of pixels) {
      seen.add(pixel & 0xf0f0f0f0);
      if (seen.size >= 16) break;
    }
    return seen.size;
  };
  const boards = [...document.querySelectorAll("canvas")]
    .filter(
      (board) => !board.closest("dialog") && board.getClientRects().length > 0,
    )
    .map((board) => {
      const box = board.getBoundingClientRect();
      const left = Math.max(0, Math.round(box.left));
      const top = Math.max(0, Math.round(box.top));
      const right = Math.min(bitmap.width, Math.round(box.right));
      const bottom = Math.min(bitmap.height, Math.round(box.bottom));
      return colorsIn(left, top, right - left, bottom - top);
    });
  return {
    bytes: blob.size,
    width: bitmap.width,
    height: bitmap.height,
    colors: colorsIn(0, 0, bitmap.width, bitmap.height),
    boards,
  };
}

/**
 * Opens a report from the settings, as a player does, reads it, and closes
 * it again. It times the report from the press to its dialog showing, the
 * most its picture can have taken. It runs in the page.
 */
export async function openReport(timeoutMs: number): Promise<OpenedReport> {
  try {
    const drawer = await openSettings(timeoutMs);
    const button = shownNamed(drawer, "button", "Report a bug");
    if (!button) return { problem: "The settings offer no Report a bug." };
    const pressed = performance.now();
    button.click();
    const dialog = await waitFor(() => openDialog("Report a bug"), timeoutMs);
    const ms = performance.now() - pressed;
    if (!dialog) return { problem: "The report didn't open." };
    const link = [...dialog.querySelectorAll("a")].find((a) =>
      accessibleName(a).startsWith("Open GitHub"),
    );
    if (!link) return { problem: "The report has no Open GitHub link." };
    const image = dialog.querySelector("img");
    const picture = image ? await readPicture(image) : null;
    shownNamed(dialog, "button", "Close bug report")?.click();
    if (
      !(await waitFor(
        () => (openDialog("Report a bug") ? null : true),
        timeoutMs,
      ))
    ) {
      return { problem: "The report didn't close." };
    }
    return { ms, picture, url: link.href };
  } catch (error) {
    return { problem: error instanceof Error ? error.message : String(error) };
  }
}

/**
 * Pastes a state into the loader in the settings and loads it, answering
 * yes where the game asks first, then waits for the settings to close, as
 * a loaded state closes them, or for the loader to say why not. It runs in
 * the page.
 */
export async function loadState(
  state: string,
  timeoutMs: number,
): Promise<Loading> {
  try {
    const drawer = await openSettings(timeoutMs);
    // A game may load its debug menu as its settings first open.
    const label = await waitFor(
      () => shownNamed(drawer, "label", "Load game state"),
      timeoutMs,
    );
    const field = label instanceof HTMLLabelElement ? label.control : null;
    if (!(field instanceof HTMLTextAreaElement)) {
      return { problem: "The settings at ?debug offer no Load game state." };
    }
    const loader = field.closest("fz-bug-report-loader");
    const load = loader && shownNamed(loader, "button", "Load");
    if (!load) return { problem: "The loader has no Load button." };
    field.value = state;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    load.click();
    let asked: string | null = null;
    const said = await waitFor(() => {
      const question = document.querySelector(
        'dialog[open][role="alertdialog"]',
      );
      if (question && asked === null) {
        asked = accessibleName(question);
        [...question.querySelectorAll("button")].at(-1)?.click();
        return null;
      }
      const status = loader.querySelector('[role="status"]');
      const problem = (status?.textContent ?? "").trim();
      if (problem) return problem;
      return openDialog("Settings") ? null : "";
    }, timeoutMs);
    if (said === null) {
      return { problem: "The loader neither loaded the state nor said why." };
    }
    return said ? { problem: `The loader said: ${said}`, asked } : { asked };
  } catch (error) {
    return { problem: error instanceof Error ? error.message : String(error) };
  }
}

/** The helper functions the check's page functions call by their names. */
export const CHECK_REPORT_PAGE_HELPERS: readonly PageFunction[] = [
  accessibleName,
  shownNamed,
  openDialog,
  waitFor,
  openSettings,
  readPicture,
];

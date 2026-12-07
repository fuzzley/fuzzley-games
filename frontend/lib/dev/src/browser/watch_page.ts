// DevTools error and cross-origin request watcher shared by layout and bug
// report checks. Imports no Vite so CLI and browser helpers stay lazy.

import type { Page } from "./page.ts";

/** Formats each class of page problem collected by {@link watchPage}. */
export interface WatchPageFormat {
  /** Formats an uncaught `Runtime.exceptionThrown` event. */
  readonly exception?: (detail: string) => string;
  /** Formats a `Runtime.consoleAPICalled` `"error"` call. */
  readonly consoleError?: (message: string) => string;
  /** Formats a `Log.entryAdded` `"error"` entry. */
  readonly browserError?: (text: string, url?: string) => string;
  /** Formats a cross-origin `Network.requestWillBeSent` URL. */
  readonly crossOrigin?: (url: string) => string;
}

/** Options controlling what {@link watchPage} listens for and how it formats entries. */
export interface WatchPageOptions {
  /**
   * Allowed origin (such as `"http://127.0.0.1:9113"`). When set, `Network`
   * is enabled and requests to other origins (excluding `data:` and `blob:`)
   * are recorded.
   */
  readonly origin?: string;
  /** Custom message formatters; defaults match layout check wording. */
  readonly format?: WatchPageFormat;
}

/** Default formatters matching layout check messages. */
const DEFAULT_FORMAT: Required<WatchPageFormat> = {
  exception: (detail) => `Uncaught: ${detail}`,
  consoleError: (message) => `console.error: ${message}`,
  browserError: (text) => text,
  crossOrigin: (url) => `The page loaded from another origin: ${url}`,
};

/** Returns a field of an object DevTools sent, or undefined without one. */
function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null
    ? (Reflect.get(value, key) as unknown)
    : undefined;
}

/**
 * Starts watching a page over DevTools for uncaught exceptions,
 * `console.error` calls, browser error logs, and (when `origin` is given)
 * cross-origin network requests. Returns the live list that grows as events
 * arrive.
 */
export async function watchPage(
  page: Page,
  { origin, format = {} }: WatchPageOptions = {},
): Promise<string[]> {
  const fmt: Required<WatchPageFormat> = { ...DEFAULT_FORMAT, ...format };
  const noted: string[] = [];

  page.on("Runtime.exceptionThrown", (params) => {
    const details = field(params, "exceptionDetails");
    const thrown = field(field(details, "exception"), "description");
    noted.push(fmt.exception(String(thrown ?? field(details, "text"))));
  });

  page.on("Runtime.consoleAPICalled", (params) => {
    if (field(params, "type") !== "error") return;
    const args = field(params, "args");
    const words = Array.isArray(args)
      ? args.map((arg) =>
          String(field(arg, "value") ?? field(arg, "description")),
        )
      : [];
    noted.push(fmt.consoleError(words.join(" ")));
  });

  page.on("Log.entryAdded", (params) => {
    const entry = field(params, "entry");
    if (field(entry, "level") !== "error") return;
    const url = field(entry, "url");
    noted.push(
      fmt.browserError(
        String(field(entry, "text")),
        typeof url === "string" && url.length > 0 ? url : undefined,
      ),
    );
  });

  if (origin !== undefined) {
    page.on("Network.requestWillBeSent", (params) => {
      const requestUrl = field(field(params, "request"), "url");
      if (typeof requestUrl !== "string") return;
      const { protocol, origin: from } = new URL(requestUrl);
      if (protocol === "data:" || protocol === "blob:" || from === origin) {
        return;
      }
      noted.push(fmt.crossOrigin(requestUrl));
    });
  }

  await page.send("Runtime.enable");
  await page.send("Log.enable");
  if (origin !== undefined) await page.send("Network.enable");
  return noted;
}

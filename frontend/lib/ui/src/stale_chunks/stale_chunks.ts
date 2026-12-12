/**
 * The event Vite's build dispatches on the window when a lazy chunk, or a
 * file it needs, fails to load.
 */
const PRELOAD_ERROR = "vite:preloadError";

/**
 * What the key a tab notes the time of a page's last reload for a chunk
 * under starts with, the page's path following, so that the note outlives
 * the reload and one app's reload holds back no other's.
 */
const RELOAD_NOTE_KEY = "fz-stale-chunk-reload:";

/**
 * How long after one reload of a page for a chunk no other is made, in
 * milliseconds: a chunk still missing once the page has the newest build is
 * missing from that build.
 */
export const RELOAD_GAP_MS = 5 * 60_000;

/** The parts of the window that {@link reloadOnStaleChunks} uses, which a spec stands in for. */
export interface ReloadingPage {
  addEventListener(type: string, listener: (event: Event) => void): void;
  readonly navigator: { readonly onLine: boolean };
  readonly location: { readonly pathname: string; reload(): void };
  /** The tab's storage, which throws on the mere access where the browser refuses site data. */
  readonly sessionStorage: Pick<Storage, "getItem" | "setItem">;
}

/**
 * Reloads the page when a lazy chunk fails to load, as one does in a tab
 * left open across a deploy, which shipped its own chunks in their place.
 *
 * An app calls it once, in its `main.ts`, before it starts. The failure is
 * left to the app, which says it, where the browser is offline, where it
 * refuses session storage, or within {@link RELOAD_GAP_MS} of the page's
 * last reload for a chunk: a reload offline shows the browser's own error
 * page, and one for a chunk the newest build lacks would only reload
 * again. So a deploy that lands inside that time, after the one the page
 * reloaded for, gets no reload of that page until the time is up.
 */
export function reloadOnStaleChunks(page: ReloadingPage = window): void {
  page.addEventListener(PRELOAD_ERROR, () => {
    if (!page.navigator.onLine) return;
    const key = RELOAD_NOTE_KEY + page.location.pathname;
    const now = Date.now();
    try {
      const last = Number(page.sessionStorage.getItem(key));
      if (now - last < RELOAD_GAP_MS) return;
      page.sessionStorage.setItem(key, String(now));
    } catch {
      // Without a note that outlives the reload, nothing would stop the next.
      return;
    }
    page.location.reload();
  });
}

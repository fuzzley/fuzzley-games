// The functions a layout check runs in the page, each sent as its source, so
// each uses nothing from outside itself but those it is sent with, and the
// patience its waits are given; a screenshot script waits for its page to
// draw with settle() too.
// Only a browser runs the functions, so the specs' coverage leaves this file
// out, though its spec runs all but scrolling() in jsdom.

/**
 * Says how long a page is waited for: till both its least time and its
 * least frames have passed, as a page whose frames come slowly, as in a
 * Chrome drawing WebGL in software on a busy machine, does its work slowly,
 * or till its most time has, however few frames it drew, as a page that
 * stops drawing would be waited for forever.
 */
export interface Patience {
  /** The least time, in milliseconds. */
  readonly ms: number;
  /** The least frames the page draws. */
  readonly frames: number;
  /** The most time, in milliseconds. */
  readonly capMs: number;
}

/**
 * Returns the patience for work that takes a page some time at full speed:
 * that time, as many frames as it holds at 60 a second, the least a game
 * counts each frame as, and three times that time at most.
 */
export function patienceFor(ms: number): Patience {
  return { ms, frames: Math.ceil((ms * 60) / 1000), capMs: ms * 3 };
}

/** What a page's wait came to, how long it took and the frames drawn in it. */
export interface Settled {
  /**
   * `ready` once the page is ready, `failed` once it can never be, or
   * `timeout` once its patience has run out.
   */
  readonly outcome: "ready" | "failed" | "timeout";
  /** How long it waited, in whole milliseconds. */
  readonly ms: number;
  /** How many frames the page drew as it waited. */
  readonly frames: number;
}

/**
 * Resolves once the page matches a selector, its fonts have loaded and it
 * has drawn twice more, as `ready`; once it matches `failed` instead, as
 * `failed`; or once its patience has run out with neither matched, or its
 * most time with the page matched but no longer drawing, as `timeout`. It
 * runs in the page.
 *
 * It tests `failed` only once `ready` doesn't match, so a selector that
 * matches a failure on purpose, to read which way the page went, resolves
 * as ready.
 */
export function settle(
  ready: string,
  failed: string,
  patience: Patience,
): Promise<Settled> {
  return new Promise((resolve) => {
    const started = performance.now();
    let drawn = 0;
    let done = false;
    const settled = (outcome: Settled["outcome"]): void => {
      done = true;
      clearTimeout(cap);
      resolve({
        outcome,
        ms: Math.round(performance.now() - started),
        frames: drawn,
      });
    };
    const cap = setTimeout(() => {
      settled("timeout");
    }, patience.capMs);
    const look = (): void => {
      if (done) return;
      if (document.querySelector(ready)) {
        void document.fonts.ready.then(() => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              settled("ready");
            });
          });
        });
        return;
      }
      if (document.querySelector(failed)) {
        settled("failed");
        return;
      }
      if (
        performance.now() - started >= patience.ms &&
        drawn >= patience.frames
      ) {
        settled("timeout");
        return;
      }
      requestAnimationFrame(() => {
        drawn += 1;
        look();
      });
    };
    look();
  });
}

/**
 * Resolves, as `ready`, once a page whose window changed has drawn twice
 * since its patience's least time passed, and its least frames in all,
 * however long they take; or, as `timeout`, once its most time has passed.
 * It runs in the page.
 *
 * A game moves what follows the window only as it draws, so where its frames
 * come slowly, as in a Chrome drawing WebGL in software, time alone can run
 * out before it has.
 */
export function settleTurn(patience: Patience): Promise<Settled> {
  return new Promise((resolve) => {
    const started = performance.now();
    let drawn = 0;
    let drawnSince = 0;
    let done = false;
    const settled = (outcome: Settled["outcome"]): void => {
      done = true;
      clearTimeout(cap);
      resolve({
        outcome,
        ms: Math.round(performance.now() - started),
        frames: drawn,
      });
    };
    const cap = setTimeout(() => {
      settled("timeout");
    }, patience.capMs);
    const count = (): void => {
      if (done) return;
      drawn += 1;
      if (performance.now() - started >= patience.ms) drawnSince += 1;
      if (drawn >= patience.frames && drawnSince >= 2) {
        settled("ready");
        return;
      }
      requestAnimationFrame(count);
    };
    requestAnimationFrame(count);
  });
}

/** Says where a rectangle's edges lie in the window, in CSS px, as a `DOMRect` does. */
export interface Edges {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/**
 * Returns whether a rectangle lies inside another, or inside the window where
 * no other is given, to half a pixel.
 *
 * It runs in the page: a game's own inspection calls it by its name, sent
 * with it as one of the check's `helpers`.
 */
export function liesInside(
  inner: Edges,
  outer: Edges = { left: 0, top: 0, right: innerWidth, bottom: innerHeight },
): boolean {
  return (
    inner.left >= outer.left - 0.5 &&
    inner.top >= outer.top - 0.5 &&
    inner.right <= outer.right + 0.5 &&
    inner.bottom <= outer.bottom + 0.5
  );
}

/**
 * Returns whether two rectangles lie over each other, by more than half a
 * pixel both across and down.
 *
 * It runs in the page, as {@link liesInside} does.
 */
export function liesOver(one: Edges, other: Edges): boolean {
  return (
    one.left < other.right - 0.5 &&
    other.left < one.right - 0.5 &&
    one.top < other.bottom - 0.5 &&
    other.top < one.bottom - 0.5
  );
}

/**
 * Returns each control of the game bar that runs out of the window, where a
 * player can't reach it. It runs in the page, sent with {@link liesInside}.
 */
export function barOutOfWindow(): string[] {
  const problems: string[] = [];
  for (const control of document.querySelectorAll(
    "fz-game-bar button, fz-game-bar a",
  )) {
    const box = control.getBoundingClientRect();
    if (box.width === 0 || box.height === 0) continue;
    if (!liesInside(box)) {
      // Named as a screen reader names it: its label, its words, its tooltip.
      const name =
        control.getAttribute("aria-label") ??
        (control.textContent.trim() || (control.getAttribute("title") ?? ""));
      problems.push(`The bar's ${name} runs out of the window.`);
    }
  }
  return problems;
}

/**
 * Returns each button shown under a least size, in CSS px, across or down,
 * leaving out those the selector `except` matches, such as ones held to a
 * size of their own.
 *
 * It runs in the page: a game's own inspection calls it by its name, sent
 * with it as one of the check's `helpers`.
 */
export function inspectButtonSizes(least: number, except?: string): string[] {
  const problems: string[] = [];
  for (const button of document.querySelectorAll("button")) {
    if (except !== undefined && button.matches(except)) continue;
    const at = button.getBoundingClientRect();
    // A button out of sight, as in a closed dialog or menu, takes no room.
    if (at.width === 0 || at.height === 0) continue;
    if (at.width < least - 0.5 || at.height < least - 0.5) {
      // Named as a screen reader names it: its label, its words, its tooltip.
      const name =
        button.getAttribute("aria-label") ??
        (button.textContent.trim() || (button.getAttribute("title") ?? ""));
      problems.push(
        `The ${name} button is ${at.width} by ${at.height} CSS px, under ${least} across or down.`,
      );
    }
  }
  return problems;
}

/** Returns how the page scrolls, which a game's page never should. */
export function scrolling(): string[] {
  const page = document.scrollingElement ?? document.documentElement;
  const problems: string[] = [];
  if (page.scrollHeight > innerHeight) {
    problems.push(
      `The page scrolls: ${page.scrollHeight}px tall in a window ${innerHeight}px tall.`,
    );
  }
  if (page.scrollWidth > innerWidth) {
    problems.push(
      `The page scrolls: ${page.scrollWidth}px wide in a window ${innerWidth}px wide.`,
    );
  }
  return problems;
}

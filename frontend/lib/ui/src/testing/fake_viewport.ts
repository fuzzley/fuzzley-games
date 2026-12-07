import type { ColorMode } from "@fz/style/themes";
import { onTestFinished } from "vitest";

/**
 * Stands in for `window.matchMedia`, which jsdom lacks, answering width,
 * height and orientation queries against a size a spec sets, resolution
 * queries against the pixel ratio the window reports as each is asked, the
 * color scheme and motion queries as a light system's with no motion
 * preference until a spec says otherwise, and the pointer query as a
 * mouse's until a spec says it is a finger.
 */
export interface FakeViewport {
  /** Sets the viewport width and tells every live query about it. */
  setWidth(px: number): void;
  /** Sets the viewport width and height and tells every live query. */
  setSize(width: number, height: number): void;
  /**
   * Sets the display's pixel ratio, as a zoom or another display does,
   * which the window then reports, over any a spec spied, and tells every
   * live query.
   */
  setPixelRatio(ratio: number): void;
  /** Says whether the main pointer is a finger, and tells every live query. */
  setCoarsePointer(coarse: boolean): void;
  /** Sets the color scheme the system prefers, and tells every live query. */
  setColorScheme(scheme: ColorMode): void;
  /** Says whether the player asks for less motion, and tells every live query. */
  setReducedMotion(reduced: boolean): void;
  /**
   * Takes the fake back off the window, and the pixel ratio it set, before
   * the test finishes, as it does by itself once the test finishes, and does
   * nothing after the first time.
   */
  restore(): void;
}

/**
 * Holds what a fake answers against: the viewport's size, in CSS pixels,
 * the display's pixel ratio, whether its main pointer is a finger, the color
 * scheme the system prefers and whether the player asks for less motion.
 */
interface Display {
  width: number;
  height: number;
  pixelRatio: number;
  coarse: boolean;
  colorScheme: ColorMode;
  reducedMotion: boolean;
}

/** Holds what a spec sets of the display, all but its pixel ratio. */
type SetDisplay = Omit<Display, "pixelRatio">;

/** Records one query the code under test holds. */
interface FakeQuery {
  readonly query: string;
  readonly state: { matches: boolean };
  readonly listeners: Set<() => void>;
}

const CONDITION =
  /^\(\s*(max-width|max-height|orientation|resolution|pointer|prefers-color-scheme|prefers-reduced-motion)\s*:\s*([\w.-]+?)(dppx|px)?\s*\)$/;

/**
 * Returns whether a media query holds on a display: any of its comma-separated
 * alternatives, each true when all of its `and`-joined conditions are.
 *
 * @throws Error for a condition the fake does not understand.
 */
function evaluate(query: string, display: Display): boolean {
  return query.split(",").some((alternative) =>
    alternative.split(/\s+and\s+/).every((condition) => {
      const parsed = CONDITION.exec(condition.trim());
      if (!parsed) {
        throw new Error(`Fake viewport cannot answer: ${condition}`);
      }
      const [, feature, value] = parsed;
      switch (feature) {
        case "max-width":
          return display.width <= Number(value);
        case "max-height":
          return display.height <= Number(value);
        case "resolution":
          return display.pixelRatio === Number(value);
        case "pointer":
          return value === (display.coarse ? "coarse" : "fine");
        case "prefers-color-scheme":
          return value === display.colorScheme;
        case "prefers-reduced-motion":
          return value === (display.reducedMotion ? "reduce" : "no-preference");
        default:
          // As CSS reads it: a square viewport is portrait.
          return display.height >= display.width === (value === "portrait");
      }
    }),
  );
}

/**
 * Installs the fake at a starting size, in CSS pixels, on a display of the
 * pixel ratio the window reports, however a spec sets it, until the test
 * that installs it finishes; the height is tall enough by default that only
 * the width decides whether the viewport is compact.
 *
 * Install it in a test or a `beforeEach`, so the next test that asks for
 * none sees whatever `matchMedia` the window had before; in a `beforeAll` it
 * throws, since no test is running to finish.
 */
export function installFakeViewport(width: number, height = 900): FakeViewport {
  const queries: FakeQuery[] = [];
  const current: SetDisplay = {
    width,
    height,
    coarse: false,
    colorScheme: "light",
    reducedMotion: false,
  };
  /** Returns the display as it is now, at the ratio the window reports. */
  const now = (): Display => ({
    ...current,
    pixelRatio: window.devicePixelRatio,
  });
  const priorMatchMedia = Object.getOwnPropertyDescriptor(window, "matchMedia");
  // A window holds its own ratio, as a global holds its attributes.
  const windowRatio = Object.getOwnPropertyDescriptor(
    window,
    "devicePixelRatio",
  );

  let installed = true;
  let setRatio: (() => number) | null = null;
  const fakeMatchMedia = (query: string): MediaQueryList => {
    const state = { matches: evaluate(query, now()) };
    const listeners = new Set<() => void>();
    queries.push({ query, state, listeners });

    // Only what the code reads of it: a real MediaQueryList can't be built
    // outside the browser.
    return {
      media: query,
      // A getter, because the code reads `matches` again when it is told the
      // query changed rather than trusting the event.
      get matches(): boolean {
        return state.matches;
      },
      addEventListener: (_type: "change", listener: () => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: "change", listener: () => void) => {
        listeners.delete(listener);
      },
    } as unknown as MediaQueryList;
  };
  const restore = (): void => {
    if (!installed) return;
    installed = false;
    // Puts back only a `matchMedia` it still holds: an `afterEach`, which
    // runs first, may have restored a spy over the window's own already, and
    // that spy is what the fake found there.
    const heldMatchMedia = Object.getOwnPropertyDescriptor(
      window,
      "matchMedia",
    );
    if (heldMatchMedia?.value === fakeMatchMedia) {
      if (priorMatchMedia === undefined) {
        Reflect.deleteProperty(window, "matchMedia");
      } else {
        Object.defineProperty(window, "matchMedia", priorMatchMedia);
      }
    }
    // Puts back only a ratio it set and still holds: an `afterEach`, which
    // runs first, may have restored a spy over the window's own already,
    // and that spy is what the fake found there.
    const held = Object.getOwnPropertyDescriptor(window, "devicePixelRatio");
    if (windowRatio && held?.get === setRatio) {
      Object.defineProperty(window, "devicePixelRatio", windowRatio);
    }
  };
  // Before the window is touched, so a fake installed where no test runs
  // throws having changed nothing.
  onTestFinished(restore);

  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: fakeMatchMedia,
  });

  const change = (next: Partial<SetDisplay>): void => {
    Object.assign(current, next);
    for (const query of queries) {
      const matches = evaluate(query.query, now());
      if (matches === query.state.matches) continue;
      query.state.matches = matches;
      for (const listener of query.listeners) listener();
    }
  };

  return {
    setWidth(px: number): void {
      change({ width: px });
    },
    setSize(nextWidth: number, nextHeight: number): void {
      change({ width: nextWidth, height: nextHeight });
    },
    setPixelRatio(ratio: number): void {
      setRatio = () => ratio;
      Object.defineProperty(window, "devicePixelRatio", {
        configurable: true,
        get: setRatio,
      });
      change({});
    },
    setCoarsePointer(coarse: boolean): void {
      change({ coarse });
    },
    setColorScheme(colorScheme: ColorMode): void {
      change({ colorScheme });
    },
    setReducedMotion(reducedMotion: boolean): void {
      change({ reducedMotion });
    },
    restore,
  };
}

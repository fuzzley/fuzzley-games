import "@angular/compiler";
import "@testing-library/jest-dom/vitest";
import type { EnvironmentProviders, Provider } from "@angular/core";
import { TestBed, getTestBed } from "@angular/core/testing";
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from "@angular/platform-browser/testing";
import { configure } from "@testing-library/dom";
import { beforeEach } from "vitest";
import { installDialogPolyfill } from "./dialog_polyfill";

/** Configures what {@link setupAngularTests} installs for an Angular workspace's specs. */
export interface AngularTestSetupOptions {
  /**
   * Installs the native `<dialog>` polyfill onto `window`, which jsdom lacks.
   * Defaults to `true`; pass `false` where specs do not open modal dialogs.
   */
  readonly dialogs?: boolean;
  /**
   * Installs a ready `document.fonts` stub (`load()` resolves empty, `check()`
   * returns `true`) for workspaces whose boards wait on fonts. Defaults to
   * `false`.
   */
  readonly fonts?: boolean;
  /**
   * Returns providers configured before each test in `TestBed`, called fresh
   * per test so stateful providers such as `provideMemoryStorage()` do not
   * leak between tests.
   */
  readonly providers?: () => readonly (Provider | EnvironmentProviders)[];
}

/**
 * Installs a no-match `window.matchMedia` stub when jsdom lacks one, so
 * components and services always find `matchMedia` while
 * {@link installFakeViewport} can override and restore it per test.
 */
function installDefaultMatchMedia(target: Window & typeof globalThis): void {
  if ("matchMedia" in target) return;
  const noop = (): void => {
    // No-op: the default stub matches nothing and never fires changes.
  };
  Object.defineProperty(target, "matchMedia", {
    configurable: true,
    writable: true,
    value: (media: string): MediaQueryList => ({
      matches: false,
      media,
      onchange: null,
      // Angular CDK's `BreakpointObserver` still subscribes through the
      // legacy listener methods on `MediaQueryList`.
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      addListener: noop,
      // eslint-disable-next-line @typescript-eslint/no-deprecated
      removeListener: noop,
      addEventListener: noop,
      removeEventListener: noop,
      dispatchEvent: () => false,
    }),
  });
}

/**
 * Sets up an Angular workspace's jsdom Vitest environment: initializes
 * `TestBed`, loads `@angular/compiler` and jest-dom matchers, raises Testing
 * Library's `asyncUtilTimeout` to 3 s, installs a default `window.matchMedia`
 * stub, installs the `<dialog>` polyfill unless `dialogs` is `false`,
 * optionally stubs `document.fonts`, and configures per-test `providers` when
 * given.
 *
 * Import `@fz/ui/testing` first in `test-setup.ts`, before any other module
 * that loads `@angular/*`, so `@angular/compiler` is registered before Angular
 * runs its static initializers.
 */
export function setupAngularTests(options: AngularTestSetupOptions = {}): void {
  const { dialogs = true, fonts = false, providers } = options;

  getTestBed().initTestEnvironment(
    BrowserTestingModule,
    platformBrowserTesting(),
  );

  installDefaultMatchMedia(window);

  if (dialogs) {
    installDialogPolyfill(window);
  }

  if (fonts) {
    // jsdom has no fonts to load, which a board waits for before its scene
    // writes in them: the page's are there at once, and a spec makes one
    // arrive late by holding back `load()` and answering `check()`.
    Object.defineProperty(document, "fonts", {
      configurable: true,
      value: { load: () => Promise.resolve([]), check: () => true },
    });
  }

  // Testing Library's `findBy*` and `waitFor` give up after 1 s, which a busy
  // runner can take to render and settle a page. 3 s leaves a test with one
  // such wait room to fail inside its 5 s, with what the page showed.
  configure({ asyncUtilTimeout: 3_000 });

  if (providers) {
    beforeEach(() => {
      TestBed.configureTestingModule({ providers: [...providers()] });
    });
  }
}

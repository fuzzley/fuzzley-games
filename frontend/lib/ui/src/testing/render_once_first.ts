import type { EnvironmentProviders, Provider } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { beforeAll } from "vitest";

/**
 * Renders once in a `beforeAll()` (or custom `register` hook) of the describe
 * it is called in, given 30 s, then resets the TestBed, so the first test
 * doesn't compile every template the render shows, which on a busy runner can
 * take longer than a test is given.
 *
 * A setup file's `beforeEach()` runs only after it, so it takes the
 * providers that hands each test, `[]` where it hands none, beside any the
 * render needs. No test is running yet, so the render installs nothing that
 * lasts till a test ends, as `installFakeViewport()` does, which throws
 * there.
 *
 * @param register Registers the hook; defaults to Vitest's `beforeAll`.
 */
export function renderOnceFirst(
  render: () => Promise<unknown>,
  providers: readonly (Provider | EnvironmentProviders)[],
  register: (fn: () => Promise<void>, timeout: number) => void = beforeAll,
): void {
  register(async () => {
    TestBed.configureTestingModule({ providers: [...providers] });
    try {
      await render();
    } finally {
      TestBed.resetTestingModule();
    }
  }, 30_000);
}

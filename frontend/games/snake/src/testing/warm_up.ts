import { TestBed } from "@angular/core/testing";
import { testProviders } from "./test_providers";

/**
 * Renders once, with what the test setup hands each test, so Angular
 * compiles what the render shows before a spec file's first test rather
 * than in it, then resets the TestBed.
 *
 * Call it from a `beforeAll` given 30 s, with the file's own render helper:
 * a cold compile on a busy machine can outlast a test's 5 s.
 */
export async function warmUp(
  renderOnce: () => Promise<unknown>,
): Promise<void> {
  TestBed.configureTestingModule({ providers: testProviders() });
  try {
    await renderOnce();
  } finally {
    TestBed.resetTestingModule();
  }
}

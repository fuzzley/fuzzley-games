import { createRandom } from "@fz/core/random";
import type { MockInstance } from "vitest";

// A game deals from `Math.random` unless it is handed a source, so each test
// draws from a seeded one, and deals the same cards on every run.
let seeded: MockInstance<() => number> | undefined;

beforeEach(() => {
  seeded = vi.spyOn(Math, "random").mockImplementation(createRandom(1));
});

afterEach(() => {
  seeded?.mockRestore();
});

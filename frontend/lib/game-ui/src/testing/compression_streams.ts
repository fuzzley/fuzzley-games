import { afterEach, beforeEach, vi } from "vitest";

/** Describes the part of Node's `process` this needs, lacking Node's types. */
interface NodeProcess {
  getBuiltinModule(
    id: "node:stream/web",
  ): Pick<typeof globalThis, "CompressionStream" | "DecompressionStream">;
}

// The library's code is checked without Node's types, so Node's global
// `process` is declared here rather than imported.
declare const process: NodeProcess;

/**
 * Stands Node's compression streams in for the ones jsdom lacks, which a bug
 * report packs its state with, in each test of the spec file or `describe`
 * it is called in. After each test it takes off every global stubbed with
 * `vi.stubGlobal()`, one stubbed in a `beforeAll` too, so a spec that calls
 * it stubs its own globals in a test or a `beforeEach`.
 */
export function installCompressionStreams(): void {
  const streams = process.getBuiltinModule("node:stream/web");
  beforeEach(() => {
    vi.stubGlobal("CompressionStream", streams.CompressionStream);
    vi.stubGlobal("DecompressionStream", streams.DecompressionStream);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
}

/**
 * How long a spec waits, with `vi.waitFor()`, on a bug report it starts or
 * loads, which packs or unpacks the game's state with gzip: `vi.waitFor()`
 * gives up after 1 s, which a busy runner can take over that, and reads
 * none of Testing Library's settings.
 */
export const REPORT_WAIT = { timeout: 3000 } as const;

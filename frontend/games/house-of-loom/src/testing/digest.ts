// Canonical SHA-256 digest of structured test values, key-order-independent
// while distinguishing omitted keys from keys set to `undefined`.

import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isRecord } from "@fz/core/json";

/** Marker emitted when an object explicitly owns a key whose value is `undefined`. */
const EXPLICIT_UNDEFINED = { __undefined__: true } as const;

/**
 * The environment's name for the folder each digest's values are written
 * to, where it names one, so a digest a change moves is read through what
 * it stands for, as the `house-of-loom-testing` skill says.
 */
export const MARKS_OUT = "MARKS_OUT";

/** Returns a value with all nested record keys sorted and explicit `undefined` preserved. */
function canonicalOf(value: unknown): unknown {
  if (value === undefined) return EXPLICIT_UNDEFINED;
  if (Array.isArray(value)) return value.map(canonicalOf);
  if (isRecord(value)) {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalOf(value[key])]),
    );
  }
  return value;
}

/**
 * Returns the SHA-256 hex digest of values serialized in canonical key
 * order, one per line.
 *
 * Where the environment's `MARKS_OUT` names a folder, it also writes the
 * values there as `<digest>.txt`, each as indented JSON.
 */
export function canonicalDigest(values: readonly unknown[]): string {
  const canonical = values.map(canonicalOf);
  const payload = canonical.map((value) => JSON.stringify(value)).join("\n");
  const digest = createHash("sha256").update(payload).digest("hex");
  const folder = process.env[MARKS_OUT];
  if (folder !== undefined && folder !== "") {
    mkdirSync(folder, { recursive: true });
    writeFileSync(
      join(folder, `${digest}.txt`),
      `${canonical.map((value) => JSON.stringify(value, null, 2)).join("\n\n")}\n`,
    );
  }
  return digest;
}

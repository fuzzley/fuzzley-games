// Canonical SHA-256 digest of structured test values, key-order-independent
// while distinguishing omitted keys from keys set to `undefined`.

import { createHash } from "node:crypto";
import { isRecord } from "@fz/core/json";

/** Marker emitted when an object explicitly owns a key whose value is `undefined`. */
const EXPLICIT_UNDEFINED = { __undefined__: true } as const;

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

/** Returns the SHA-256 hex digest of values serialized in canonical key order, one per line. */
export function canonicalDigest(values: readonly unknown[]): string {
  const payload = values
    .map((value) => JSON.stringify(canonicalOf(value)))
    .join("\n");
  return createHash("sha256").update(payload).digest("hex");
}

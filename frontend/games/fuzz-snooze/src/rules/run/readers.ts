// Readers of a game's parts from JSON, where storage or a bug report kept
// them and an edit, or another build, may have changed anything. A reader is
// handed a value and its path in what was kept, such as "game.field.you",
// and throws an error naming the first part it can't trust.

import { trustedRecord, untrustedPart } from "@fz/core/json";
import { recordOf } from "@fz/core/records";

/** Returns a value from JSON as a part of a game, or throws an error naming the part by its path. */
export type Reader<T> = (value: unknown, path: string) => T;

/** Holds a reader for each part of a record, so a part the record gains fails to compile until it has one. */
export type Readers<T> = { readonly [K in keyof T]-?: Reader<T[K]> };

/** Returns a reader that takes a value as it is, once it passes a check. */
export function readerBy<T>(check: (value: unknown) => value is T): Reader<T> {
  return (value, path) => {
    if (!check(value)) throw untrustedPart(path);
    return value;
  };
}

/** Returns a reader of a record, which has each part it has a reader for and no other. */
export function recordReader<T extends object>(readers: Readers<T>): Reader<T> {
  const parts: readonly [string, Reader<unknown>][] = Object.entries(readers);
  const known = recordOf(
    parts.map(([part]) => part),
    () => true as const,
  );
  return (value, path) => {
    const record = trustedRecord(value, known, path);
    const read = parts.map(([part, readPart]) => [
      part,
      readPart(record[part], `${path}.${part}`),
    ]);
    // Each of T's parts is here, as the reader of its own type returned it.
    return Object.fromEntries(read) as T;
  };
}

/** Returns a reader of a list, which names an item by its index. */
export function listReader<T>(readItem: Reader<T>): Reader<T[]> {
  return (value, path) => {
    if (!Array.isArray(value)) throw untrustedPart(path);
    const items: readonly unknown[] = value;
    return items.map((item, at) => readItem(item, `${path}.${String(at)}`));
  };
}

/** Returns a reader of a part that may be null. */
export function nullOr<T>(read: Reader<T>): Reader<T | null> {
  return (value, path) => (value === null ? null : read(value, path));
}

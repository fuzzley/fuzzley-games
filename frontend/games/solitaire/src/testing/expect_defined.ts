/**
 * Returns a value a spec expects to be there, failing the spec where it is
 * undefined or null, where a `!` would hand the nothing on to fail later.
 */
export function expectDefined<T>(value: T | null | undefined): T {
  if (value === undefined || value === null) {
    throw new Error(`Expected a value, but found ${String(value)}.`);
  }
  return value;
}

/**
 * Returns what a map holds for a key a spec expects it to hold, failing the
 * spec where it holds nothing, or holds undefined.
 */
export function mustGet<K, V>(map: ReadonlyMap<K, V>, key: K): V {
  const value = map.get(key);
  if (value === undefined) {
    throw new Error(`Expected an entry for ${String(key)}, but found none.`);
  }
  return value;
}

import {
  type WritableSignal,
  assertInInjectionContext,
  inject,
  signal,
  untracked,
} from "@angular/core";
import {
  LocalStorageService,
  type StoredFields,
  type Unversioned,
} from "./local_storage.service";
import type { StoredAt } from "./stored_at";

/** Says where a stored signal keeps its value, and how it reads it back. */
export interface StoredSignalOptions<T> extends StoredAt {
  /**
   * Returns the value from what was stored, or the value a player starts
   * with from null, where nothing of this version was, or it was corrupt.
   */
  readonly read: (saved: StoredFields | null) => T;
}

/** Says too how a stored signal writes a value that isn't kept as it is, such as a set. */
export interface StoredSignalWriting<T> extends StoredSignalOptions<T> {
  /** Returns the fields a value is kept as. */
  readonly write: (value: T) => Unversioned;
}

/** Holds the value kept under a key, and keeps every change made to it. */
export interface StoredSignal<T> extends WritableSignal<T> {
  /**
   * Forgets what is kept under the key, and holds what `read` makes of
   * nothing: the value a player starts with.
   */
  forget(): void;
}

/**
 * Returns a signal of the value kept under a key, read as it is made, which
 * keeps every change made to it.
 *
 * It must be made in an injection context. Setting the value it holds keeps
 * nothing, and a change made elsewhere, such as in another tab, isn't read.
 */
export function storedSignal<T>(
  options: StoredSignalWriting<T>,
): StoredSignal<T>;
export function storedSignal<T extends Unversioned>(
  options: StoredSignalOptions<T>,
): StoredSignal<T>;
export function storedSignal<T>({
  key,
  version,
  read,
  write = asStored,
}: StoredSignalOptions<T> & Partial<StoredSignalWriting<T>>): StoredSignal<T> {
  assertInInjectionContext(storedSignal);
  const storage = inject(LocalStorageService);
  const stored = signal(read(storage.readVersioned(key, version)));

  const hold = stored.set.bind(stored);
  stored.set = (value: T): void => {
    if (Object.is(value, untracked(stored))) return;
    hold(value);
    storage.writeVersioned(key, version, write(value));
  };
  stored.update = (change: (value: T) => T): void => {
    stored.set(change(untracked(stored)));
  };
  const forget = (): void => {
    // First, so a read that falls back to an older entry under the key, as
    // one from before versions were stored does, finds none.
    storage.remove(key);
    hold(untracked(() => read(null)));
  };
  return Object.assign(stored, { forget });
}

/**
 * Returns a value as the fields it is kept as, which the overload of
 * {@link storedSignal} with no `write` holds to an object of fields with no
 * version among them.
 */
function asStored(value: unknown): Unversioned {
  return value as Unversioned;
}

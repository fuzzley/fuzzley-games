import { itemAt } from "@fz/core/records";

/**
 * Lists the things of one kind a frame draws, written over in place from
 * frame to frame, so a steady frame makes nothing.
 *
 * It keeps the records of the most it has held, of which the first
 * {@link count} are this frame's.
 */
export class Drawn<T> {
  private readonly records: T[] = [];
  private held = 0;

  /**
   * Starts with nothing to draw, given what makes a record, whose values its
   * writer sets, and what empties a record that holds a list of its own, as
   * it is handed out again.
   */
  constructor(
    private readonly blank: () => T,
    private readonly empty: (record: T) => void = () => undefined,
  ) {}

  /** How many things this frame draws. */
  get count(): number {
    return this.held;
  }

  /** Forgets the last frame's things, as the next is written. */
  clear(): void {
    this.held = 0;
  }

  /** Returns the record of one more thing to draw, for its writer to set every field of, as it still holds an older frame's. */
  add(): T {
    const record = (this.records[this.held] ??= this.blank());
    this.empty(record);
    this.held += 1;
    return record;
  }

  /** Returns the thing at a place in the order they were added, from 0, or throws for one past this frame's. */
  at(index: number): Readonly<T> {
    if (index >= this.held) {
      throw new RangeError(`The frame draws ${this.held}, none at ${index}.`);
    }
    return itemAt(this.records, index);
  }
}

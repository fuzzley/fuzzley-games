import { itemAt } from "@fz/core/records";

/**
 * Keeps what each frame draws some number of, such as sparks, made once
 * and handed out anew each frame, so a steady frame makes nothing.
 *
 * A painter calls `begin()`, then `next()` for each one the frame draws,
 * then `end()`, which hides what is left over from the frame before. One
 * handed out is as it was last left, hidden or not, so the painter shows it.
 */
export class DrawnPool<T> {
  private readonly items: T[];
  /** How many the frame under way has taken. */
  private taken = 0;
  /** How many the last frame took. */
  private drawn = 0;

  /** Makes so many, each from `make()`, which hands them over hidden; `hide()` hides one again. */
  constructor(
    count: number,
    private readonly make: () => T,
    private readonly hide: (item: T) => void,
  ) {
    this.items = Array.from({ length: count }, make);
  }

  /** Every one made, those the last frame drew first, in the order it took them. */
  get all(): readonly T[] {
    return this.items;
  }

  /** Begins a frame, which has taken none yet. */
  begin(): void {
    this.taken = 0;
  }

  /** Returns the next one for the frame to draw, making one more where it has taken them all. */
  next(): T {
    if (this.taken === this.items.length) this.items.push(this.make());
    return itemAt(this.items, this.taken++);
  }

  /** Ends the frame, hiding those the last frame took and this one didn't. */
  end(): void {
    for (let index = this.taken; index < this.drawn; index++) {
      this.hide(itemAt(this.items, index));
    }
    this.drawn = this.taken;
  }
}

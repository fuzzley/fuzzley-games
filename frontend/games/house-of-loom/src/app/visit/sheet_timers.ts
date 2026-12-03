// The timers a visit's sheet, or Your picture, waits on, each run at a
// time on its moment, all cleared at once as the sheet starts again, is
// dropped, or the page ends.

/** Holds the timers a visit's sheet, or Your picture, waits on, which it clears all at once. */
export class SheetTimers {
  private readonly pending = new Set<ReturnType<typeof setTimeout>>();

  /** Runs a function once a while has passed, at once where it has passed already. */
  after(ms: number, run: () => void): void {
    const timer = setTimeout(
      () => {
        this.pending.delete(timer);
        run();
      },
      Math.max(0, ms),
    );
    this.pending.add(timer);
  }

  /** Clears every timer not yet run. */
  clear(): void {
    for (const timer of this.pending) clearTimeout(timer);
    this.pending.clear();
  }
}

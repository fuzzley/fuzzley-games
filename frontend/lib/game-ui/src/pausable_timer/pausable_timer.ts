/**
 * Calls back once a wait has run in real time, standing still while it is
 * paused, as the card over an ended game waits while a dialog is open.
 */
export class PausableTimer {
  private timeout: ReturnType<typeof setTimeout> | undefined;
  /** What was left of the wait, in ms, as it last went on or was paused, or null while none is under way. */
  private leftMs: number | null = null;
  /** When the wait last went on, by `performance.now()`. */
  private since = 0;
  private paused = false;

  /** @param done What to call as each wait ends. */
  constructor(private readonly done: () => void) {}

  /** Starts a wait `ms` long, in place of any under way; while paused, it runs once unpaused. */
  start(ms: number): void {
    this.stop();
    this.leftMs = ms;
    if (!this.paused) this.goOn(ms);
  }

  /** Drops the wait under way, if there is one. */
  stop(): void {
    clearTimeout(this.timeout);
    this.leftMs = null;
  }

  /** Stands still, or goes on with what is left of the wait under way. */
  setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    if (this.leftMs === null) return;
    if (paused) {
      clearTimeout(this.timeout);
      this.leftMs -= performance.now() - this.since;
    } else {
      this.goOn(this.leftMs);
    }
  }

  private goOn(ms: number): void {
    this.since = performance.now();
    this.timeout = setTimeout(() => {
      this.leftMs = null;
      this.done();
    }, ms);
  }
}

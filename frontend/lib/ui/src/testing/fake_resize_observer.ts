import { afterEach, beforeEach, vi } from "vitest";

/**
 * Stands in for the browser's `ResizeObserver`, which jsdom lacks: a spec says
 * when what it watches was laid out anew.
 */
export class FakeResizeObserver implements ResizeObserver {
  /** Every one made since {@link watchResizes} last stood them in, in order. */
  static made: FakeResizeObserver[] = [];
  /** What it watches, each with the options it was asked to watch it with. */
  readonly watched = new Map<Element, ResizeObserverOptions | undefined>();

  constructor(private readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.made.push(this);
  }

  observe(target: Element, options?: ResizeObserverOptions): void {
    this.watched.set(target, options);
  }

  unobserve(target: Element): void {
    this.watched.delete(target);
  }

  disconnect(): void {
    this.watched.clear();
  }

  /**
   * Tells it what it watches was laid out anew, if it watches anything,
   * handing it the entries given, as a browser hands them after laying the
   * page out.
   */
  resized(entries: readonly Partial<ResizeObserverEntry>[] = []): void {
    if (this.watched.size > 0) {
      this.callback([...entries] as ResizeObserverEntry[], this);
    }
  }
}

/**
 * Stands {@link FakeResizeObserver} in for the browser's in each spec of the
 * describe it is called in, and puts back what the specs stubbed and spied on
 * after each.
 *
 * Its `afterEach` calls `vi.unstubAllGlobals()` and `vi.restoreAllMocks()`,
 * which also clears any globals or spies set in a `beforeAll`, so specs in the
 * same describe should stub and spy in the test or a `beforeEach`.
 */
export function watchResizes(): void {
  beforeEach(() => {
    FakeResizeObserver.made = [];
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  });

  afterEach(() => {
    FakeResizeObserver.made = [];
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
}

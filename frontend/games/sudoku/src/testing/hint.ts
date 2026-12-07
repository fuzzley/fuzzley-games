import { FakeResizeObserver } from "@fz/ui/testing";

/**
 * Reports pixel heights to the latest `FakeResizeObserver` in the order
 * `HintComponent` watches its elements: the hint's room, all its words, then
 * the short form.
 */
export function reportHintHeights(
  room: number,
  full: number,
  short: number,
): void {
  const observer = FakeResizeObserver.made.at(-1);
  if (!observer) {
    throw new Error("Expected HintComponent to observe its room.");
  }
  const heights = [room, full, short];
  observer.resized(
    [...observer.watched.keys()].map((target, i) => ({
      target,
      contentRect: new DOMRect(0, 0, 0, heights[i] ?? 0),
    })),
  );
}

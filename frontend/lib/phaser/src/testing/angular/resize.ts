import { FakeResizeObserver } from "@fz/ui/testing";
import { vi } from "vitest";
import type { DevicePixelSize } from "../../layout";

/**
 * Lays an element out at a size in CSS px, as a browser would, and tells
 * every fake observer that watches anything, handing it the element's size
 * in device pixels where the spec says the browser `counted` them.
 */
export function resize(
  element: Element,
  width: number,
  height: number,
  counted?: DevicePixelSize,
): void {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, width, height),
  );
  const entries: Partial<ResizeObserverEntry>[] = counted
    ? [
        {
          target: element,
          devicePixelContentBoxSize: [
            { inlineSize: counted.width, blockSize: counted.height },
          ],
        },
      ]
    : [];
  for (const observer of FakeResizeObserver.made) observer.resized(entries);
}

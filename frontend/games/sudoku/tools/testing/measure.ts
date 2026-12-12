/** A rectangle in CSS px from the window's top left. */
export type Box = readonly [
  left: number,
  top: number,
  width: number,
  height: number,
];

/** Measures an element as Chrome would, for a script's spec in jsdom. */
export function measure(
  element: Element,
  [left, top, width, height]: Box,
): void {
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(left, top, width, height),
  );
}

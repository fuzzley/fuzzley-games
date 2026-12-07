import { watchResizes } from "@fz/ui/testing";
import { resize } from "./resize";

/** Watches an element with the `ResizeObserver` the page has, collecting each batch of entries. */
function watch(
  element: Element,
  options?: ResizeObserverOptions,
): readonly unknown[][] {
  const heard: unknown[][] = [];
  const observer = new ResizeObserver((entries) => {
    heard.push(entries);
  });
  observer.observe(element, options);
  return heard;
}

describe("resize", () => {
  watchResizes();

  it("lays an element out at a size and tells what watches it", () => {
    const board = document.createElement("div");
    const heard = watch(board);

    resize(board, 320, 200);

    expect({
      box: board.getBoundingClientRect(),
      heard,
    }).toEqual({ box: new DOMRect(0, 0, 320, 200), heard: [[]] });
  });

  it("hands what watches it the element's device pixels where the browser counted them", () => {
    const board = document.createElement("div");
    const heard = watch(board, { box: "device-pixel-content-box" });

    resize(board, 412, 915, { width: 1082, height: 2402 });

    expect(heard).toEqual([
      [
        {
          target: board,
          devicePixelContentBoxSize: [{ inlineSize: 1082, blockSize: 2402 }],
        },
      ],
    ]);
  });
});

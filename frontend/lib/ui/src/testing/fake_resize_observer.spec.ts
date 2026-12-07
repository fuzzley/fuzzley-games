import { FakeResizeObserver, watchResizes } from "./fake_resize_observer";

/** Watches an element with the `ResizeObserver` the page has, recording each callback's entries and observer. */
function watch(
  element: Element,
  options?: ResizeObserverOptions,
): {
  readonly observer: ResizeObserver;
  readonly heard: unknown[][];
  readonly senders: ResizeObserver[];
} {
  const heard: unknown[][] = [];
  const senders: ResizeObserver[] = [];
  const observer = new ResizeObserver((entries, sender) => {
    heard.push(entries);
    senders.push(sender);
  });
  observer.observe(element, options);
  return { observer, heard, senders };
}

describe("FakeResizeObserver", () => {
  watchResizes();

  it("stands in for the page's ResizeObserver, keeping each one made in order", () => {
    const first = watch(document.createElement("div")).observer;
    const second = watch(document.createElement("div")).observer;

    expect(FakeResizeObserver.made).toEqual([first, second]);
  });

  it("keeps what it watches, with the options it was asked to watch it with", () => {
    const board = document.createElement("div");
    const rail = document.createElement("div");
    const { observer } = watch(board, { box: "device-pixel-content-box" });

    observer.observe(rail);

    expect([...FakeResizeObserver.made[0]!.watched]).toEqual([
      [board, { box: "device-pixel-content-box" }],
      [rail, undefined],
    ]);
  });

  it("hands on the entries and itself as what it watches is laid out anew", () => {
    const { observer, heard, senders } = watch(document.createElement("div"));
    const entry = { contentRect: new DOMRect(0, 0, 320, 200) };

    FakeResizeObserver.made[0]!.resized([entry]);

    expect(heard).toEqual([[entry]]);
    expect(senders).toEqual([observer]);
  });

  it("hands on an empty list by default when resized is called with no entries", () => {
    const { heard } = watch(document.createElement("div"));

    FakeResizeObserver.made[0]!.resized();

    expect(heard).toEqual([[]]);
  });

  it("drops only the unobserved element while keeping other watched elements active", () => {
    const board = document.createElement("div");
    const rail = document.createElement("div");
    const { observer, heard } = watch(board);
    observer.observe(rail);

    observer.unobserve(board);
    FakeResizeObserver.made[0]!.resized();

    expect([...FakeResizeObserver.made[0]!.watched.keys()]).toEqual([rail]);
    expect(heard).toEqual([[]]);
  });

  it("says nothing once every element is unobserved or the observer disconnects", () => {
    const board = document.createElement("div");
    const rail = document.createElement("div");
    const kept = watch(board);
    const left = watch(board);
    left.observer.observe(rail);
    const disconnected = watch(board);
    disconnected.observer.observe(rail);

    left.observer.unobserve(board);
    left.observer.unobserve(rail);
    disconnected.observer.disconnect();
    for (const observer of FakeResizeObserver.made) observer.resized();

    expect([kept.heard, left.heard, disconnected.heard]).toEqual([
      [[]],
      [],
      [],
    ]);
  });
});

describe("watchResizes", () => {
  watchResizes();

  it("stands the fake in for ResizeObserver and restores globals, spies, and recorded observers after each spec", () => {
    const board = document.createElement("div");
    // Registered in the spec, so it runs after the describe's afterEach teardown.
    onTestFinished(() => {
      const { width, height } = board.getBoundingClientRect();
      expect({
        observer: typeof globalThis.ResizeObserver,
        extraStub: "__fzWatchResizesTestStub" in globalThis,
        made: FakeResizeObserver.made,
        size: [width, height],
      }).toEqual({
        observer: "undefined",
        extraStub: false,
        made: [],
        size: [0, 0],
      });
    });

    vi.stubGlobal("__fzWatchResizesTestStub", true);
    vi.spyOn(board, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, 320, 200),
    );
    watch(board);

    expect(globalThis.ResizeObserver).toBe(FakeResizeObserver);
    expect(FakeResizeObserver.made).toHaveLength(1);
  });

  describe("when observers were created before the test", () => {
    beforeAll(() => {
      new FakeResizeObserver(() => {});
    });

    watchResizes();

    it("clears previously recorded observers before each test starts", () => {
      expect(FakeResizeObserver.made).toEqual([]);
    });
  });
});

// @vitest-environment jsdom
import { takeUp } from "./take_up.mjs";

describe("takeUp", () => {
  /** How a canvas makes its context before `takeUp()` has it keep what it drew. */
  const getContext = Object.getOwnPropertyDescriptor(
    HTMLCanvasElement.prototype,
    "getContext",
  );

  // `takeUp()` presses on an interval, which on real timers would run on
  // after a spec, and after the file's page is gone.
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
    if (getContext) {
      Object.defineProperty(
        HTMLCanvasElement.prototype,
        "getContext",
        getContext,
      );
    }
    localStorage.clear();
    document.documentElement.removeAttribute("data-taken");
  });

  it("keeps each entry storage keeps of the game, and says which shelf the page shows", () => {
    takeUp(
      { "house-of-loom-game": "{}", "house-of-loom-progress": "[]" },
      { tab: "Clingers", swatches: true },
    );

    expect({
      game: localStorage.getItem("house-of-loom-game"),
      progress: localStorage.getItem("house-of-loom-progress"),
      shelf: Reflect.get(window, "keptShelf") as unknown,
    }).toEqual({
      game: "{}",
      progress: "[]",
      shelf: { tab: "Clingers", swatches: true },
    });
  });

  /** Has the page show buttons by their ids, and returns the ids of those pressed, in the order pressed. */
  function pressesOf(...ids: readonly string[]): () => readonly string[] {
    const pressed: string[] = [];
    for (const id of ids) {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<button id="${id}">${id}</button>`,
      );
      document.querySelector(`#${id}`)?.addEventListener("click", () => {
        pressed.push(id);
      });
    }
    return () => pressed;
  }

  /** What the specs press: Done, once the stage is drawn. */
  const DONE_ONCE_DRAWN = { button: "#done", once: "#drawn" } as const;

  /** Returns whether the page's root is marked taken. */
  const taken = (): boolean =>
    document.documentElement.hasAttribute("data-taken");

  it("presses no button given before the page shows what it waits for, and marks nothing taken", () => {
    const presses = pressesOf("done");

    takeUp({}, { tab: "Hats", swatches: false }, [DONE_ONCE_DRAWN]);
    vi.advanceTimersByTime(1000);

    expect({ pressed: presses(), taken: taken() }).toEqual({
      pressed: [],
      taken: false,
    });
  });

  it("presses the button given once, once the page shows later what it waits for, then marks the page taken", () => {
    const presses = pressesOf("done");
    takeUp({}, { tab: "Hats", swatches: false }, [DONE_ONCE_DRAWN]);
    vi.advanceTimersByTime(300);
    document.body.insertAdjacentHTML("beforeend", '<div id="drawn"></div>');

    vi.advanceTimersByTime(1000);

    expect({ pressed: presses(), taken: taken() }).toEqual({
      pressed: ["done"],
      taken: true,
    });
  });

  it("presses each button given once, in turn, where it is given nothing else to wait for", () => {
    const presses = pressesOf("done", "hat", "start");
    takeUp({}, { tab: "Hats", swatches: false }, [
      { button: "#start" },
      { button: "#hat" },
      { button: "#done" },
    ]);

    vi.advanceTimersByTime(1000);

    expect(presses()).toEqual(["start", "hat", "done"]);
  });

  it("presses the button it turns with while the button given isn't there, and the button once it is", () => {
    const presses = pressesOf("next");
    document.querySelector("#next")?.addEventListener("click", () => {
      if (presses().length === 2) {
        document.body.insertAdjacentHTML(
          "beforeend",
          '<button id="star">star</button>',
        );
        document.querySelector("#star")?.addEventListener("click", () => {
          document.body.dataset["pressed"] = "star";
        });
      }
    });
    takeUp({}, { tab: "Rug", swatches: true }, [
      { button: "#star", turn: "#next" },
    ]);

    vi.advanceTimersByTime(1000);

    expect({
      turned: presses().length,
      pressed: document.body.dataset["pressed"],
      taken: taken(),
    }).toEqual({ turned: 2, pressed: "star", taken: true });
  });

  it("waits, pressing nothing, while neither the button given nor the one it turns with is there", () => {
    const presses = pressesOf("done");
    takeUp({}, { tab: "Rug", swatches: true }, [
      { button: "#star", turn: "#next" },
      { button: "#done" },
    ]);

    vi.advanceTimersByTime(1000);

    expect({ pressed: presses(), taken: taken() }).toEqual({
      pressed: [],
      taken: false,
    });
  });

  it("marks the page taken at once where it is given no button to press", () => {
    takeUp({}, { tab: "Hats", swatches: false });

    vi.advanceTimersByTime(100);

    expect(taken()).toBe(true);
  });

  it("has a canvas drawn with WebGL keep what it drew, and leaves any other's options as they were", () => {
    const asked = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(null);
    takeUp({}, { tab: "Hats", swatches: false });
    const canvas = document.createElement("canvas");

    canvas.getContext("webgl2", { antialias: true });
    canvas.getContext("webgl");
    canvas.getContext("2d", { alpha: false });

    expect(asked.mock.calls).toEqual([
      ["webgl2", { antialias: true, preserveDrawingBuffer: true }],
      ["webgl", { preserveDrawingBuffer: true }],
      ["2d", { alpha: false }],
    ]);
  });
});

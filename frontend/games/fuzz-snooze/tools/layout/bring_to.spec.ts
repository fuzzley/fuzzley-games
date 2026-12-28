// @vitest-environment jsdom
import { PHASER_CANVAS_READY } from "@fz/dev/layout";
import { type Press, bringTo } from "./bring_to.mjs";
import { NOTHING, STAND } from "./testing/stands";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  localStorage.clear();
  Reflect.deleteProperty(window, "stand");
  Reflect.deleteProperty(window, "most");
});

describe("bringTo()", () => {
  /** What the pass holds the page to. */
  const held = { stand: STAND, most: NOTHING };

  /** What the page heard, in order: a button's press by its words, and each key with how it went. */
  let heard: string[];

  /** Runs the page's frames, so many of them. */
  async function frames(count: number): Promise<void> {
    await vi.advanceTimersByTimeAsync(16 * count);
  }

  /** Lays out a page whose sky has drawn, unless told not yet, under the card it starts from. */
  function layOpening(state = "ready"): void {
    document.body.innerHTML = `
      <app-board>
        <fz-phaser-canvas data-state="${state}"></fz-phaser-canvas>
        <app-board-card>
          <button> Play </button><button> How to play </button>
        </app-board-card>
      </app-board>
      <app-line></app-line>`;
    heard = [];
    for (const button of document.querySelectorAll("button")) {
      button.addEventListener("click", () => {
        heard.push(button.textContent.trim());
      });
    }
    for (const type of ["keydown", "keyup"] as const) {
      document.querySelector("app-board")?.addEventListener(type, (event) => {
        if (event instanceof KeyboardEvent) heard.push(`${type} ${event.code}`);
      });
    }
  }

  /** Returns the Paused card's Resume, whose press is heard. */
  function resumeButton(): HTMLButtonElement {
    const button = document.createElement("button");
    button.textContent = "Resume";
    button.addEventListener("click", () => {
      heard.push("Resume");
    });
    return button;
  }

  /** Brings the page to stand, by presses, an entry in its storage. */
  function bring(presses: readonly Press[]): void {
    bringTo({ "an-entry": "kept" }, held, presses, PHASER_CANVAS_READY);
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => {
        callback(0);
      }, 16),
    );
    layOpening();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps what storage is to hold, and says what the page is held to, before a frame is drawn", () => {
    bring([]);

    expect({
      entry: localStorage.getItem("an-entry"),
      stand: Reflect.get(window, "stand") as unknown,
      most: Reflect.get(window, "most") as unknown,
    }).toEqual({ entry: "kept", ...held });
  });

  it("presses nothing until the sky has drawn", async () => {
    layOpening("loading");
    bring(["Play"]);

    await frames(5);

    expect(heard).toEqual([]);
  });

  it("makes each press once, as the page comes to take it", async () => {
    bring(["Play", "Space", "Resume"]);

    await frames(3);
    const opening = [...heard];
    document.querySelector("app-line")?.append(document.createElement("p"));
    await frames(3);
    const waiting = [...heard];
    document.querySelector("app-board-card")?.replaceChildren(resumeButton());
    await frames(3);

    expect({ opening, waiting, paused: heard }).toEqual({
      opening: ["Play"],
      waiting: ["Play", "keydown Space"],
      paused: ["Play", "keydown Space", "Resume"],
    });
  });
});

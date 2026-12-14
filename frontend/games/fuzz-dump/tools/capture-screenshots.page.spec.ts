// @vitest-environment jsdom
// The page `dropAndHold()` and `boardFootOnPage()` run in, apart from the
// script's other specs, since jsdom breaks the Vite config they import.
import {
  STEADY_FRAME_MS,
  type SteadyClock,
  steadyFrames,
} from "@fz/dev/page-helpers";
import { boardFootOnPage, dropAndHold } from "./capture-screenshots.mjs";

describe("dropAndHold", () => {
  /** The frame the clump is dropped on, and how many the page is held into the drop. */
  const DROP_AT = 4;
  const IN = 2;

  /** Describes a page on the clock of steady frames, and what its board heard, with the frame it heard each in. */
  interface BoardPage {
    readonly clock: SteadyClock;
    readonly heard: readonly string[];
  }

  /** Whether the page's frames still run. */
  let drawing = false;

  /**
   * Lays out a page of the game taken up under a card, Paused unless told
   * which, with the bar's score and rows, its frames drawn every
   * {@link STEADY_FRAME_MS} of the spec's fake clock as Phaser asks for
   * them, on {@link steadyFrames}' clock. Resume on the card swaps it for
   * the count's, which goes 2 frames on, unless told the count stays; the
   * board, as it hears Space, fills 4 rows.
   */
  function boardPage({ card = "Paused", countStays = false } = {}): BoardPage {
    document.body.innerHTML = `
      <fz-game-bar><dl>
        <div><dt>Score</dt><dd>2,300</dd></div>
        <div><dt>Rows</dt><dd class="rows">16</dd></div>
      </dl></fz-game-bar>
      <app-board>
        <div class="card"><p class="card-title">${card}</p><button>Resume</button></div>
      </app-board>`;
    let drawn = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) =>
      setTimeout(() => {
        callback((drawn += STEADY_FRAME_MS));
      }, STEADY_FRAME_MS),
    );
    vi.stubGlobal("performance", { now: () => 0 });
    steadyFrames(STEADY_FRAME_MS);
    const clock = Reflect.get(window, "steadyClock") as SteadyClock;
    drawing = true;
    const ask = (): void => {
      if (drawing) window.requestAnimationFrame(ask);
    };
    ask();
    const heard: string[] = [];
    const board = document.querySelector("app-board");
    document.querySelector("button")?.addEventListener("click", () => {
      heard.push(`Resume at frame ${String(clock.frame)}`);
      const shown = document.querySelector(".card");
      if (shown) shown.innerHTML = '<p class="number">3</p>';
      if (!countStays) {
        setTimeout(() => shown?.remove(), 2 * STEADY_FRAME_MS);
      }
    });
    for (const type of ["keydown", "keyup"]) {
      board?.addEventListener(type, (event) => {
        if (!(event instanceof KeyboardEvent)) return;
        // Phaser reads `keyCode`, which `dropAndHold()` gives the event it makes.
        const keyCode = String(Reflect.get(event, "keyCode"));
        heard.push(
          `${type} ${event.code} ${keyCode} at frame ${String(clock.frame)}`,
        );
        const rows = document.querySelector(".rows");
        if (type === "keydown" && rows) rows.textContent = "20";
      });
    }
    return { clock, heard };
  }

  // The frames, and the waits dropAndHold() makes between them, run only as
  // the spec moves the clock on, so no test's result hangs on how soon a
  // busy machine runs a timer.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    drawing = false;
    vi.unstubAllGlobals();
    Reflect.deleteProperty(window, "steadyClock");
    document.body.innerHTML = "";
  });

  it("presses Resume, drops the clump by Space once the count is done, and holds the page the frames into the drop", async () => {
    const page = boardPage();

    const dropping = dropAndHold(DROP_AT, IN);
    await vi.runAllTimersAsync();

    expect({
      held: await dropping,
      heard: page.heard,
      heldAfter: page.clock.heldAfter,
    }).toEqual({
      held: {
        paused: true,
        counted: true,
        held: true,
        score: "2,300",
        rows: "20",
      },
      heard: [
        "Resume at frame 0",
        "keydown Space 32 at frame 4",
        "keyup Space 32 at frame 4",
      ],
      heldAfter: DROP_AT + IN,
    });
  });

  it("drops nothing while the count still shows", async () => {
    const page = boardPage({ countStays: true });

    const dropping = dropAndHold(DROP_AT, IN);
    await vi.runAllTimersAsync();

    expect({ held: await dropping, heard: page.heard }).toEqual({
      held: {
        paused: true,
        counted: false,
        held: true,
        score: "2,300",
        rows: "16",
      },
      heard: ["Resume at frame 0"],
    });
  });

  it("presses nothing on a game not taken up paused, and holds nothing", async () => {
    const page = boardPage({ card: "Game over" });

    const held = await dropAndHold(DROP_AT, IN);

    expect({ held, heard: page.heard }).toEqual({
      held: {
        paused: false,
        counted: false,
        held: false,
        score: "2,300",
        rows: "16",
      },
      heard: [],
    });
  });
});

describe("boardFootOnPage", () => {
  /**
   * Lays out a board drawn 10 CSS px in and 20 down on a canvas that lies
   * 400 in and 600 down the page: its squares 30 CSS px, 10 across and 16
   * down, with rails 6 wide beside them and a floor 6 deep under them, as
   * the board writes them, but for what a test leaves out.
   */
  function layBoard({
    canvas = true,
    board = "10 20 312 486",
    squares = "16 20 300 480",
  } = {}): void {
    document.body.innerHTML = `
      ${canvas ? "<fz-phaser-canvas><canvas></canvas></fz-phaser-canvas>" : ""}
      <app-board data-board="${board}" data-squares="${squares}"></app-board>`;
    const drawn = document.querySelector("canvas");
    if (drawn) {
      vi.spyOn(drawn, "getBoundingClientRect").mockReturnValue(
        new DOMRect(400, 600, 300, 560),
      );
    }
  }

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("returns the board's foot on the page, rail to rail, from the rows asked for down to the floor's foot", () => {
    layBoard();

    expect(boardFootOnPage(6, 10)).toEqual({
      left: 410,
      top: 920,
      width: 312,
      height: 186,
    });
  });

  it.each([
    ["no canvas", { canvas: false }],
    ["a board that doesn't say where it lies", { board: "" }],
    ["a board that doesn't say where its squares lie", { squares: "" }],
  ])("returns none for %s", (_what, laid) => {
    layBoard(laid);

    expect(boardFootOnPage(6, 10)).toBeNull();
  });
});

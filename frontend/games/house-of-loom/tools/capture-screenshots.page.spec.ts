// @vitest-environment jsdom
// The page `describeStage()` runs in, apart from the script's other specs,
// since jsdom breaks the Vite config they import.
import { describeStage } from "./capture-screenshots.mjs";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("describeStage", () => {
  /** Lays out a page whose stage drew as it says, with the clingers' shelf open, its well where the stage lies. */
  function stagePage(state: string, well: boolean): void {
    document.body.innerHTML = `
      <app-stage>
        <fz-phaser-canvas data-state="${state}">
          ${well ? '<div class="well"></div>' : ""}
        </fz-phaser-canvas>
      </app-stage>
      <app-shelves>
        <button class="tab" aria-selected="false"><span class="word">Hats</span></button>
        <button class="tab" aria-selected="true"><span class="word">Clingers</span></button>
      </app-shelves>`;
    const element = document.querySelector(".well");
    if (element) {
      vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
        new DOMRect(352, 109, 576, 576),
      );
    }
  }

  it("says, once the placeholder has faded, the stage's state, the shelf open and where the stage lies", async () => {
    vi.useFakeTimers();
    stagePage("ready", true);

    const describing = describeStage();
    await vi.advanceTimersByTimeAsync(800);

    expect(await describing).toEqual({
      state: "ready",
      shelf: "Clingers",
      stage: { left: 352, top: 109, width: 576, height: 576 },
    });
  });

  it("says no stage where its well is missing", async () => {
    vi.useFakeTimers();
    stagePage("failed", false);

    const describing = describeStage();
    await vi.advanceTimersByTimeAsync(800);

    expect(await describing).toEqual({
      state: "failed",
      shelf: "Clingers",
      stage: null,
    });
  });
});

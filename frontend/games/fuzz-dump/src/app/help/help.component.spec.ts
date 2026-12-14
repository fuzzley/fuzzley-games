import { TestBed } from "@angular/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { testProviders } from "../../testing/test_providers";
import { SettingsService } from "../settings/settings.service";
import { HelpComponent } from "./help.component";

/** Renders How to play, open. */
async function renderHelp(): Promise<void> {
  await render(HelpComponent, { inputs: { open: true } });
}

/** Returns the names of the controls table's columns, as a screen reader hears them. */
function columns(): readonly string[] {
  return within(screen.getByRole("table", { name: "Controls" }))
    .getAllByRole("columnheader")
    .map((header) => header.textContent.trim());
}

/** Returns a row of the controls table, by its name. */
function rowOf(name: string): HTMLElement {
  const row = screen.getByRole("rowheader", { name }).closest("tr");
  if (row === null) throw new Error(`The row ${name} is in no table row.`);
  return row;
}

/** Returns what each cell of a row of the controls table says, by the row's name, its spaces as a browser shows them. */
function cellsOf(name: string): readonly string[] {
  return within(rowOf(name))
    .getAllByRole("cell")
    .map((cell) => cell.textContent.replace(/\s+/gu, " ").trim());
}

/** Returns what each paragraph of How to play says, its spaces as a browser shows them. */
function paragraphs(): readonly string[] {
  return within(screen.getByRole("dialog", { name: "How to play" }))
    .getAllByRole("paragraph")
    .map((paragraph) => paragraph.textContent.replace(/\s+/gu, " ").trim());
}

describe("HelpComponent", () => {
  renderOnceFirst(renderHelp, testProviders());

  it("stays shut until asked to open", async () => {
    await render(HelpComponent, { inputs: { open: false } });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks to close at its close button", async () => {
    const closed = vi.fn();
    await render(HelpComponent, { inputs: { open: true }, on: { closed } });

    await userEvent.click(
      screen.getByRole("button", { name: "Close How to play" }),
    );

    expect(closed).toHaveBeenCalledOnce();
  });

  it("says the whole game in the design's three paragraphs", async () => {
    await renderHelp();

    expect(paragraphs().slice(0, 3)).toEqual([
      "Clumps of fuzzballs fall into the board. Move and turn each clump so it fits. When you fill a row from wall to wall, it clears. If a clump has no room to come in, the game is over.",
      "Waiting shows the clumps still to come, in no order. The fuzzballs your clump will land on look up at it. They smile if it fits with no gap.",
      "Clearing rows builds static. When the meter is full, you can press Shake. Every fuzzball lets go and tumbles down into the holes.",
    ]);
  });

  it("says how the pocket, the score and chains work, after the controls", async () => {
    await renderHelp();

    expect(paragraphs().slice(3)).toEqual([
      "Pocket. Press Pocket to tuck the clump away for later. If a clump is already in the pocket, they swap. You can use it once for each clump you place.",
      "Score. If you drop a clump, you score 1 point for each row it falls. If a shake clears rows, each row scores 50 times the level. Every 10 rows, the level goes up and clumps fall faster. The more rows you clear at once, the more they score.",
      "Chains. When rows clear, any group of fuzzballs with nothing under it falls until it lands. If that fills a row, it clears too. The second clear in a chain scores double, the third triple, and so on.",
    ]);
  });

  it("sets out the points for each count of rows cleared at once", async () => {
    await renderHelp();

    expect(
      within(screen.getByRole("table", { name: "Score" }))
        .getAllByRole("row")
        .map((row) =>
          Array.from(row.children, (cell) => cell.textContent.trim()),
        ),
    ).toEqual([
      ["Rows at once", "Points, times the level"],
      ["1", "100"],
      ["2", "300"],
      ["3", "600"],
      ["4", "1,000"],
    ]);
  });

  describe("the controls", () => {
    it("show the keys and every way to play by touch where there is room", async () => {
      await renderHelp();

      expect(columns()).toEqual(["Keys", "Swipe", "Tap a column", "Buttons"]);
    });

    it("show the keys and the way to play by touch chosen on a compact screen", async () => {
      installFakeViewport(390, 844);
      await renderHelp();

      TestBed.inject(SettingsService).update({ touch: "tap" });
      TestBed.tick();

      expect(columns()).toEqual(["Keys", "Tap a column"]);
    });

    it.each([
      ["Move", ["← →", "Drag sideways", "Tap a column", "← →"]],
      ["Turn", ["↑ or X", "Tap", "Turn", "Turn"]],
      ["Turn back", ["Z or Ctrl", "Tap 3 times", "Turn 3 times", "↺"]],
      ["Move down", ["↓", "Drag down", "", "↓"]],
      [
        "Drop",
        [
          "Space",
          "Flick down",
          "Tap a column the clump is in, or Drop",
          "Drop",
        ],
      ],
      ["Pocket", ["C or Shift", "Swipe up, or Pocket", "Pocket", "Pocket"]],
      ["Shake", ["S", "Shake", "Shake", "Shake"]],
      ["Pause", ["P or Esc", "Pause", "Pause", "Pause"]],
    ])("say how to %s", async (name, cells) => {
      await renderHelp();

      expect(cellsOf(name)).toEqual(cells);
    });

    it("name each key in a key cap", async () => {
      await renderHelp();

      expect(
        within(rowOf("Turn"))
          .getAllByText(/^(↑|X)$/u)
          .map((key) => key.tagName),
      ).toEqual(["KBD", "KBD"]);
    });

    it("drop by no swipe where Flick to drop is off", async () => {
      await renderHelp();

      TestBed.inject(SettingsService).update({ flickToDrop: false });
      TestBed.tick();

      expect(cellsOf("Drop")[1]).toBe("");
    });
  });
});

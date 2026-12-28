import { TestBed } from "@angular/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { render, screen } from "@testing-library/angular";
import type { TouchWay } from "../../view/input/touch";
import type { ShownField } from "../board/shown_field";
import { LineComponent } from "./line.component";

/** A game well under way, with nothing to say. */
const UNDER_WAY: ShownField = {
  score: 1240,
  wave: 4,
  newFlock: null,
  cleared: false,
  waitsTo: null,
  charge: 40,
};

/** Renders the line of a game under way, some of it changed. */
async function renderLine(
  change: Partial<ShownField>,
  {
    way = "drag",
    inPlay = true,
  }: { readonly way?: TouchWay; readonly inPlay?: boolean } = {},
): Promise<void> {
  await render(LineComponent, {
    inputs: { shown: { ...UNDER_WAY, ...change }, way, inPlay, runs: 0 },
  });
}

/** Returns what the line says, or null for nothing. */
function said(): string | null {
  return screen.queryByRole("paragraph")?.textContent ?? null;
}

/** Returns what a screen reader was last told. */
function announced(): string {
  return TestBed.inject(AnnouncerService).message();
}

describe("LineComponent", () => {
  it("says which keys start the game while it holds still", async () => {
    await renderLine({ waitsTo: "start", newFlock: "Rolling over" });

    expect(said()).toBe("Press ← or → to start.");
  });

  it("says they resume it after a pause", async () => {
    await renderLine({ waitsTo: "resume" });

    expect(said()).toBe("Press ← or → to resume.");
  });

  it.each([
    ["drag", "Drag to start."],
    ["buttons", "Tap an arrow to start."],
    ["tap", "Tap to start."],
  ] as const)("says what starts it by touch: %s", async (way, words) => {
    installFakeViewport(390, 844).setCoarsePointer(true);

    await renderLine({ waitsTo: "start" }, { way });

    expect(said()).toBe(words);
  });

  it("names the flock a wave brings, over Jolt being ready", async () => {
    await renderLine({ newFlock: "Rolling over", charge: 100 });

    expect(said()).toBe("Wave 4: Rolling over");
  });

  it("says a wave is cleared, over Jolt being ready", async () => {
    await renderLine({ cleared: true, charge: 100 });

    expect(said()).toBe("Wave 4 cleared!");
  });

  it("says Jolt is ready once your static is full", async () => {
    await renderLine({ charge: 100 });

    expect(said()).toBe("Jolt ready");
  });

  it.each([
    ["Jolt being ready", { charge: 100 }, true],
    ["anything else", { cleared: true }, false],
  ])("says %s in the color of static: $2", async (_what, change, ready) => {
    await renderLine(change);

    expect(screen.getByRole("paragraph").classList.contains("ready")).toBe(
      ready,
    );
  });

  it("says nothing while your static builds", async () => {
    await renderLine({ charge: 99 });

    expect(said()).toBeNull();
  });

  it("says nothing while the game takes no steering, as under a card", async () => {
    await renderLine({ waitsTo: "start", charge: 100 }, { inPlay: false });

    expect(said()).toBeNull();
  });

  it("has a screen reader say what goes on with the game, as nothing else does", async () => {
    installFakeViewport(390, 844).setCoarsePointer(true);

    await renderLine({ waitsTo: "resume" }, { way: "buttons" });

    expect(announced()).toBe("Tap an arrow to resume.");
  });

  it("has it name the keys, which it may not read as arrows", async () => {
    await renderLine({ waitsTo: "start" });

    expect(announced()).toBe("Press Left or Right to start.");
  });

  it("has it say nothing of the rest, which the game does", async () => {
    await renderLine({ newFlock: "Rolling over", charge: 100 });

    expect(announced()).toBe("");
  });

  it("has it say nothing under a card", async () => {
    await renderLine({ waitsTo: "start" }, { inPlay: false });

    expect(announced()).toBe("");
  });
});

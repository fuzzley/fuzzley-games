import { render, screen } from "@testing-library/angular";
import type { ShownField } from "../board/shown_field";
import { LineComponent } from "./line.component";
import type { Prompt } from "./prompt";

/** A game well under way, with nothing to say. */
const UNDER_WAY: ShownField = {
  score: 1240,
  wave: 4,
  newFlock: null,
  cleared: false,
  waitsTo: null,
  charge: 40,
};

/** What asks for the move that starts the game. */
const TO_START: Prompt = { shown: "Tap to start.", said: "Said to start." };

/** Renders the line of a game under way, some of it changed. */
async function renderLine(
  change: Partial<ShownField>,
  {
    prompt = null,
    inPlay = true,
  }: { readonly prompt?: Prompt | null; readonly inPlay?: boolean } = {},
): Promise<void> {
  await render(LineComponent, {
    inputs: { shown: { ...UNDER_WAY, ...change }, prompt, inPlay },
  });
}

/** Returns what the line says, or null for nothing. */
function said(): string | null {
  return screen.queryByRole("paragraph")?.textContent ?? null;
}

describe("LineComponent", () => {
  it("asks for the move that starts the game, over naming its flock", async () => {
    await renderLine(
      { waitsTo: "start", newFlock: "Rolling over" },
      { prompt: TO_START },
    );

    expect(said()).toBe("Tap to start.");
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
    await renderLine({ charge: 100 }, { inPlay: false });

    expect(said()).toBeNull();
  });
});

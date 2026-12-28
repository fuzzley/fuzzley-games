import { shellSpecProviders } from "@fz/game-ui/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen, within } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { KINDS, SLEEPER_KINDS } from "../../rules/flocks/kinds";
import { PINNED_TUNING } from "../../rules/tuning";
import { PICTURES } from "../../testing/pictures";
import type { Pictures } from "../../view/art/pictures";
import type { TouchWay } from "../../view/input/touch";
import { HelpComponent } from "./help.component";

/** Renders How to play, open, for a way to slide by touch, with the pictures given or none. */
async function renderHelp(
  way: TouchWay = "drag",
  pictures: Pictures | null = null,
): Promise<void> {
  await render(HelpComponent, { inputs: { open: true, way, pictures } });
}

/** Returns an element's text, its runs of white space each one space. */
function textOf(element: Element): string {
  return element.textContent.replace(/\s+/gu, " ").trim();
}

/** Returns each row of a table its name names, as its cells' text joined by " | ". */
function rowsOf(name: string): readonly string[] {
  return within(screen.getByRole("table", { name }))
    .getAllByRole("row")
    .map((row) => Array.from(row.children, textOf).join(" | "));
}

/** Returns the catalog's entries, in its order. */
function sleepyheads(): readonly HTMLElement[] {
  return within(
    screen.getByRole("region", { name: "Sleepyheads" }),
  ).getAllByRole("listitem");
}

describe("HelpComponent", () => {
  renderOnceFirst(() => renderHelp(), shellSpecProviders());

  it("stays shut until asked to open", async () => {
    await render(HelpComponent, { inputs: { open: false, way: "drag" } });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks to close at its close button", async () => {
    const closed = vi.fn();
    await render(HelpComponent, {
      inputs: { open: true, way: "drag" },
      on: { closed },
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Close How to play" }),
    );

    expect(closed).toHaveBeenCalledOnce();
  });

  it("says the goal, what you do and how the game ends, then what a player will wonder about", async () => {
    await renderHelp();

    expect(
      within(screen.getByRole("dialog", { name: "How to play" }))
        .getAllByRole("paragraph")
        .map(textOf),
    ).toEqual([
      "Wake the sleepyheads before they land on your rug. Slide under them and send up sparks. A spark wakes the first sleepyhead it hits. A Deep sleeper takes 2 sparks. When the whole flock is awake, the next wave comes. If a sleepyhead in the flock reaches your rug, the game is over.",
      "Static. Sliding builds static, and your fur stands up. When your static is full, press Jolt. A jolt wakes the first sleepyhead above you, then spreads to every touching sleepyhead of the same kind. Each of them scores double.",
      "Yawns. If a yawn reaches you or a sleepyhead lands on you, you get drowsy for a moment. You slow down, your sparks stop and you lose your static. A spark pops a yawn.",
      "The last 3. The last 3 sleepyheads of a flock roll out one after another. If you wake a sleepyhead in the air, it scores 100.",
      "Score. The higher a sleepyhead is when you wake it, the more it scores.",
    ]);
  });

  it("gives every control, by keys and by touch", async () => {
    await renderHelp();

    expect(rowsOf("Controls")).toEqual([
      " | Keys | Touch",
      "Slide | ← → or A D | Drag",
      "Spark | Hold Space | Touch and hold",
      "Jolt | X or ↑ | Jolt",
      "Pause | P or Esc | Pause",
    ]);
  });

  it.each<[TouchWay, string]>([
    ["tap", "Slide | ← → or A D | Tap where to go"],
    ["buttons", "Slide | ← → or A D | Hold an arrow"],
  ])("says how to slide by touch with %s chosen", async (way, row) => {
    await renderHelp(way);

    expect(rowsOf("Controls")).toContain(row);
  });

  it("names each key in a key cap", async () => {
    await renderHelp();

    // A key cap is no role of its own, so the dialog's are found by their tag.
    const caps = screen.getByRole("dialog").querySelectorAll("kbd");

    expect(Array.from(caps, textOf)).toEqual([
      "←",
      "→",
      "A",
      "D",
      "Space",
      "X",
      "↑",
      "P",
      "Esc",
    ]);
  });

  it("lists each kind of sleepyhead with what it does, in the order the waves bring them in", async () => {
    await renderHelp();

    expect(sleepyheads().map(textOf)).toEqual([
      "Light sleeper. Wakes with 1 spark.",
      "Yawner. Sends down yawns. Wakes with 1 spark.",
      "Deep sleeper. Wakes with 2 sparks, and scores double.",
      "Tumbler. Rolls out of the flock and lands on your rug. Push it or use a jolt to wake it.",
      "Sinker. Pulls the flock down faster until you wake it.",
    ]);
  });

  it("shows no pictures before the scene has drawn them", async () => {
    await renderHelp();

    expect(screen.queryAllByRole("presentation")).toHaveLength(0);
  });

  it("shows each sleepyhead's picture beside its name", async () => {
    await renderHelp("drag", PICTURES);

    expect(
      sleepyheads().map((entry) =>
        within(entry).getByRole("presentation").getAttribute("src"),
      ),
    ).toEqual(SLEEPER_KINDS.map((kind) => PICTURES.sleepers[kind]));
  });

  it("sets out what each wake and a cleared wave score", async () => {
    await renderHelp();

    expect(rowsOf("Score")).toEqual([
      "A sleepyhead | 10 to 50",
      "A Deep sleeper | Double",
      "With a jolt | Double",
      "In the air | 100",
      "On your rug | Always 10",
      "A cleared wave | 100 for each wave so far",
    ]);
  });

  it("says double of what the rules score twice over", () => {
    expect([KINDS.deep.worth, PINNED_TUNING.joltTimes]).toEqual([2, 2]);
  });
});

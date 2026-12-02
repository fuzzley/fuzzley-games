import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { CakeDye } from "../../testing/made_up/cake";
import { type Swatch, SwatchesComponent } from "./swatches.component";

/** The made-up cake's 5 dyes, as its swatches offer them. */
const CAKE_SWATCHES: readonly Swatch<CakeDye>[] = [
  { id: "cream", name: "Cream", color: "#f4ead5" },
  { id: "berry", name: "Berry", color: "#b8336a" },
  { id: "lemon", name: "Lemon", color: "#f2d64b" },
  { id: "mint", name: "Mint", color: "#7fd1ae" },
  { id: "cocoa", name: "Cocoa", color: "#6b4a3a" },
];

/** Renders the swatches with a dye in use, in rows, and returns the dyes chosen and a user to drive them. */
async function renderSwatches(
  value: CakeDye,
  rows?: number,
): Promise<{ chosen: CakeDye[]; user: UserEvent }> {
  const chosen: CakeDye[] = [];
  await render(SwatchesComponent<CakeDye>, {
    inputs: {
      swatches: CAKE_SWATCHES,
      value,
      label: "Ribbon color",
      ...(rows === undefined ? {} : { rows }),
    },
    on: { chosen: (dye: CakeDye) => chosen.push(dye) },
  });
  return { chosen, user: userEvent.setup() };
}

/** Returns the swatch a dye's name names. */
function swatch(name: string): HTMLElement {
  return screen.getByRole("radio", { name });
}

/** Returns the group of swatches. */
function group(): HTMLElement {
  return screen.getByRole("radiogroup", { name: "Ribbon color" });
}

describe("SwatchesComponent", () => {
  it("offers each dye as a radio named by its name, in order, in a group named by its label", async () => {
    await renderSwatches("mint");

    expect(screen.getAllByRole("radio")).toEqual([
      swatch("Cream"),
      swatch("Berry"),
      swatch("Lemon"),
      swatch("Mint"),
      swatch("Cocoa"),
    ]);
    expect(group()).toBeInTheDocument();
  });

  it("fills each swatch with its dye's color", async () => {
    await renderSwatches("mint");

    expect(swatch("Berry").style.getPropertyValue("--dye")).toBe("#b8336a");
  });

  it("checks the dye in use, and no other", async () => {
    await renderSwatches("lemon");

    expect(
      screen
        .getAllByRole("radio")
        .map((each) => each.getAttribute("aria-checked")),
    ).toEqual(["false", "false", "true", "false", "false"]);
  });

  it("emits a swatch's dye as it is clicked", async () => {
    const { chosen, user } = await renderSwatches("lemon");

    await user.click(swatch("Cocoa"));

    expect(chosen).toEqual(["cocoa"]);
  });

  it("emits the dye in use as its swatch is clicked, for the game to decide", async () => {
    const { chosen, user } = await renderSwatches("lemon");

    await user.click(swatch("Lemon"));

    expect(chosen).toEqual(["lemon"]);
  });

  it("puts the dye in use alone in the tab order", async () => {
    const { user } = await renderSwatches("mint");

    await user.tab();

    expect(swatch("Mint")).toHaveFocus();
  });

  it("moves between the swatches on the arrow keys without choosing", async () => {
    const { chosen, user } = await renderSwatches("mint");
    await user.tab();

    await user.keyboard("{ArrowRight}");

    expect(swatch("Cocoa")).toHaveFocus();
    expect(chosen).toEqual([]);
  });

  it.each([
    { name: "Enter", key: "{Enter}" },
    { name: "Space", key: " " },
  ])("chooses the swatch in focus on $name", async ({ key }) => {
    const { chosen, user } = await renderSwatches("mint");
    await user.tab();
    await user.keyboard("{ArrowLeft}");

    await user.keyboard(key);

    expect(chosen).toEqual(["lemon"]);
  });

  it.each([
    [undefined, "5"],
    [1, "5"],
    [2, "3"],
    [0, "5"],
  ])(
    "lays the swatches, asked for %s rows, %s across",
    async (rows, across) => {
      await renderSwatches("mint", rows);

      expect(group().style.getPropertyValue("--columns")).toBe(across);
    },
  );
});

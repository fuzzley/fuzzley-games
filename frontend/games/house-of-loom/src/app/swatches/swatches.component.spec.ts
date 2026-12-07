import { render, screen } from "@testing-library/angular";
import { type UserEvent, userEvent } from "@testing-library/user-event";
import type { DyeId } from "../../rules/catalog/dyes";
import { type Swatch, SwatchesComponent } from "./swatches.component";

/** Five of the game's dyes, as their swatches offer them. */
const FIVE_SWATCHES: readonly Swatch[] = [
  { id: "blue", name: "Blue", color: "#4a78b8" },
  { id: "coral", name: "Coral", color: "#d65d52" },
  { id: "gold", name: "Gold", color: "#e6b83b" },
  { id: "teal", name: "Teal", color: "#3d998d" },
  { id: "cocoa", name: "Cocoa", color: "#6b4a3a" },
];

/** Renders the swatches with a dye in use, in rows, and returns the dyes chosen and a user to drive them. */
async function renderSwatches(
  value: DyeId,
  rows?: number,
): Promise<{ chosen: DyeId[]; user: UserEvent }> {
  const chosen: DyeId[] = [];
  await render(SwatchesComponent, {
    inputs: {
      swatches: FIVE_SWATCHES,
      value,
      label: "Hat color",
      ...(rows === undefined ? {} : { rows }),
    },
    on: { chosen: (dye: DyeId) => chosen.push(dye) },
  });
  return { chosen, user: userEvent.setup() };
}

/** Returns the swatch a dye's name names. */
function swatch(name: string): HTMLElement {
  return screen.getByRole("radio", { name });
}

/** Returns the group of swatches. */
function group(): HTMLElement {
  return screen.getByRole("radiogroup", { name: "Hat color" });
}

describe("SwatchesComponent", () => {
  it("offers each dye as a radio named by its name, in order, in a group named by its label", async () => {
    await renderSwatches("teal");

    expect(screen.getAllByRole("radio")).toEqual([
      swatch("Blue"),
      swatch("Coral"),
      swatch("Gold"),
      swatch("Teal"),
      swatch("Cocoa"),
    ]);
    expect(group()).toBeInTheDocument();
  });

  it("fills each swatch with its dye's color", async () => {
    await renderSwatches("teal");

    expect(swatch("Coral").style.getPropertyValue("--dye")).toBe("#d65d52");
  });

  it("checks the dye in use, and no other", async () => {
    await renderSwatches("gold");

    expect(
      screen
        .getAllByRole("radio")
        .map((each) => each.getAttribute("aria-checked")),
    ).toEqual(["false", "false", "true", "false", "false"]);
  });

  it("emits a swatch's dye as it is clicked", async () => {
    const { chosen, user } = await renderSwatches("gold");

    await user.click(swatch("Cocoa"));

    expect(chosen).toEqual(["cocoa"]);
  });

  it("emits the dye in use as its swatch is clicked, for the game to decide", async () => {
    const { chosen, user } = await renderSwatches("gold");

    await user.click(swatch("Gold"));

    expect(chosen).toEqual(["gold"]);
  });

  it("puts the dye in use alone in the tab order", async () => {
    const { user } = await renderSwatches("teal");

    await user.tab();

    expect(swatch("Teal")).toHaveFocus();
  });

  it("moves between the swatches on the arrow keys without choosing", async () => {
    const { chosen, user } = await renderSwatches("teal");
    await user.tab();

    await user.keyboard("{ArrowRight}");

    expect(swatch("Cocoa")).toHaveFocus();
    expect(chosen).toEqual([]);
  });

  it.each([
    { name: "Enter", key: "{Enter}" },
    { name: "Space", key: " " },
  ])("chooses the swatch in focus on $name", async ({ key }) => {
    const { chosen, user } = await renderSwatches("teal");
    await user.tab();
    await user.keyboard("{ArrowLeft}");

    await user.keyboard(key);

    expect(chosen).toEqual(["gold"]);
  });

  it.each([
    [undefined, "5"],
    [1, "5"],
    [2, "3"],
    [0, "5"],
  ])(
    "lays the swatches, asked for %s rows, %s across",
    async (rows, across) => {
      await renderSwatches("teal", rows);

      expect(group().style.getPropertyValue("--columns")).toBe(across);
    },
  );
});

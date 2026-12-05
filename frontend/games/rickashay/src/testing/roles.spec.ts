// @vitest-environment jsdom
import { colorNumber } from "@fz/phaser/color";
import { THEMES } from "@fz/style/themes";
import { FIELD_ROLES } from "../view/colors/palette";
import { PALETTES, renderPainted } from "./roles";

/** Returns the color the page gives a role now, or "" for none. */
function painted(role: string): string {
  return document.documentElement.style.getPropertyValue(`--fz-${role}`);
}

describe("PALETTES", () => {
  // The game's stylesheet sets no role of its own, so this holds that it
  // compiles and sets every role the field is drawn in, in every palette.
  it.each(THEMES)(
    "reads each of the field's roles in $name from the game's stylesheet, as colors Phaser takes",
    ({ id }) => {
      const colors = PALETTES.rolesIn(id, FIELD_ROLES);

      expect(() => Object.values(colors).map(colorNumber)).not.toThrow();
    },
  );
});

describe("renderPainted", () => {
  afterEach(() => {
    document.documentElement.style.removeProperty("--fz-danger");
  });

  it("paints the field's roles in Classic felt while it renders, and puts back what was there", async () => {
    document.documentElement.style.setProperty("--fz-danger", "#123456");
    let during: readonly string[] = [];

    await renderPainted(() => {
      during = [painted("field"), painted("danger")];
      return Promise.resolve();
    });

    const classic = PALETTES.rolesIn("classic", FIELD_ROLES);
    expect({ during, after: [painted("field"), painted("danger")] }).toEqual({
      during: [classic.field, classic.danger],
      after: ["", "#123456"],
    });
  });

  it("puts back what was there where the render throws", async () => {
    const failed = new Error("The render failed.");

    const rendered = renderPainted(() => Promise.reject(failed));

    await expect(rendered).rejects.toBe(failed);
    expect(painted("field")).toBe("");
  });
});

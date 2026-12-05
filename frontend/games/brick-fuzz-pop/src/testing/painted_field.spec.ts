// @vitest-environment jsdom
// The page's roles, which only a page has.
import { FIELD_ROLES } from "@fz/brick-wall/view/palette";
import { withFieldPainted } from "./painted_field";
import { PALETTES } from "./roles";

/** The field's roles in Classic felt, as the page should show them. */
const CLASSIC = PALETTES.rolesIn("classic", FIELD_ROLES);

/** Returns the colors the page itself sets for two of the field's roles, "" for none. */
function rolesShown(): readonly [page: string, accent: string] {
  const { style } = document.documentElement;
  return [
    style.getPropertyValue("--fz-page"),
    style.getPropertyValue("--fz-accent"),
  ];
}

afterEach(() => {
  document.documentElement.removeAttribute("style");
});

describe("withFieldPainted", () => {
  it("paints the field's roles in Classic felt while the render runs", async () => {
    let shown = rolesShown();

    await withFieldPainted(() => {
      shown = rolesShown();
      return Promise.resolve();
    })();

    expect(shown).toEqual([CLASSIC.page, CLASSIC.accent]);
  });

  it("paints the page back once the render is done, a role it had painted in its color and one it hadn't left unpainted", async () => {
    document.documentElement.style.setProperty("--fz-page", "#ffffff");

    await withFieldPainted(() => Promise.resolve())();

    expect(rolesShown()).toEqual(["#ffffff", ""]);
  });

  it("paints the page back where the render fails", async () => {
    document.documentElement.style.setProperty("--fz-page", "#ffffff");

    const painting = withFieldPainted(() =>
      Promise.reject(new Error("The board didn't render.")),
    )();

    await expect(painting).rejects.toThrow("The board didn't render.");
    expect(rolesShown()).toEqual(["#ffffff", ""]);
  });
});

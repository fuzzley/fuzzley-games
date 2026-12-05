// @vitest-environment jsdom
// The page's roles, which only a page has.
import { inFieldRoles } from "./painted_roles";
import { ROLES } from "./roles";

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

describe("inFieldRoles", () => {
  it("paints the field's roles in their colors while the render runs", async () => {
    let shown = rolesShown();

    await inFieldRoles(() => {
      shown = rolesShown();
      return Promise.resolve();
    });

    expect(shown).toEqual([ROLES.page, ROLES.accent]);
  });

  it("paints the page back once the render is done, a role it had painted in its color and one it hadn't left unpainted", async () => {
    document.documentElement.style.setProperty("--fz-page", "#ffffff");

    await inFieldRoles(() => Promise.resolve());

    expect(rolesShown()).toEqual(["#ffffff", ""]);
  });

  it("paints the page back where the render fails", async () => {
    document.documentElement.style.setProperty("--fz-page", "#ffffff");

    const painting = inFieldRoles(() =>
      Promise.reject(new Error("The app didn't render.")),
    );

    await expect(painting).rejects.toThrow("The app didn't render.");
    expect(rolesShown()).toEqual(["#ffffff", ""]);
  });
});

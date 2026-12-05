// @vitest-environment jsdom
// The page's roles, which only a page has.
import { paintRolesWhile } from "./roles_painted";

/** Two roles, by the names their custom properties take. */
const NAMES = { page: "stage-page", text: "stage-text" } as const;

/** A color for each. */
const COLORS = { page: "#0f1729", text: "#e9eef8" } as const;

/** Returns the colors the page itself sets for the two roles, "" for none. */
function rolesShown(): readonly [page: string, text: string] {
  const { style } = document.documentElement;
  return [
    style.getPropertyValue("--fz-stage-page"),
    style.getPropertyValue("--fz-stage-text"),
  ];
}

afterEach(() => {
  document.documentElement.removeAttribute("style");
});

describe("paintRolesWhile", () => {
  it("paints each role in its color while the work runs", async () => {
    let shown = rolesShown();

    await paintRolesWhile(NAMES, COLORS, () => {
      shown = rolesShown();
      return Promise.resolve();
    });

    expect(shown).toEqual(["#0f1729", "#e9eef8"]);
  });

  it("paints the page back once the work is done, a role it had painted in its color and one it hadn't left unpainted", async () => {
    document.documentElement.style.setProperty("--fz-stage-page", "#ffffff");

    await paintRolesWhile(NAMES, COLORS, () => Promise.resolve());

    expect(rolesShown()).toEqual(["#ffffff", ""]);
  });

  it("paints the page back where the work fails", async () => {
    document.documentElement.style.setProperty("--fz-stage-page", "#ffffff");

    const painting = paintRolesWhile(NAMES, COLORS, () =>
      Promise.reject(new Error("The page didn't render.")),
    );

    await expect(painting).rejects.toThrow("The page didn't render.");
    expect(rolesShown()).toEqual(["#ffffff", ""]);
  });
});

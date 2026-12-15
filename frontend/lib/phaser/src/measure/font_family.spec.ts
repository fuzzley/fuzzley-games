import type { StyledElement } from "./canvas_insets";
import { fontFamilyOf } from "./font_family";

/** Returns a canvas in the page, in an element whose style names a font family, the canvas naming one of its own where given. */
function canvasIn(around: string, own = ""): HTMLElement {
  const parent = document.createElement("div");
  parent.style.fontFamily = around;
  const canvas = document.createElement("canvas");
  canvas.style.fontFamily = own;
  parent.append(canvas);
  document.body.append(parent);
  return canvas;
}

/** Returns an element whose window computes an empty font family for it. */
function namingNoFamily(): StyledElement {
  const style = { getPropertyValue: (): string => "" };
  return {
    ownerDocument: { defaultView: { getComputedStyle: () => style } },
  };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe("fontFamilyOf", () => {
  it("reads the family the element's own style names", () => {
    expect(fontFamilyOf(canvasIn("serif", "Figtree, sans-serif"))).toBe(
      "Figtree, sans-serif",
    );
  });

  it("reads the family the element takes from around it", () => {
    expect(fontFamilyOf(canvasIn("Figtree, sans-serif"))).toBe(
      "Figtree, sans-serif",
    );
  });

  it("returns sans-serif where the element's style names no family", () => {
    expect(fontFamilyOf(namingNoFamily())).toBe("sans-serif");
  });

  it("returns sans-serif in a document with no window", () => {
    expect(fontFamilyOf({ ownerDocument: { defaultView: null } })).toBe(
      "sans-serif",
    );
  });
});

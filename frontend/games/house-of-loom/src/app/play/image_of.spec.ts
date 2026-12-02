import { type Painting, svgOf } from "@fz/phaser/shapes";
import { cssImageOf, imageOf } from "./image_of";

/** A painting of one square, filled. */
const SQUARE: Painting = {
  width: 4,
  height: 4,
  commands: [{ kind: "path", d: "M0 0H4V4H0Z", fill: { color: 0x112233 } }],
};

describe("imageOf", () => {
  it("writes a painting's SVG into an image's address", () => {
    const address = imageOf(SQUARE);

    expect(address).toBe(
      `data:image/svg+xml,${encodeURIComponent(svgOf(SQUARE))}`,
    );
  });
});

describe("cssImageOf", () => {
  it("writes a painting's address as a CSS image", () => {
    const image = cssImageOf(SQUARE);

    expect(image).toBe(`url("${imageOf(SQUARE)}")`);
  });
});

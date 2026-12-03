import { rect } from "@fz/phaser/shapes";
import { paintedPicture } from "./paint_picture";

/** A painting of one square, 40 units a side. */
const SQUARE = {
  width: 40,
  height: 40,
  commands: [rect({ x: 0, y: 0, width: 40, height: 40 }, { color: 0xff0000 })],
};

describe("paintedPicture", () => {
  it("paints a painting on a canvas a side's pixels square, as a PNG", async () => {
    const picture = await paintedPicture(SQUARE, 600);

    expect([picture.type, await picture.text()]).toEqual([
      "image/png",
      "600x600",
    ]);
  });

  it("rejects where the canvas makes no picture", async () => {
    const toBlob = vi
      .spyOn(HTMLCanvasElement.prototype, "toBlob")
      .mockImplementation((callback) => {
        callback(null);
      });
    onTestFinished(() => {
      toBlob.mockRestore();
    });

    await expect(paintedPicture(SQUARE, 600)).rejects.toThrow(
      "The canvas made no picture 600 a side.",
    );
  });

  it("rejects where the page gives the canvas no 2D context", async () => {
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(null);
    onTestFinished(() => {
      getContext.mockRestore();
    });

    await expect(paintedPicture(SQUARE, 600)).rejects.toThrow();
  });
});

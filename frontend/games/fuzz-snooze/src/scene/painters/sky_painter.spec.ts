import type { PixelRect } from "@fz/phaser/layout";
import { viewport } from "@fz/phaser/testing/pure";
import type { GameObjects } from "phaser";
import { DARK } from "../../testing/fake_shell";
import { SPECKS } from "../../view/art/specks";
import { layoutOf } from "../../view/board/layout";
import { runArtScene } from "../testing/art_scene";
import { SkyPainter } from "./sky_painter";

/** A sky on a phone's canvas. */
const LAYOUT = layoutOf(viewport(390, 780));

/** Returns a painter of a sky laid out on a phone, its art baked at that size and drawn so many times as large. */
async function placedSky(zoom = 1): Promise<SkyPainter> {
  const { scene, layer } = await runArtScene(LAYOUT.cell / zoom);
  const sky = new SkyPainter(scene, layer);
  sky.place(LAYOUT, zoom);
  return sky;
}

/** Returns where a part of the sky is drawn, its origin counted. */
function boundsOf(part: GameObjects.Rectangle | GameObjects.Image): PixelRect {
  const { x, y, width, height } = part.getBounds();
  return { x, y, width, height };
}

describe("SkyPainter", () => {
  it("lays the ground over the sky, and the edge around it", async () => {
    const sky = await placedSky();

    const { x, y, width, height, frame } = LAYOUT;
    expect([sky.ground, sky.edge].map(boundsOf)).toEqual([
      { x, y, width, height },
      {
        x: x - frame,
        y: y - frame,
        width: width + 2 * frame,
        height: height + 2 * frame,
      },
    ]);
  });

  it.each([1, 2])(
    "lays the rug along the sky's foot, as wide as the sky, where the art is drawn %i times as large as it was baked",
    async (zoom) => {
      const { rug } = await placedSky(zoom);

      const { x, y, width, height, cell } = LAYOUT;
      expect(boundsOf(rug)).toEqual({
        x,
        y: y + height - cell,
        width,
        height: cell,
      });
    },
  );

  it("draws the specks where the art has them, from the sky's foot up, as large as the sky's width makes them", async () => {
    const { specks } = await placedSky();

    const { x, y, height, cell } = LAYOUT;
    expect(
      specks.map((speck) => ({
        x: (speck.x - x) / cell,
        y: (y + height - speck.y) / cell,
        radius: speck.radius / cell,
      })),
    ).toEqual(
      SPECKS.map((speck) => ({
        x: expect.closeTo(speck.x, 9) as number,
        y: expect.closeTo(speck.y, 9) as number,
        radius: expect.closeTo(0.045, 9) as number,
      })),
    );
  });

  it("draws the ground over the edge, and the specks and the rug over the ground", async () => {
    const { scene, layer } = await runArtScene();

    const { edge, ground, specks, rug } = new SkyPainter(scene, layer);

    expect(layer.getChildren()).toEqual([edge, ground, ...specks, rug]);
  });

  it("colors the ground, its edge and its specks in a palette", async () => {
    const sky = await placedSky();

    sky.paint(DARK);

    expect({
      ground: sky.ground.fillColor,
      edge: sky.edge.fillColor,
      specks: [...new Set(sky.specks.map(({ fillColor }) => fillColor))],
    }).toEqual({ ground: DARK.ground, edge: DARK.edge, specks: [DARK.speck] });
  });
});

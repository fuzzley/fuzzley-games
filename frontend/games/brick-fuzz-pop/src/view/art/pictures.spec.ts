import { FLOORWARD } from "@fz/brick-wall/rules/grid";
import { frameNamed } from "@fz/phaser/testing/pure";
import { BRICK_KIND_IDS, brickKind } from "../../rules/catalog/bricks";
import { ART_PALETTE } from "../../testing/art_frames";
import { brickLayers } from "./art";
import { atlasFrames } from "./atlas_frames";
import { fieldFrames, flightFrames } from "./field_art";
import { FRAME_NAMES } from "./frames";
import { PICTURE_FRAMES, PICTURE_LAYERS, pictureFrames } from "./pictures";

describe("pictureFrames", () => {
  /** The scale of a unit of 40 CSS pixels at a pixel to one, the art's mock of a phone's. */
  const PHONE = { unit: 40, pixelRatio: 1 } as const;

  it("draws a whole brick of each kind in a cell, its layers one over another from the bottom up", () => {
    const art = atlasFrames(ART_PALETTE, PHONE);

    const tough = frameNamed(
      pictureFrames(art, PHONE),
      PICTURE_FRAMES.bricks.tough,
    );

    expect({ ...tough, many: PICTURE_LAYERS.tough.length }).toEqual({
      name: PICTURE_FRAMES.bricks.tough,
      width: 40,
      height: 40,
      commands: PICTURE_LAYERS.tough.flatMap(
        (layer) => frameNamed(art, layer).commands,
      ),
      many: 2,
    });
  });

  it("draws one for each kind", () => {
    const names = pictureFrames(atlasFrames(ART_PALETTE, PHONE), PHONE).map(
      ({ name }) => name,
    );

    expect(names).toEqual(Object.values(PICTURE_FRAMES.bricks));
  });

  it("names no frame the art or the field names", () => {
    const named = [
      ...FRAME_NAMES,
      ...fieldFrames(ART_PALETTE, PHONE).map(({ name }) => name),
      ...flightFrames(ART_PALETTE, PHONE).map(({ name }) => name),
    ];

    expect(
      Object.values(PICTURE_FRAMES.bricks).filter((name) =>
        named.includes(name),
      ),
    ).toEqual([]);
  });
});

describe("PICTURE_LAYERS", () => {
  it.each(BRICK_KIND_IDS)(
    "pictures a whole %s, of the fewest hits a level gives it, in the first tint, plated toward the floor if it is plated, as a v is",
    (kind) => {
      const { hits } = brickKind(kind);
      const full = hits === "never" ? 0 : hits;
      const plates = kind === "plated" ? FLOORWARD : 0;

      expect(PICTURE_LAYERS[kind]).toEqual(
        brickLayers({ kind, tint: 0, hits: full, full, plates }),
      );
    },
  );
});

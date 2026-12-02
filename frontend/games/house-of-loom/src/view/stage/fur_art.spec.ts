import { group } from "@fz/phaser/shapes";
import { designPalette } from "../../testing/design_palette";
import { lookOf } from "../../testing/looks";
import { body } from "../art/doll";
import { AT_REST } from "../moment/moment";
import { furArt, shownFurArt } from "./fur_art";
import { soakClip } from "./poses";

/** The light palette the specs draw in. */
const PALETTE = designPalette("light");

describe("furArt", () => {
  it("is the look's fur, its pattern's second dye cotton where it gives none, as dollSvg() draws it", () => {
    expect(
      furArt(
        lookOf({ cut: "spiky", dye: "gold", pattern: "dipped" }),
        PALETTE,
        2.5,
        4,
        1,
      ),
    ).toEqual(
      body(
        {
          cut: "spiky",
          charge: 2.5,
          dye: PALETTE.dyes.gold,
          pattern: "dipped",
          second: PALETTE.dyes.cotton,
        },
        { sway: 4, charge: 2.5, pressed: [] },
      ),
    );
  });

  it("takes the second dye the look gives its pattern", () => {
    expect(
      furArt(lookOf({ pattern: "dipped", second: "teal" }), PALETTE, 1, 0, 1),
    ).toEqual(
      body(
        {
          cut: "round",
          charge: 1,
          dye: PALETTE.dyes.blue,
          pattern: "dipped",
          second: PALETTE.dyes.teal,
        },
        { sway: 0, charge: 1, pressed: [] },
      ),
    );
  });

  it("presses its whole edge in as far as it is trimmed", () => {
    expect(furArt(lookOf({}), PALETTE, 1, 0, 0.25)).toEqual(
      body(
        {
          cut: "round",
          charge: 1,
          dye: PALETTE.dyes.blue,
          pattern: "plain",
          second: PALETTE.dyes.cotton,
        },
        { sway: 0, charge: 1, pressed: [[-180, 180, 0.25]] },
      ),
    );
  });
});

describe("shownFurArt", () => {
  /** A frame's body and fur at rest, the fur swayed 4 degrees and trimmed to half. */
  const FRAME = { body: AT_REST, fur: { ...AT_REST, turn: 4 }, trim: 0.5 };

  it("is the look's fur as the frame sways and trims it", () => {
    expect(shownFurArt(lookOf({}), undefined, PALETTE, 2, FRAME)).toEqual(
      furArt(lookOf({}), PALETTE, 2, 4, 0.5),
    );
  });

  it("lays a soaking look's fur over it, clipped below the line it has soaked up to", () => {
    const gold = lookOf({ dye: "gold" });

    expect(
      shownFurArt(lookOf({}), { look: gold, fromY: 30 }, PALETTE, 2, FRAME),
    ).toEqual([
      ...furArt(lookOf({}), PALETTE, 2, 4, 0.5),
      group(furArt(gold, PALETTE, 2, 4, 0.5), {
        clip: { d: soakClip(30, AT_REST, FRAME.fur) },
      }),
    ]);
  });
});

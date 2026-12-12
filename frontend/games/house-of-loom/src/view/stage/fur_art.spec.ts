import { group } from "@fz/phaser/shapes";
import { referencePalette } from "../../testing/reference_palette";
import { lookOf } from "../../testing/looks";
import { body } from "../art/doll";
import type { Press } from "../art/doll_cuts";
import { HAT_ART } from "../art/wardrobe/hats";
import { AT_REST } from "../moment/moment";
import { furArt, hatPress, shownFurArt } from "./fur_art";
import { soakClip } from "./poses";

/** The light palette the specs draw in. */
const PALETTE = referencePalette("light");

/** Returns the span of the fur a hat presses flat, failing for a hat that presses none. */
function pressOf(hat: keyof typeof HAT_ART): Press {
  const { press } = HAT_ART[hat];
  if (press === undefined) throw new Error(`The ${hat} presses no fur.`);
  return press;
}

describe("hatPress", () => {
  it("is the span HAT_ART gives the hat worn", () => {
    expect(hatPress(lookOf({ hat: "beanie" }), false)).toBe(pressOf("beanie"));
  });

  it.each([
    ["no hat", lookOf({}), false],
    ["a hat that presses none", lookOf({ hat: "earmuffs" }), false],
    [
      "a hat while the fur stands up, unpressed",
      lookOf({ hat: "beanie" }),
      true,
    ],
  ])("is none under %s", (_, look, unpressed) => {
    expect(hatPress(look, unpressed)).toBeUndefined();
  });
});

describe("furArt", () => {
  it("is the look's fur, its pattern's second dye cotton where it gives none", () => {
    expect(
      furArt(
        lookOf({ cut: "spiky", dye: "gold", pattern: "dipped" }),
        PALETTE,
        2.5,
        4,
        1,
        false,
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
      furArt(
        lookOf({ pattern: "dipped", second: "teal" }),
        PALETTE,
        1,
        0,
        1,
        false,
      ),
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
    expect(furArt(lookOf({}), PALETTE, 1, 0, 0.25, false)).toEqual(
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

  it("presses it flat under a hat that presses any", () => {
    expect(furArt(lookOf({ hat: "beanie" }), PALETTE, 1, 0, 1, false)).toEqual(
      body(
        {
          cut: "round",
          charge: 1,
          dye: PALETTE.dyes.blue,
          pattern: "plain",
          second: PALETTE.dyes.cotton,
        },
        { sway: 0, charge: 1, pressed: [pressOf("beanie")] },
      ),
    );
  });

  it("presses it under its hat as far as it is trimmed too", () => {
    expect(furArt(lookOf({ hat: "crown" }), PALETTE, 1, 0, 0.5, false)).toEqual(
      body(
        {
          cut: "round",
          charge: 1,
          dye: PALETTE.dyes.blue,
          pattern: "plain",
          second: PALETTE.dyes.cotton,
        },
        {
          sway: 0,
          charge: 1,
          pressed: [[-180, 180, 0.5], pressOf("crown")],
        },
      ),
    );
  });

  it.each([
    ["a hat that presses none", "earmuffs", false],
    ["a hat while it stands up, unpressed", "beanie", true],
  ] as const)("leaves it standing out under %s", (_, hat, unpressed) => {
    expect(furArt(lookOf({ hat }), PALETTE, 1, 0, 1, unpressed)).toEqual(
      furArt(lookOf({}), PALETTE, 1, 0, 1, false),
    );
  });
});

describe("shownFurArt", () => {
  /** A frame's body and fur at rest, the fur swayed 4 degrees, trimmed to half and standing up under a hat. */
  const FRAME = {
    body: AT_REST,
    fur: { ...AT_REST, turn: 4 },
    trim: 0.5,
    unpressed: true,
  };

  it("is the look's fur as the frame sways, trims and stands it up under a hat", () => {
    expect(
      shownFurArt(lookOf({ hat: "beanie" }), undefined, PALETTE, 2, FRAME),
    ).toEqual(furArt(lookOf({ hat: "beanie" }), PALETTE, 2, 4, 0.5, true));
  });

  it("presses the fur under its hat where the frame leaves it pressed", () => {
    const frame = { ...FRAME, unpressed: false };

    expect(
      shownFurArt(lookOf({ hat: "beanie" }), undefined, PALETTE, 2, frame),
    ).toEqual(furArt(lookOf({ hat: "beanie" }), PALETTE, 2, 4, 0.5, false));
  });

  it("lays a soaking look's fur over it, clipped below the line it has soaked up to", () => {
    const gold = lookOf({ dye: "gold", hat: "beanie" });
    const was = lookOf({ hat: "beanie" });

    expect(
      shownFurArt(was, { look: gold, fromY: 30 }, PALETTE, 2, FRAME),
    ).toEqual([
      ...furArt(was, PALETTE, 2, 4, 0.5, true),
      group(furArt(gold, PALETTE, 2, 4, 0.5, true), {
        clip: { d: soakClip(30, AT_REST, FRAME.fur) },
      }),
    ]);
  });
});

import { FUZZBALL_INKS } from "@fz/phaser/color";
import { KIND_IDS } from "../../rules/clumps/shapes";
import { type ArtRoles, artPalette } from "./art_palette";

// Each role differs from the others, from white and black, and from every
// color mixed from them, so a color drawn from the wrong one shows.
const ROLES: ArtRoles = {
  field: "#f0f0f0",
  text: "#101010",
  line: "#d0d0d0",
  muted: "#707070",
  accent: "#2060a0",
  warning: "#a05000",
};

describe("artPalette", () => {
  it("draws the board on the field, its wall the text at 20% over it", () => {
    const { tray, wall } = artPalette(ROLES, "light");

    expect({ tray, wall }).toEqual({ tray: 0xf0f0f0, wall: 0xc3c3c3 });
  });

  it.each([
    ["light", 0xe5e5e5],
    ["dark", 0xd0d0d0],
  ] as const)(
    "takes each lane in a %s palette from the field toward the line, a little in a light palette and all the way in a dark one",
    (mode, lane) => {
      expect(artPalette(ROLES, mode).lane).toBe(lane);
    },
  );

  it("takes a lit lane 16% of the way from the field to the accent", () => {
    expect(artPalette(ROLES, "light").laneLit).toBe(0xcfd9e3);
  });

  it("draws the tray's edges in the muted text and static in the warning color", () => {
    const palette = artPalette(ROLES, "dark");

    expect([palette.edge, palette.static]).toEqual([0x707070, 0xa05000]);
  });

  it.each([
    ["light", 0x663606],
    ["dark", 0xeee0d1],
  ] as const)(
    "takes a spark's core from the static toward the text in a light palette and toward white in a dark one: %s",
    (mode, core) => {
      expect(artPalette(ROLES, mode).sparkCore).toBe(core);
    },
  );

  it("writes the lines over the board in the text", () => {
    expect(artPalette(ROLES, "dark").text).toBe(0x101010);
  });

  it.each(["light", "dark"] as const)(
    "inks each kind as the house's fuzzball inks of a %s palette place it",
    (mode) => {
      const { kinds } = artPalette(ROLES, mode);

      expect(KIND_IDS.map((kind) => kinds[kind])).toEqual(
        [5, 0, 2, 3, 6, 7].map((place) => FUZZBALL_INKS[mode][place]),
      );
    },
  );
});

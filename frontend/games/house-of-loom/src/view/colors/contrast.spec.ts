import path from "node:path";
import { colorNumber } from "@fz/phaser/color";
import { stylesheetPalettes } from "@fz/style/testing";
import {
  type ContrastPair,
  against,
  holdContrast,
} from "@fz/style/testing/contrast";
import { DYE_IDS, DYE_NAMES, type DyeId } from "../../rules/catalog/dyes";
import { ROOM_THINGS } from "../../rules/catalog/room_things";
import type { ArtPalette } from "../art/art_palette";
import { plainColors } from "../art/backdrops";
import { mix } from "../art/kit";
import {
  FUR_STANDS_OUT,
  QUIET,
  type Surface,
  THING_STANDS_OUT,
  plainBehind,
  plateBehind,
  quiet,
  surfaceBehind,
} from "./deepen";
import { berryInks, dyeInks } from "./dyes";
import { houseButtonInks } from "./house_button";
import { STAGE_ROLES, stagePalette } from "./palette";
import { READS, threadOf } from "./thread";
import { wishInks } from "./wish_inks";

/** The game's palettes, as its global stylesheet sets them. */
const PALETTES = stylesheetPalettes(
  path.join(import.meta.dirname, "../../app/styles/global.scss"),
);

/** The surfaces of a room that things stand before. */
const SURFACES = ["walls", "floor"] as const satisfies readonly Surface[];

/** Returns each dye's fur at its edge, its rim where it wears one, against the Plain backdrop behind it, deepened where the fur is pale. */
function furOnPlain(palette: ArtPalette): readonly ContrastPair[] {
  return DYE_IDS.flatMap((dye) => {
    const { main, rim } = palette.dyes[dye];
    return against(
      `Plain backdrop behind ${DYE_NAMES[dye]} fur`,
      plainBehind(palette, main),
      [[`${DYE_NAMES[dye]} fur's edge`, rim ?? main]],
      FUR_STANDS_OUT,
    );
  });
}

/**
 * The dyes whose fur's foot keeps under FUR_STANDS_OUT against the Plain
 * backdrop's floor in a light palette of the house, which the note below
 * records, each held in the dark palettes alone.
 */
const SHORT_ON_LIGHT_FLOOR = [
  "coral",
  "teal",
  "orange",
  "lint",
] as const satisfies readonly DyeId[];

/** Returns each dye's fur at its edge, its rim where it wears one, against the Plain backdrop's floor its foot reaches past the floor line onto, deepened with the wall where the fur is pale, but for the dyes that keep less in a light palette. */
function furFootOnPlainFloor(palette: ArtPalette): readonly ContrastPair[] {
  return DYE_IDS.filter(
    (dye) =>
      palette.mode === "dark" ||
      !SHORT_ON_LIGHT_FLOOR.some((short) => short === dye),
  ).flatMap((dye) => {
    const { main, rim } = palette.dyes[dye];
    return against(
      `Plain backdrop's floor behind ${DYE_NAMES[dye]} fur`,
      plainColors(palette, main).floor,
      [[`${DYE_NAMES[dye]} fur's foot`, rim ?? main]],
      FUR_STANDS_OUT,
    );
  });
}

/** Returns House's berry against the Plain backdrop's floor the stage's fourth corner lies on, behind fur of every dye but Cotton white in a light palette, which keeps less, as the note below records. */
function houseOnPlainFloor(palette: ArtPalette): readonly ContrastPair[] {
  const { face } = houseButtonInks(palette.mode);
  return DYE_IDS.filter(
    (dye) => palette.mode === "dark" || dye !== "cotton",
  ).flatMap((dye) =>
    against(
      `Plain backdrop's floor behind ${DYE_NAMES[dye]} fur`,
      plainColors(palette, palette.dyes[dye].main).floor,
      [["berry of House", face]],
    ),
  );
}

/** Returns white, as a white thing or a white fuzzball is dyed, against a room's walls and floor of every dye, each deepened behind it. */
function whiteOnSurfaces(palette: ArtPalette): readonly ContrastPair[] {
  const white = palette.dyes.cotton.main;
  return SURFACES.flatMap((surface) =>
    DYE_IDS.flatMap((dye) => {
      const behind = surfaceBehind(palette.dyes[dye], surface, palette, [
        white,
      ]);
      return against(
        `${DYE_NAMES[dye]} ${surface} behind it`,
        quiet(behind, palette, QUIET[surface]).base,
        [["white thing or fur", white]],
        THING_STANDS_OUT,
      );
    }),
  );
}

/** Returns the lashes in each dye but Cotton white, drawn in its dark shade alone, against the plate of the tile they are shown alone on. */
function lashesOnPlate(palette: ArtPalette): readonly ContrastPair[] {
  return DYE_IDS.filter((dye) => dye !== "cotton").flatMap((dye) => {
    const { dark } = palette.dyes[dye];
    return against("tile's plate behind them", plateBehind(palette, dark), [
      [`${DYE_NAMES[dye]} lashes`, dark],
    ]);
  });
}

/** Returns the carved face of a jack-o'-lantern in the dye it comes in, night felt, against its skin and its lit middle. */
function lanternFace(palette: ArtPalette): readonly ContrastPair[] {
  const { dye } = ROOM_THINGS.jackLantern;
  const { main, light } = palette.dyes[dye];
  const lantern = `${DYE_NAMES[dye]} jack-o'-lantern`;
  const face: readonly [string, number][] = [
    [`${lantern}'s face`, palette.felt.night],
  ];
  return [
    ...against(`${lantern}'s skin`, main, face),
    // Its middle as corner.ts's jackLantern mixes it.
    ...against(`${lantern}'s lit middle`, mix(main, light, 0.3), face),
  ];
}

/** Returns a panel's dimmer text against the wave along its foot, sewn in each dye's thread, which a panel's words may lie on. */
function dimTextOnWaves(palette: ArtPalette): readonly ContrastPair[] {
  return DYE_IDS.flatMap((dye) =>
    against(
      `${DYE_NAMES[dye]} wave`,
      threadOf(palette, palette.dyes[dye]).tint,
      [["dimmer text", palette.dim]],
      READS,
    ),
  );
}

/** Returns a granted wish's mark against the panel or card it lies on, and against each dye's wave along a panel's foot, and its check against it. */
function grantedWish(palette: ArtPalette): readonly ContrastPair[] {
  const { granted, onGranted } = wishInks(palette);
  return [
    ...against("card", palette.panel, [["granted wish's mark", granted]]),
    ...DYE_IDS.flatMap((dye) =>
      against(
        `${DYE_NAMES[dye]} wave`,
        threadOf(palette, palette.dyes[dye]).tint,
        [["granted wish's mark", granted]],
      ),
    ),
    ...against("granted wish's mark", granted, [["its check", onGranted]]),
  ];
}

/**
 * Returns the house card's Coral roof, its fill and its edge, against the
 * card; the dark rim of the Gold ring round the front door's tile against
 * the house's walls behind it; and on the front door's tile the edges a
 * player tells the door and its bell by, against the wall and the ground
 * they lie on, and the Coral mat against the ground.
 */
function houseCard(palette: ArtPalette): readonly ContrastPair[] {
  const { coral, teal, gold } = palette.dyes;
  // The door's wall and ground as house_card.ts's doorParts mixes them.
  const wall = mix(palette.well, palette.raised, 0.5);
  const ground = mix(palette.well, palette.page, 0.6);
  return [
    ...against("card", palette.panel, [
      ["Coral roof of the house", coral.main],
      ["Coral roof's edge", coral.dark],
    ]),
    ...against("house's walls behind its tiles", palette.well, [
      ["dark rim of the front door's Gold ring", gold.dark],
    ]),
    ...against("front door's wall", wall, [
      ["Teal front door's frame", teal.dark],
      ["Gold doorbell's edge", gold.dark],
    ]),
    ...against("front door's ground", ground, [
      ["Teal front door's frame", teal.dark],
      ["Coral doormat", coral.main],
    ]),
  ];
}

// Every pair the design's Accessibility measures keeps its ratio in every
// palette of the house, as the stage works it out from the palette in use:
// the eyes against every dye; every dye's fur against the stage's Plain
// backdrop at FUR_STANDS_OUT, a mid-tone by its rim and a pale one on the
// backdrop deepened behind it; white against a room's walls and floor of
// every dye, and against a tile's plate, each deepened behind it, at
// THING_STANDS_OUT; and Liana's berry against the cards and the bar she is
// drawn on, and the well of a gift's row her mark on its corner reaches
// into, and her eyes against her berry. To those the port adds her teal
// ribbons, whose bows stand out past her fur, against the same three, the
// glint against the eyes, House's white icon against the berry it wears
// and that berry against the Plain backdrop's floor its corner lies on, a
// spider's eyes, its dye's tint, against its night felt, and every dye's
// fur's foot, which reaches past the Plain
// backdrop's floor line, against its floor, a pale one's deepened with the
// wall behind it, but for the 4 below. It adds the eyes of the furniture
// too: the glint of the eyes peeking out of a wardrobe against its dark
// inside, and a bath duck's eye against its gold felt; and the face carved
// in a jack-o'-lantern of its own Orange against its skin. A rocking
// horse's eye lies on its dye, which the eyes against every dye's fur hold.
//
// On the house card the port holds the Coral roof, its fill and its edge,
// against the card, the Gold ring round the front door's tile by its dark
// rim against the house's walls, as a light palette's walls are too pale
// for the Gold alone, and on the front door's tile the Teal door's dark frame
// and the Gold bell's dark edge against the wall and the ground they lie
// on, and the Coral mat against the ground.
//
// A jack-o'-lantern of another dye keeps less, its dye the player's to
// choose: its face keeps 2.2 to 2.7:1 against Blue, Green, Violet, Pink
// and Cocoa skin in the light palettes, and 2.9:1 against a Cocoa one's
// lit middle.
//
// A mid-tone thing against a wall or a floor keeps less, as the design
// measured and left: a player may put a blue sofa on a blue wall, and a
// thing carries a darker shade and stitches of its own. So do Liana's
// shades, which the design doesn't measure: her dark one, her hair and half
// her braids, keeps 2.1 to 2.8:1 against those three in the dark palettes,
// and her light one, the other half, 2.6 to 2.9:1 in the light ones. So
// does the night felt of a spider and a ladybug, which the design doesn't
// measure either: 1.6 to 1.7:1 against a dark palette's well, where a
// clinger reaches past the fur and where its tile shows it, and 2.2 to
// 2.7:1 in the light ones against Blue, Green, Violet, Pink and Cocoa fur,
// and as a ladybug's spots on a ladybug of those dyes. So does a seat on
// the stage, unmeasured too: the cauldron's pot, night felt, keeps 1.6 to
// 1.7:1 against a dark palette's well, and its rim 2.5 to 2.6:1, and in
// the light ones keeps what a spider does against the fur it holds; a seat
// of a dye whose fur wears a rim keeps 2.2 to 2.9:1 against a light
// palette's well, the seat carrying its dye's shade and no rim; and a
// Cotton white seat, as the cloud comes, 1.1 to 1.2:1 against a light
// palette's, which the design deepens behind white fur alone.
//
// The lashes are drawn in their dye's dark shade alone, which is their only
// mark (the plan's §2.4), so the port holds that shade against the plate of
// the tile they are shown alone on, in every dye but Cotton white, whose
// shade keeps 1.4 to 1.6:1 on the light palettes' plates. On the fuzzball
// they are left unheld, the cost of §2.4: they keep 1.4 to 1.8:1 against
// fur of their own dye and as little as 1:1 against another's, both dyes
// the player's to choose, so on some furs they can't be told from the fur.
//
// The glasses keep less too, unmeasured by the design: the frames of the
// round glasses, the star glasses and the monocle, drawn in their dye's
// main color alone, 1:1 against fur of their own dye, both dyes the
// player's to choose; the eye patch's night felt what a spider's does
// against the fur it lies on; the sunglasses' lenses, night felt at 86%,
// 2.0 to 2.9:1 against Blue, Coral, Green, Violet, Pink, Teal and Cocoa
// fur in the light palettes, and 2.8:1 against Cocoa in the dark ones; and
// the eyes seen through the round glasses' and the monocle's lenses 2.5 to
// just under 3:1 against the fur seen through them, on Blue, Green,
// Violet, Pink and Cocoa fur and Coral under the monocle, in the light
// palettes, where bare they keep 3.1:1 or more.
//
// White keeps less against the parts of a wall or a floor lighter than its
// base, by which alone the design deepens it: in the light palettes a
// wall's pattern and its baseboard keep 1.5 to 1.6:1 against a white thing
// or white fur, the Woven walls' strands 1.6 to 1.7:1, and a floor's
// lighter boards, checks, flecks and strands 1.6 to 2.1:1.
//
// House keeps less where the stage behind it is the player's to choose:
// against the Plain backdrop's floor deepened behind Cotton white fur in
// the light palettes, 1.4 to 1.5:1, its white icon and its padded edge
// left to show it; against the 8 other backdrops; and against a room's
// floor, whose dye is the player's.
//
// A mid-tone fur's foot keeps less against the Plain backdrop's floor, a
// step deeper than its wall: 2.7 to 3.0:1 for Orange and Lint gray in
// Classic felt and Coral and Teal in Soft pastel, those 4 held in the
// dark palettes alone. So does fur before the 8 other backdrops, scenes
// the design measures nothing against: fur of a color of theirs keeps
// 1.0:1 against what it stands before, as Cotton white does on Snowy
// hill's snow by day and Lime on it at dusk.
describe("the stage's contrast", () => {
  holdContrast(({ id, mode }) => {
    const palette = stagePalette(PALETTES.rolesIn(id, STAGE_ROLES), mode);
    const white = palette.dyes.cotton.main;
    const berry = berryInks(mode).main;
    const ribbon = dyeInks(mode).teal.main;
    const house = houseButtonInks(mode);
    const bar = colorNumber(PALETTES.role(id, "bar"));
    return [
      ...DYE_IDS.flatMap((dye) =>
        against(`${DYE_NAMES[dye]} fur`, palette.dyes[dye].main, [
          ["eyes", palette.eye],
        ]),
      ),
      ...furOnPlain(palette),
      ...furFootOnPlainFloor(palette),
      ...dimTextOnWaves(palette),
      ...whiteOnSurfaces(palette),
      ...against(
        "tile's plate behind it",
        plateBehind(palette, white),
        [["white thing", white]],
        THING_STANDS_OUT,
      ),
      ...against("card", palette.panel, [
        ["berry of Liana's fur", berry],
        ["teal of Liana's ribbons", ribbon],
      ]),
      ...against("bar", bar, [
        ["berry of Liana's fur", berry],
        ["teal of Liana's ribbons", ribbon],
      ]),
      ...against("gift's well", palette.well, [
        ["berry of Liana's fur", berry],
        ["teal of Liana's ribbons", ribbon],
      ]),
      ...against("berry of Liana's fur", berry, [["eyes", palette.eye]]),
      ...against("berry of House", house.face, [["House's icon", house.icon]]),
      ...houseOnPlainFloor(palette),
      ...against("eyes", palette.eye, [["glint", palette.glint]]),
      ...against(
        "spider's night felt",
        palette.felt.night,
        DYE_IDS.map((dye) => [
          `eyes of a ${DYE_NAMES[dye]} spider`,
          palette.dyes[dye].light,
        ]),
      ),
      ...lashesOnPlate(palette),
      ...against("wardrobe's dark inside", palette.felt.night, [
        ["glint of the eyes peeking out", palette.glint],
      ]),
      ...against("bath duck's gold felt", palette.felt.gold, [
        ["bath duck's eye", palette.eye],
      ]),
      ...lanternFace(palette),
      ...houseCard(palette),
      ...grantedWish(palette),
    ];
  });
});

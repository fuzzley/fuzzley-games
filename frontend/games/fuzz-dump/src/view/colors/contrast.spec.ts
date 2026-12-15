import path from "node:path";
import { colorNumber, mixColors } from "@fz/phaser/color";
import { FUZZBALL } from "@fz/style/fuzzball";
import { type Rgb, paint, stylesheetPalettes } from "@fz/style/testing";
import { TEXT, against, holdContrast } from "@fz/style/testing/contrast";
import { KIND_IDS } from "../../rules/clumps/shapes";
import { FILLING_STATIC_ALPHA } from "../art/tray";
import { ART_ROLES, type ArtPalette, artPalette } from "./art_palette";

/** A color, named for what it draws. */
type Named = readonly [string, number];

/** The game's palettes, as its global stylesheet sets them. */
const PALETTES = stylesheetPalettes(
  // Built from `import.meta.dirname`, since jsdom's `URL` isn't Node's.
  path.join(import.meta.dirname, "../../app/styles/global.scss"),
);

/** The eyes every fuzzball wears, as the house's fuzzball has them, and worry's brows over them. */
const EYES = colorNumber(FUZZBALL.ink);

/** The least contrast a lane keeps against the board, and a lit lane against both: about as far apart as the design's lanes stand. */
const SHADE = 1.07;

/** Returns each kind's fuzzball in its ink, named for its kind. */
function fuzzballsIn(kinds: ArtPalette["kinds"]): readonly Named[] {
  return KIND_IDS.map((kind) => [`${kind} fuzzball`, kinds[kind]]);
}

/** Returns a color as a number, `0xrrggbb`, each channel rounded as the browser paints it. */
function numberOf([red, green, blue]: Rgb): number {
  return (Math.round(red) << 16) | (Math.round(green) << 8) | Math.round(blue);
}

// Everything the player must tell from what it lies on keeps 3:1, the bar
// for graphics, in every palette: each kind, which a tuft of its fluff
// takes too; the tray's edges, its rails, floor, knobs and rim, which show
// where a clump may go; static, which fills the rails, lights their knobs
// once full and runs along a row as it clears; and the cores of static's
// sparks, at the rails' tops and the head of a row's static. Each lies on
// the board, in the sky and in the tray, and on its lanes, lit or not. The
// static in the rails, dimmed while the meter fills, keeps it against the
// board, where its sides and its end are told. The eyes keep it against
// each kind, and so do worry's brows, which are drawn in the eyes' ink.
//
// A lane against the board, and a lit lane against either, keep only a
// shade, as the design's do: each kind keeps 3:1 against them all, so no
// lane may stand further off the board. They keep 1.07:1 at the least, so
// the lanes, and the lanes the clump in play lights in place of any mark
// where it will land, never fade into the board.
//
// The lines written over the board, a clear's points and a chain's mark,
// keep 4.5:1, the bar for text, against the board. Each is outlined in the
// board's own ground, so that is what it is read against, whatever lies
// under it.
//
// Some keep less, which a player needn't tell apart. The wall round the
// board, which only frames it, as the tray's edges show where play ends.
// Static against the empty rail: no ink keeps 3:1 against both the board
// and a rail that keeps 3:1 against it, so the static runs wider than the
// rail, and its sides and its end are told against the board. A row's
// static against the fuzzballs it runs across, which frizz as it reaches
// them. And a spark's halo, drawn faint beneath its core.
describe("the art's contrast", () => {
  holdContrast(({ id, mode }) => {
    const palette = artPalette(PALETTES.rolesIn(id, ART_ROLES), mode);
    const grounds: readonly Named[] = [
      ["board", palette.tray],
      ["lane", palette.lane],
      ["lit lane", palette.laneLit],
    ];
    const kinds = fuzzballsIn(palette.kinds);
    const marks: readonly Named[] = [
      ...kinds,
      ["tray's edge", palette.edge],
      ["static", palette.static],
      ["spark's core", palette.sparkCore],
    ];
    return [
      ...grounds.flatMap(([ground, color]) => against(ground, color, marks)),
      ...against("board", palette.tray, [
        [
          "rails' static while the meter fills",
          mixColors(palette.static, palette.tray, FILLING_STATIC_ALPHA),
        ],
      ]),
      ...kinds.flatMap(([kind, color]) =>
        against(kind, color, [["eyes", EYES]]),
      ),
      ...against(
        "board",
        palette.tray,
        [
          ["lane", palette.lane],
          ["lit lane", palette.laneLit],
        ],
        SHADE,
      ),
      ...against("lane", palette.lane, [["lit lane", palette.laneLit]], SHADE),
      ...against("board", palette.tray, [["lines' text", palette.text]], TEXT),
    ];
  });
});

// Shake's meter is a track edged in the muted ink, so the track's end shows
// against the quiet button it lies on until the meter is full, a button
// dim all that time, so never lit by a hover. Its static, the warning on
// the raised panel, and, once full, its edge and static in the warning's
// own ink on the warning, are pairs the house's palettes hold.
//
// Pocket's clump lies in a slot edged and filled as the meter's track is,
// since a fuzzball keeps less than 3:1 on Pocket lit by a hover in a light
// palette. The slot's edge keeps 3:1 on the button, lit or not.
//
// Waiting's fuzzballs, each kind in its own ink, lie on Waiting's card, a
// wash over the page under or beside the board, and over the bar's glass
// in the bar, which, in a dark palette, lets the page show through.
describe("the shell's contrast", () => {
  holdContrast(({ id, mode }) => {
    const roles = PALETTES.palette(id);
    const page = paint("var(--fz-page)", roles);
    const button = paint("var(--fz-wash-3)", roles, page);
    const lit = paint("var(--fz-wash-4)", roles, page);
    const edge = numberOf(paint("var(--fz-muted)", roles));
    const bar = paint("var(--fz-bar-glass)", roles, page);
    const fuzzballs = fuzzballsIn(
      artPalette(PALETTES.rolesIn(id, ART_ROLES), mode).kinds,
    );
    return [
      ...against("Shake button", numberOf(button), [
        ["Shake's track edge", edge],
      ]),
      ...against("Pocket button", numberOf(button), [
        ["Pocket's slot edge", edge],
      ]),
      ...against("Pocket button lit", numberOf(lit), [
        ["Pocket's slot edge", edge],
      ]),
      ...against(
        "Pocket's slot",
        numberOf(paint("var(--fz-panel-raised)", roles)),
        fuzzballs,
      ),
      ...against(
        "Waiting card on the page",
        numberOf(paint("var(--fz-wash-2)", roles, page)),
        fuzzballs,
      ),
      ...against(
        "Waiting card in the bar",
        numberOf(paint("var(--fz-wash-2)", roles, bar)),
        fuzzballs,
      ),
    ];
  });
});

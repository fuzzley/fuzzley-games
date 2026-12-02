// The stage at rest as one list of commands, as the design's look.mjs's
// stageSvg() draws it: the backdrop, or a room drawn as its roomSvg() draws
// one, then the fuzzball's shadow on its ground and the fuzzball and what
// it wears in STAGE_LAYERS' order, as its dollSvg() draws them, set on the
// stage at the scale and on the ground stageLayout() places it by, the
// whole clipped to the stage's round corners. It knows no Phaser and no
// page: the shell paints it as the picture and shows it, and a room alone,
// as a tile of the house card. A room's things are drawn through a
// function handed in, which gives ROOM_ART's drawings, so the room's
// module is loaded only where a room shows.

import { dyeOf } from "@fz/dress-up/rules/slots";
import {
  ROOM_THINGS,
  type RoomThing,
  type RoomThingId,
} from "../../rules/catalog/room_things";
import type { WornSlot } from "../../rules/catalog/slots";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import { WARDROBE } from "../../rules/catalog/wardrobe";
import type { Decor, Placed } from "../../rules/house/decor";
import type { Look, Worn } from "../../rules/look/look";
import type { ArtPalette, DyeInks } from "../art/art_palette";
import { backdropBehind } from "../art/backdrops";
import { RADIUS } from "../art/doll";
import type { ThingDrawing } from "../art/drawing";
import { eyes } from "../art/eyes";
import type { Face } from "../art/faces";
import { type Art, boxPath, group, polar, r1 } from "../art/kit";
import { lightOf } from "../art/room/lights";
import { ROOM_SIDE } from "../art/room/plan";
import { sparkStrength, sparks } from "../art/sparks";
import { THING_ART } from "../art/things";
import { type Surface, surfaceBehind } from "../colors/deepen";
import type { FeelTuning } from "../moment/feel";
import { behindOf } from "./behind";
import { furArt } from "./fur_art";
import { SEAT_DROP, shadowArt } from "./stage_parts";
import type { StageLayer } from "./stage_layers";
import { ON_STAGE, fuzzballGround, placeOf } from "./stage_layout";
import type { OnStage } from "./stage_view";

/** Returns a room thing's drawing, as ROOM_ART gives it: handed in by whoever loaded ROOM_ART's module, so the room's chunk stays out of the main one. */
export type RoomArtOf = (id: RoomThingId) => ThingDrawing;

/** Says how the stage is drawn at rest, beyond what stands on it and its palette. */
export interface StageOptions {
  /** How round the stage's corners are, as a radius in its units: its layout's rounding on the screen, none in a picture. */
  readonly rounding: number;
  /** The feel's numbers, a clinger's size stuck in the fur among them. */
  readonly feel: FeelTuning;
  /** The face the fuzzball makes, its eyes at rest where it gives none. */
  readonly face?: Face;
  /** Each room thing's drawing, for a stage that shows a room. */
  readonly roomArt?: RoomArtOf;
}

/** The layers of the stage the fuzzball and what it wears are drawn in, back to front: the run of STAGE_LAYERS from a seat's part behind to its part in front, which its spec holds it to. */
export const DOLL_LAYERS = [
  "seatBehind",
  "neckBehind",
  "fur",
  "neck",
  "eyes",
  "face",
  "glasses",
  "hat",
  "clingers",
  "sparks",
  "seat",
] as const satisfies readonly StageLayer[];

/** A layer of the stage the fuzzball or what it wears is drawn in, such as "hat". */
export type DollLayer = (typeof DOLL_LAYERS)[number];

/** Half the stage's side, in its units, its middle at the origin. */
const HALF = ROOM_SIDE / 2;

/** The spots whose things stand before a room's walls, and before its floor, so the surface behind a pale one deepens, as the design's room.mjs has them. */
const BEFORE = {
  walls: ["window", "hanging", "above", "big", "corner"],
  floor: ["rug", "big", "corner"],
} as const satisfies Readonly<Record<Surface, readonly SpotId[]>>;

/**
 * Returns the fuzzball and what it wears at rest, a layer at a time, each
 * in the fuzzball's units about its disc's middle, as the design's
 * dollSvg() draws them, making a face.
 */
export function dollLayers(
  look: Look,
  palette: ArtPalette,
  feel: FeelTuning,
  face: Face = "rest",
): Readonly<Record<DollLayer, Art>> {
  const dyed = (thing: Worn): DyeInks => palette.dyes[dyeOf(thing, WARDROBE)];
  const part = (slot: WornSlot, side: "draw" | "behind"): Art => {
    const thing = look[slot];
    if (thing === undefined) return [];
    const drawing: ThingDrawing = THING_ART[thing.id];
    return drawing[side]?.(dyed(thing), palette) ?? [];
  };
  const seat = (side: "draw" | "behind"): Art => {
    const drawn = part("seat", side);
    return drawn.length === 0 ? [] : group(`translate(0 ${SEAT_DROP})`, drawn);
  };
  const { charge } = look;
  return {
    seatBehind: seat("behind"),
    neckBehind: part("neck", "behind"),
    fur: furArt(look, palette, charge, 0, 1, false),
    neck: part("neck", "draw"),
    eyes: eyes(face, palette),
    face: part("face", "draw"),
    glasses: part("glasses", "draw"),
    hat: part("hat", "draw"),
    clingers: look.clingers.flatMap((clinger) => {
      const [x, y] = polar(clinger.out * RADIUS, clinger.at);
      const drawing: ThingDrawing = THING_ART[clinger.id];
      return group(
        `translate(${r1(x)} ${r1(y)}) rotate(${r1(clinger.turn)}) scale(${r1(feel.clingerSize * 100) / 100})`,
        drawing.draw(dyed(clinger), palette),
      );
    }),
    sparks: sparks(palette, sparkStrength(charge)),
    seat: seat("draw"),
  };
}

/**
 * Returns a room at rest, 400 units a side about its middle, its things
 * back to front, each lit one's light behind it, as the design's roomSvg()
 * draws one: its walls and its floor a tone deeper in a light palette
 * where a pale thing before them, or the pale fur of a fuzzball standing
 * in the room, would not stand out from them.
 */
export function roomDrawing(
  decor: Decor,
  palette: ArtPalette,
  artOf: RoomArtOf,
  fur?: number,
): Art {
  const inksOf = (placed: Placed): DyeInks =>
    palette.dyes[dyeOf(placed, ROOM_THINGS)];
  const behind = (surface: Surface, dye: DyeInks): DyeInks =>
    surfaceBehind(dye, surface, palette, [
      ...BEFORE[surface].flatMap((spot) => {
        const placed = decor[spot];
        return placed === undefined ? [] : [inksOf(placed).main];
      }),
      ...(fur === undefined ? [] : [fur]),
    ]);
  return SPOT_IDS.flatMap((spot) => {
    const placed = decor[spot];
    if (placed === undefined) return [];
    const drawing = artOf(placed.id);
    const thing: RoomThing = ROOM_THINGS[placed.id];
    const dye = inksOf(placed);
    return [
      ...(placed.lit === true
        ? lightOf(drawing.view, thing.answer?.light, palette)
        : []),
      ...drawing.draw(
        spot === "walls" || spot === "floor" ? behind(spot, dye) : dye,
        palette,
      ),
    ];
  });
}

/**
 * Returns what stands behind the fuzzball: the room being decorated, or
 * the room of the house its look stands in, or else its backdrop.
 *
 * @throws {RangeError} Where it is a room, and no room's drawings were
 *   handed in.
 */
function behindArt(
  on: OnStage,
  palette: ArtPalette,
  fur: number,
  roomArt: RoomArtOf | undefined,
): Art {
  const behind = behindOf(on, on.look, undefined);
  if (typeof behind === "string") return backdropBehind(behind, palette, fur);
  if (roomArt === undefined) {
    throw new RangeError(
      "The stage shows a room, and no room's drawings were handed in.",
    );
  }
  return roomDrawing(behind, palette, roomArt, fur);
}

/** Returns the outline of the stage, a square about its middle with its corners rounded to a radius, as an SVG rectangle rounds them. */
export function stageOutline(rounding: number): string {
  const corner = Math.min(r1(rounding), HALF);
  if (corner <= 0) return boxPath(-HALF, -HALF, HALF * 2, HALF * 2);
  const near = HALF - corner;
  const arc = `A${corner} ${corner} 0 0 1`;
  return [
    `M${-near} ${-HALF} H${near} ${arc} ${HALF} ${-near}`,
    `V${near} ${arc} ${near} ${HALF}`,
    `H${-near} ${arc} ${-HALF} ${near}`,
    `V${-near} ${arc} ${-near} ${-HALF} Z`,
  ].join(" ");
}

/**
 * Returns the stage at rest, 400 units a side about its middle: what
 * stands behind the fuzzball, its shadow on its ground, and the fuzzball
 * and what it wears in STAGE_LAYERS' order, set at 80% on the dressing
 * room's stage and at 42% standing in a room being decorated, as
 * stageLayout() places it, the whole clipped to the stage's round corners.
 *
 * @throws {RangeError} Where the stage shows a room, and no room's
 *   drawings were handed in.
 */
export function stageDrawing(
  on: OnStage,
  palette: ArtPalette,
  options: StageOptions,
): Art {
  const { look } = on;
  const { scale, drop } = fuzzballGround(placeOf(on));
  const seated = look.seat !== undefined;
  const doll = dollLayers(look, palette, options.feel, options.face);
  return group(
    "",
    [
      ...behindArt(on, palette, palette.dyes[look.dye].main, options.roomArt),
      ...group(
        `translate(0 ${ON_STAGE.ground + drop}) scale(${scale}) translate(0 ${-ON_STAGE.ground})`,
        [
          ...shadowArt(seated, palette.mode, true),
          ...group(
            `translate(0 ${seated ? ON_STAGE.seated : ON_STAGE.standing})`,
            DOLL_LAYERS.flatMap((layer) => doll[layer]),
          ),
        ],
      ),
    ],
    { clip: { d: stageOutline(options.rounding) } },
  );
}

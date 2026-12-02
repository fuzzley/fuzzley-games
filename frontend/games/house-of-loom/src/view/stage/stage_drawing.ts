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

import { isBackdropId } from "../../rules/catalog/backdrops";
import {
  type Answer,
  ROOM_THINGS,
  type RoomThing,
  type RoomThingId,
} from "../../rules/catalog/room_things";
import type { WornSlot } from "../../rules/catalog/slots";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import { type ThingId, WARDROBE } from "../../rules/catalog/wardrobe";
import type { Decor, Placed } from "../../rules/house/decor";
import { decorBehind } from "../../rules/house/room_backdrop";
import type { Look, Worn } from "../../rules/look/look";
import type { ArtPalette, DyeInks } from "../art/art_palette";
import { backdropBehind } from "../art/backdrops";
import { RADIUS, type Press, body } from "../art/doll";
import type { ThingDrawing, View } from "../art/drawing";
import { eyes } from "../art/eyes";
import type { Face } from "../art/faces";
import { type Art, boxPath, disc, group, oval, polar, r1 } from "../art/kit";
import { ROOM_SIDE } from "../art/room/plan";
import { sparkStrength, sparks } from "../art/sparks";
import { THING_ART } from "../art/things";
import { HAT_ART, type HatDrawing } from "../art/wardrobe/hats";
import { type Surface, surfaceBehind } from "../colors/deepen";
import type { FeelTuning } from "../moment/feel";
import type { StageLayer } from "./stage_layers";
import { ON_STAGE, fuzzballGround } from "./stage_layout";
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

/** How far below the fuzzball a seat is drawn, as the design's dollSvg() drops it. */
const SEAT_DROP = 12;

/**
 * The fuzzball's shadow on its ground, as the design's stageSvg() lays it
 * in the fuzzball's units: an oval under it standing, and a wider, flatter
 * one under a seat, in a dark ink by the palette's mode, faint.
 */
const SHADOW = {
  standing: { y: 110, across: 84, down: 11 },
  seated: { y: 172, across: 104, down: 9 },
  ink: { dark: 0x050a14, light: 0x3a4658 },
  opacity: 0.22,
} as const;

/** Half the stage's side, in its units, its middle at the origin. */
const HALF = ROOM_SIDE / 2;

/** The spots whose things stand before a room's walls, and before its floor, so the surface behind a pale one deepens, as the design's room.mjs has them. */
const BEFORE = {
  walls: ["window", "hanging", "above", "big", "corner"],
  floor: ["rug", "big", "corner"],
} as const satisfies Readonly<Record<Surface, readonly SpotId[]>>;

/**
 * How a lit thing's light is drawn behind it, as the design's roomSvg()
 * draws it: a disc of pale gold as wide as its light and one a share as
 * wide inside it, each at an opacity by the palette's mode.
 */
const GLOW = {
  inside: 0.62,
  outer: { dark: 0.2, light: 0.24 },
  inner: { dark: 0.22, light: 0.4 },
} as const;

/** Each hat by its id, as a thing worn by its id may be one, for the fur it presses flat. */
const HATS: Readonly<Partial<Record<ThingId, HatDrawing>>> = HAT_ART;

/** Returns the spans of the fur's edge pressed flat at rest: under a hat that presses any. */
function pressedBy(look: Look): readonly Press[] {
  const press = look.hat === undefined ? undefined : HATS[look.hat.id]?.press;
  return press === undefined ? [] : [press];
}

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
  const dyed = (thing: Worn): DyeInks =>
    palette.dyes[thing.dye ?? WARDROBE[thing.id].dye];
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
    fur: body(
      {
        cut: look.cut,
        charge,
        dye: palette.dyes[look.dye],
        pattern: look.pattern,
        second: palette.dyes[look.second ?? "cotton"],
      },
      { pressed: pressedBy(look) },
    ),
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

/** Returns the light a lit thing casts behind it, about its view's middle, where it casts one. */
function glow(view: View, light: Answer["light"], palette: ArtPalette): Art {
  if (light === undefined) return [];
  const [cx, cy, half] = view;
  const [lx, ly, wide] = light;
  const gold = palette.dyes.gold;
  const { mode } = palette;
  return [
    ...disc(
      cx + lx * half,
      cy + ly * half,
      wide * half,
      mode === "dark" ? gold.light : gold.main,
      { opacity: GLOW.outer[mode] },
    ),
    ...disc(
      cx + lx * half,
      cy + ly * half,
      wide * half * GLOW.inside,
      gold.light,
      {
        opacity: GLOW.inner[mode],
      },
    ),
  ];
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
  const dyeOf = (placed: Placed): DyeInks =>
    palette.dyes[placed.dye ?? ROOM_THINGS[placed.id].dye];
  const behind = (surface: Surface, dye: DyeInks): DyeInks =>
    surfaceBehind(dye, surface, palette, [
      ...BEFORE[surface].flatMap((spot) => {
        const placed = decor[spot];
        return placed === undefined ? [] : [dyeOf(placed).main];
      }),
      ...(fur === undefined ? [] : [fur]),
    ]);
  return SPOT_IDS.flatMap((spot) => {
    const placed = decor[spot];
    if (placed === undefined) return [];
    const drawing = artOf(placed.id);
    const thing: RoomThing = ROOM_THINGS[placed.id];
    const dye = dyeOf(placed);
    return [
      ...(placed.lit === true
        ? glow(drawing.view, thing.answer?.light, palette)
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
function behindOf(
  on: OnStage,
  palette: ArtPalette,
  fur: number,
  roomArt: RoomArtOf | undefined,
): Art {
  const decor = on.kind === "room" ? on.decor : decorBehind(on.look, on.house);
  if (decor === null) {
    const { backdrop } = on.look;
    return backdropBehind(
      isBackdropId(backdrop) ? backdrop : "plain",
      palette,
      fur,
    );
  }
  if (roomArt === undefined) {
    throw new RangeError(
      "The stage shows a room, and no room's drawings were handed in.",
    );
  }
  return roomDrawing(decor, palette, roomArt, fur);
}

/** Returns the fuzzball's shadow on its ground, in its units, standing or seated. */
function shadowOf(seated: boolean, palette: ArtPalette): Art {
  const { y, across, down } = seated ? SHADOW.seated : SHADOW.standing;
  return oval(0, y, across, down, SHADOW.ink[palette.mode], 0, {
    opacity: SHADOW.opacity,
  });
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
  const { scale, drop } = fuzzballGround(
    on.kind === "room" ? "room" : "dressingRoom",
  );
  const seated = look.seat !== undefined;
  const doll = dollLayers(look, palette, options.feel, options.face);
  return group(
    "",
    [
      ...behindOf(on, palette, palette.dyes[look.dye].main, options.roomArt),
      ...group(
        `translate(0 ${ON_STAGE.ground + drop}) scale(${scale}) translate(0 ${-ON_STAGE.ground})`,
        [
          ...shadowOf(seated, palette),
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

// The wardrobe's drawings by its things' ids: each thing worn, each cut
// and each backdrop, as a tile shows it and the stage draws it. A drawing
// whose art package hasn't landed is a stand-in, at the thing's view box
// as the design draws it, and its id is listed in `STAND_INS`, which each
// art package takes its ids off as it draws them.

import type { BackdropId } from "../../rules/catalog/backdrops";
import type { CutId } from "../../rules/catalog/cuts";
import type { RoomThingId } from "../../rules/catalog/room_things";
import type { ThingId } from "../../rules/catalog/wardrobe";
import { body } from "./doll";
import { type ThingDrawing, standIn } from "./drawing";
import { eyes } from "./eyes";
import { CLINGER_ART } from "./wardrobe/clingers";
import { NECK_ART } from "./wardrobe/neck";
import { SEAT_ART } from "./wardrobe/seats";

/** Returns a cut's drawing, as the design's file of it draws it: a fuzzball with that cut, Soft, in the dye, its eyes at rest. */
function cutDrawing(cut: CutId): ThingDrawing {
  return {
    view: [0, 0, 180],
    draw: (dye, palette) => [
      ...body({ cut, charge: 1, dye }),
      ...eyes("rest", palette),
    ],
  };
}

/** A drawing of the wardrobe's: a thing worn, by its id, or a cut or a backdrop, by its kind and id, as `start.json` names them. */
export type ThingArtId = ThingId | `cut:${CutId}` | `backdrop:${BackdropId}`;

/** A drawing of the wardrobe's or of the house's, a room thing's by its kind and id. */
export type ArtId = ThingArtId | `room:${RoomThingId}`;

/** The wardrobe's drawings, each worn thing's in the order the catalog lists them, then each cut's and each backdrop's. */
export const THING_ART = {
  beanie: standIn([0, -115.6, 93.6]),
  earmuffs: standIn([0, -50, 130]),
  nightcap: standIn([26.4, -110.8, 120]),
  partyHat: standIn([0, -132.4, 100.8]),
  propeller: standIn([0, -120.4, 88.8]),
  crown: standIn([0, -115.6, 91.2]),
  topHat: standIn([0, -125.2, 98.4]),
  beret: standIn([4.8, -103.6, 93.6]),
  sunHat: standIn([0, -103.6, 144]),
  witchHat: standIn([0, -137.2, 115.2]),
  pumpkin: standIn([0, -113.2, 91.2]),
  cap: standIn([26.4, -106, 117.6]),
  sweatband: standIn([0, -54, 104]),
  flowerCrown: standIn([0, -76, 96]),
  sprout: standIn([0, -137.2, 72]),
  antennae: standIn([0, -116, 76]),
  roundSpecs: standIn([0, -8.24, 107.52]),
  shades: standIn([0, -8.24, 107.52]),
  starSpecs: standIn([0, -8.24, 107.52]),
  monocle: standIn([29.12, 20.88, 87.36]),
  goggles: standIn([0, -8.24, 116.48]),
  eyePatch: standIn([0, -14.96, 116.48]),
  visor: standIn([0, -10.48, 116.48]),
  ...NECK_ART,
  cheeks: standIn([0, 4, 80]),
  freckles: standIn([0, 4, 80]),
  lashes: standIn([0, -8, 70]),
  mustache: standIn([0, 28, 74]),
  starPaint: standIn([30, 10, 60]),
  fangs: standIn([0, 18, 56]),
  brows: standIn([0, -20, 70]),
  ...CLINGER_ART,
  ...SEAT_ART,
  "cut:round": cutDrawing("round"),
  "cut:spiky": cutDrawing("spiky"),
  "cut:topknot": cutDrawing("topknot"),
  "cut:curly": cutDrawing("curly"),
  "cut:fringe": cutDrawing("fringe"),
  "cut:tufts": cutDrawing("tufts"),
  "cut:mohawk": cutDrawing("mohawk"),
  "cut:shaggy": cutDrawing("shaggy"),
  "cut:bunches": cutDrawing("bunches"),
  "cut:smooth": cutDrawing("smooth"),
  "cut:star": cutDrawing("star"),
  "cut:swirl": cutDrawing("swirl"),
  "backdrop:plain": standIn([0, 0, 200]),
  "backdrop:beach": standIn([0, 0, 200]),
  "backdrop:snow": standIn([0, 0, 200]),
  "backdrop:stage": standIn([0, 0, 200]),
  "backdrop:moonlit": standIn([0, 0, 200]),
  "backdrop:field": standIn([0, 0, 200]),
  "backdrop:party": standIn([0, 0, 200]),
  "backdrop:space": standIn([0, 0, 200]),
  "backdrop:meadow": standIn([0, 0, 200]),
} as const satisfies Readonly<Record<ThingArtId, ThingDrawing>>;

/**
 * Every drawing still a stand-in, of the wardrobe's and of the house's,
 * which each art package takes its ids off as it draws them.
 */
export const STAND_INS = [
  "beanie",
  "earmuffs",
  "nightcap",
  "partyHat",
  "propeller",
  "crown",
  "topHat",
  "beret",
  "sunHat",
  "witchHat",
  "pumpkin",
  "cap",
  "sweatband",
  "flowerCrown",
  "sprout",
  "antennae",
  "roundSpecs",
  "shades",
  "starSpecs",
  "monocle",
  "goggles",
  "eyePatch",
  "visor",
  "cheeks",
  "freckles",
  "lashes",
  "mustache",
  "starPaint",
  "fangs",
  "brows",
  "backdrop:plain",
  "backdrop:beach",
  "backdrop:snow",
  "backdrop:stage",
  "backdrop:moonlit",
  "backdrop:field",
  "backdrop:party",
  "backdrop:space",
  "backdrop:meadow",
  "room:paint",
  "room:stripes",
  "room:dots",
  "room:panels",
  "room:woven",
  "room:starsWall",
  "room:tilesWall",
  "room:boards",
  "room:checkers",
  "room:carpet",
  "room:mat",
  "room:squareWindow",
  "room:roundWindow",
  "room:archedWindow",
  "room:shutters",
  "room:moonWindow",
  "room:windowBox",
  "room:tapestry",
  "room:portrait",
  "room:clock",
  "room:yarnShelf",
  "room:bunting",
  "room:mirror",
  "room:cobweb",
  "room:pennant",
  "room:starMap",
  "room:pendant",
  "room:paperLantern",
  "room:starMobile",
  "room:hangingPlant",
  "room:flags",
  "room:chandelier",
  "room:paperBats",
  "room:roundRug",
  "room:braided",
  "room:runner",
  "room:starRug",
  "room:flowerRug",
  "room:patchwork",
  "room:shag",
  "room:sofa",
  "room:bed",
  "room:loom",
  "room:stove",
  "room:tub",
  "room:bookshelf",
  "room:teaTable",
  "room:toyChest",
  "room:wardrobe",
  "room:goal",
  "room:deckChair",
  "room:floorLamp",
  "room:plant",
  "room:yarnBasket",
  "room:vase",
  "room:cactus",
  "room:telescope",
  "room:jackLantern",
  "room:ballBin",
  "room:rockingHorse",
] as const satisfies readonly ArtId[];

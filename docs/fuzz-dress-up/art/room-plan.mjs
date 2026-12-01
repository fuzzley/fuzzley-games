/**
 * The plan every room of the house is drawn to: a square 400 units a side
 * with its middle at the origin, 8 spots in it, and the catalog of the 60
 * things that go in them. It draws nothing; `decor-shell.mjs` and
 * `decor-floor.mjs` hold the drawings and `room.mjs` puts a room together.
 */

/**
 * @import { Dye, Palette } from "./palette.mjs"
 * @import { Style } from "./wardrobe.mjs"
 */

/**
 * @typedef {"walls" | "floor" | "rug" | "window" | "hanging" | "big" | "corner" | "above"} Spot
 */

/**
 * @typedef {object} Entry One thing in the catalog, before its drawing.
 * @property {string} id
 * @property {string} name What a player reads on its tile.
 * @property {Spot} spot
 * @property {Style[]} styles
 * @property {string} dye The dye it comes in.
 */

/**
 * @typedef {object} Drawing How one thing of the catalog is drawn.
 * @property {[number, number, number]} view The middle and half-width of
 *   its picture, for a tile that shows it alone.
 * @property {(c: Dye, p: Palette) => string} draw SVG in the room's own
 *   units, at the place its spot gives it.
 */

/**
 * @typedef {Entry & Drawing} RoomThing
 */

/**
 * @typedef {{id: string, dye?: string, lit?: boolean}} Placed A thing in a
 *   room, with the dye it was given where that is not the one it comes in,
 *   and whether its light is on.
 */

/**
 * @typedef {object} Answer How a thing answers a tap.
 * @property {"swing" | "rock" | "bounce" | "flutter" | "pulse"} move
 * @property {string} sound The sound it makes, less the "answer-" its name
 *   begins with.
 * @property {"stars" | "drops" | "steam"} [fx] What flies from it.
 * @property {[number, number, number]} [light] Where its light falls once
 *   lit, and how wide: the middle and the radius, as shares of half its
 *   picture's width from the picture's middle. A thing with a light keeps it
 *   on until it is tapped again.
 * @property {string} does What a player sees, in words.
 */

/**
 * @typedef {object} Decor How one room is decorated.
 * @property {Placed} walls
 * @property {Placed} floor
 * @property {Placed} [rug]
 * @property {Placed} [window]
 * @property {Placed} [hanging]
 * @property {Placed} [big]
 * @property {Placed} [corner]
 * @property {Placed} [above]
 */

/** Where the wall meets the floor. */
export const FLOOR_LINE = 90;

/**
 * The spots, back to front, each with the box its things are drawn inside:
 * the left edge, the top, the width and the height. A fuzzball stands in the
 * middle of the floor, its feet near y = 160, so the middle of the room is
 * left to it.
 */
export const SPOTS = /** @type {const} */ ({
  walls: { name: "Walls", box: [-200, -200, 400, 290], must: true },
  floor: { name: "Floor", box: [-200, 90, 400, 110], must: true },
  window: { name: "Window", box: [-170, -160, 124, 124], must: false },
  hanging: { name: "Wall", box: [52, -158, 116, 104], must: false },
  above: { name: "Above", box: [-70, -200, 140, 84], must: false },
  rug: { name: "Rug", box: [-130, 118, 260, 72], must: false },
  big: { name: "Furniture", box: [-198, -40, 128, 196], must: false },
  corner: { name: "Corner", box: [100, 0, 96, 156], must: false },
});

/** The spots in the order a room is drawn, back to front. */
export const SPOT_ORDER = /** @type {Spot[]} */ (Object.keys(SPOTS));

/** @type {Entry[]} */
export const CATALOG = [
  {
    id: "paint",
    name: "Painted walls",
    spot: "walls",
    styles: [],
    dye: "lint",
  },
  {
    id: "stripes",
    name: "Striped walls",
    spot: "walls",
    styles: ["fancy"],
    dye: "teal",
  },
  {
    id: "dots",
    name: "Dotted walls",
    spot: "walls",
    styles: ["silly"],
    dye: "pink",
  },
  {
    id: "panels",
    name: "Paneled walls",
    spot: "walls",
    styles: ["cozy"],
    dye: "cocoa",
  },
  {
    id: "woven",
    name: "Woven walls",
    spot: "walls",
    styles: ["cozy"],
    dye: "orange",
  },
  {
    id: "starsWall",
    name: "Starry walls",
    spot: "walls",
    styles: ["starry"],
    dye: "violet",
  },
  {
    id: "tilesWall",
    name: "Tiled walls",
    spot: "walls",
    styles: [],
    dye: "blue",
  },

  {
    id: "boards",
    name: "Floorboards",
    spot: "floor",
    styles: [],
    dye: "cocoa",
  },
  {
    id: "checkers",
    name: "Checkered floor",
    spot: "floor",
    styles: ["silly"],
    dye: "lint",
  },
  {
    id: "carpet",
    name: "Carpet",
    spot: "floor",
    styles: ["cozy"],
    dye: "coral",
  },
  {
    id: "mat",
    name: "Woven mat",
    spot: "floor",
    styles: ["sunny"],
    dye: "gold",
  },

  {
    id: "squareWindow",
    name: "Curtains",
    spot: "window",
    styles: ["cozy"],
    dye: "coral",
  },
  {
    id: "roundWindow",
    name: "Round window",
    spot: "window",
    styles: ["fancy"],
    dye: "gold",
  },
  {
    id: "archedWindow",
    name: "Arched window",
    spot: "window",
    styles: ["fancy"],
    dye: "violet",
  },
  {
    id: "shutters",
    name: "Shutters",
    spot: "window",
    styles: ["sunny"],
    dye: "teal",
  },
  {
    id: "moonWindow",
    name: "Moon window",
    spot: "window",
    styles: ["starry", "spooky"],
    dye: "blue",
  },
  {
    id: "windowBox",
    name: "Window box",
    spot: "window",
    styles: ["garden"],
    dye: "green",
  },

  {
    id: "tapestry",
    name: "Tapestry",
    spot: "hanging",
    styles: ["fancy"],
    dye: "coral",
  },
  {
    id: "portrait",
    name: "Portrait",
    spot: "hanging",
    styles: ["silly"],
    dye: "gold",
  },
  { id: "clock", name: "Clock", spot: "hanging", styles: [], dye: "teal" },
  {
    id: "yarnShelf",
    name: "Yarn shelf",
    spot: "hanging",
    styles: ["cozy"],
    dye: "pink",
  },
  {
    id: "bunting",
    name: "Bunting",
    spot: "hanging",
    styles: ["silly"],
    dye: "coral",
  },
  {
    id: "mirror",
    name: "Mirror",
    spot: "hanging",
    styles: ["fancy"],
    dye: "gold",
  },
  {
    id: "cobweb",
    name: "Cobweb",
    spot: "hanging",
    styles: ["spooky"],
    dye: "cotton",
  },
  {
    id: "pennant",
    name: "Pennant",
    spot: "hanging",
    styles: ["sporty"],
    dye: "green",
  },
  {
    id: "starMap",
    name: "Star map",
    spot: "hanging",
    styles: ["starry"],
    dye: "blue",
  },

  {
    id: "pendant",
    name: "Hanging lamp",
    spot: "above",
    styles: [],
    dye: "gold",
  },
  {
    id: "paperLantern",
    name: "Paper lantern",
    spot: "above",
    styles: ["sunny"],
    dye: "orange",
  },
  {
    id: "starMobile",
    name: "Star mobile",
    spot: "above",
    styles: ["starry"],
    dye: "gold",
  },
  {
    id: "hangingPlant",
    name: "Hanging plant",
    spot: "above",
    styles: ["garden"],
    dye: "green",
  },
  {
    id: "flags",
    name: "String of flags",
    spot: "above",
    styles: ["sporty"],
    dye: "blue",
  },
  {
    id: "chandelier",
    name: "Chandelier",
    spot: "above",
    styles: ["fancy"],
    dye: "gold",
  },
  {
    id: "paperBats",
    name: "Paper bats",
    spot: "above",
    styles: ["spooky"],
    dye: "violet",
  },

  {
    id: "roundRug",
    name: "Round rug",
    spot: "rug",
    styles: ["cozy"],
    dye: "coral",
  },
  {
    id: "braided",
    name: "Braided rug",
    spot: "rug",
    styles: ["garden"],
    dye: "green",
  },
  {
    id: "runner",
    name: "Striped runner",
    spot: "rug",
    styles: ["sporty"],
    dye: "blue",
  },
  {
    id: "starRug",
    name: "Star rug",
    spot: "rug",
    styles: ["starry"],
    dye: "gold",
  },
  {
    id: "flowerRug",
    name: "Flower rug",
    spot: "rug",
    styles: ["garden"],
    dye: "pink",
  },
  {
    id: "patchwork",
    name: "Patchwork rug",
    spot: "rug",
    styles: ["silly"],
    dye: "orange",
  },
  {
    id: "shag",
    name: "Shaggy rug",
    spot: "rug",
    styles: ["cozy"],
    dye: "cotton",
  },

  { id: "sofa", name: "Sofa", spot: "big", styles: ["cozy"], dye: "teal" },
  { id: "bed", name: "Bed", spot: "big", styles: ["cozy"], dye: "violet" },
  { id: "loom", name: "Loom", spot: "big", styles: ["cozy"], dye: "coral" },
  { id: "stove", name: "Stove", spot: "big", styles: [], dye: "lint" },
  { id: "tub", name: "Bathtub", spot: "big", styles: ["silly"], dye: "cotton" },
  {
    id: "bookshelf",
    name: "Bookshelf",
    spot: "big",
    styles: ["fancy"],
    dye: "cocoa",
  },
  {
    id: "teaTable",
    name: "Tea table",
    spot: "big",
    styles: ["garden"],
    dye: "lime",
  },
  {
    id: "toyChest",
    name: "Toy chest",
    spot: "big",
    styles: ["silly"],
    dye: "orange",
  },
  {
    id: "wardrobe",
    name: "Creaky wardrobe",
    spot: "big",
    styles: ["spooky"],
    dye: "cocoa",
  },
  { id: "goal", name: "Goal", spot: "big", styles: ["sporty"], dye: "cotton" },
  {
    id: "deckChair",
    name: "Deck chair",
    spot: "big",
    styles: ["sunny"],
    dye: "coral",
  },

  {
    id: "floorLamp",
    name: "Floor lamp",
    spot: "corner",
    styles: ["fancy"],
    dye: "gold",
  },
  {
    id: "plant",
    name: "Potted plant",
    spot: "corner",
    styles: ["garden"],
    dye: "green",
  },
  {
    id: "yarnBasket",
    name: "Yarn basket",
    spot: "corner",
    styles: ["cozy"],
    dye: "pink",
  },
  {
    id: "vase",
    name: "Vase of flowers",
    spot: "corner",
    styles: ["sunny"],
    dye: "blue",
  },
  {
    id: "cactus",
    name: "Cactus",
    spot: "corner",
    styles: ["sunny"],
    dye: "green",
  },
  {
    id: "telescope",
    name: "Telescope",
    spot: "corner",
    styles: ["starry"],
    dye: "lint",
  },
  {
    id: "jackLantern",
    name: "Jack-o'-lantern",
    spot: "corner",
    styles: ["spooky"],
    dye: "orange",
  },
  {
    id: "ballBin",
    name: "Ball bin",
    spot: "corner",
    styles: ["sporty"],
    dye: "blue",
  },
  {
    id: "rockingHorse",
    name: "Rocking horse",
    spot: "corner",
    styles: ["silly"],
    dye: "cocoa",
  },
];

/**
 * How each thing that may be taken out of a room answers a tap. Walls and
 * floors do not answer.
 *
 * @type {Record<string, Answer>}
 */
export const ANSWERS = {
  squareWindow: {
    move: "flutter",
    sound: "swish",
    does: "The curtains ruffle.",
  },
  roundWindow: { move: "pulse", sound: "tink", does: "The pane rings." },
  archedWindow: { move: "pulse", sound: "tink", does: "The pane rings." },
  shutters: { move: "flutter", sound: "creak", does: "The shutters rattle." },
  moonWindow: {
    move: "pulse",
    sound: "twinkle",
    fx: "stars",
    does: "Stars come out.",
  },
  windowBox: { move: "rock", sound: "rustle", does: "The flowers nod." },

  tapestry: { move: "swing", sound: "swish", does: "It sways on its rod." },
  portrait: {
    move: "swing",
    sound: "creak",
    does: "It tips, then rights itself.",
  },
  clock: { move: "pulse", sound: "tick", does: "It ticks, tocks and chimes." },
  yarnShelf: { move: "bounce", sound: "boing", does: "The yarn wobbles." },
  bunting: { move: "flutter", sound: "swish", does: "It flutters." },
  mirror: { move: "pulse", sound: "tink", fx: "stars", does: "It glints." },
  cobweb: {
    move: "bounce",
    sound: "boing",
    does: "The spider bobs on its thread.",
  },
  pennant: { move: "flutter", sound: "swish", does: "It flutters." },
  starMap: {
    move: "pulse",
    sound: "twinkle",
    fx: "stars",
    does: "Its stars twinkle.",
  },

  pendant: {
    move: "swing",
    sound: "click",
    light: [0, 0.3, 1.3],
    does: "It swings, and its light goes on or off.",
  },
  paperLantern: {
    move: "swing",
    sound: "click",
    light: [0, 0.15, 1.25],
    does: "It swings, and its light goes on or off.",
  },
  starMobile: {
    move: "swing",
    sound: "twinkle",
    fx: "stars",
    does: "It turns and twinkles.",
  },
  hangingPlant: { move: "swing", sound: "rustle", does: "It swings." },
  flags: { move: "flutter", sound: "swish", does: "The flags flutter." },
  chandelier: {
    move: "swing",
    sound: "tinkle",
    light: [0, 0.1, 1.35],
    does: "It tinkles, and its light goes on or off.",
  },
  paperBats: { move: "flutter", sound: "swish", does: "The bats flap." },

  roundRug: { move: "flutter", sound: "swish", does: "It ripples." },
  braided: { move: "flutter", sound: "swish", does: "It ripples." },
  runner: { move: "flutter", sound: "swish", does: "It ripples." },
  starRug: {
    move: "flutter",
    sound: "twinkle",
    fx: "stars",
    does: "It ripples, and its star twinkles.",
  },
  flowerRug: { move: "flutter", sound: "swish", does: "It ripples." },
  patchwork: { move: "flutter", sound: "swish", does: "It ripples." },
  shag: { move: "bounce", sound: "rustle", does: "It ruffles." },

  sofa: { move: "bounce", sound: "boing", does: "It bounces." },
  bed: { move: "bounce", sound: "boing", does: "It bounces." },
  loom: { move: "pulse", sound: "clack", does: "It weaves a row." },
  stove: {
    move: "pulse",
    sound: "whistle",
    fx: "steam",
    does: "The kettle puffs.",
  },
  tub: {
    move: "bounce",
    sound: "splash",
    fx: "drops",
    does: "A splash. The duck bobs.",
  },
  bookshelf: {
    move: "rock",
    sound: "creak",
    does: "The books lean and settle.",
  },
  teaTable: { move: "pulse", sound: "tink", does: "The cups clink." },
  toyChest: { move: "bounce", sound: "boing", does: "The lid hops." },
  wardrobe: { move: "rock", sound: "creak", does: "It creaks." },
  goal: { move: "flutter", sound: "swish", does: "The net ripples." },
  deckChair: { move: "rock", sound: "creak", does: "It rocks." },

  floorLamp: {
    move: "rock",
    sound: "click",
    light: [0, -0.5, 1.05],
    does: "Its light goes on or off.",
  },
  plant: { move: "rock", sound: "rustle", does: "Its leaves rustle." },
  yarnBasket: { move: "bounce", sound: "boing", does: "The yarn hops." },
  vase: { move: "rock", sound: "tink", does: "It wobbles." },
  cactus: { move: "rock", sound: "rustle", does: "It wobbles." },
  telescope: {
    move: "rock",
    sound: "twinkle",
    fx: "stars",
    does: "It swivels to a star.",
  },
  jackLantern: {
    move: "bounce",
    sound: "click",
    light: [0, 0.05, 1.1],
    does: "Its grin lights up, or goes dark.",
  },
  ballBin: { move: "bounce", sound: "boing", does: "The balls bounce." },
  rockingHorse: { move: "rock", sound: "creak", does: "It rocks." },
};

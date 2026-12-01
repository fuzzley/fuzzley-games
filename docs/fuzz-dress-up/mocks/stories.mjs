/**
 * The mocks' screens and stories: each a game to start from and the taps to
 * play on it, so every picture and clip shows what the sketch really does.
 */

/**
 * @import { Game } from "../sketch/room/game.mjs"
 */

import { ROOM } from "../art/room.mjs";
import { GUESTS } from "../requests/guests.mjs";
import { LIANA_SAYS } from "../requests/liana.mjs";
import { REQUESTS, lookOf } from "../requests/requests.mjs";
import { newHouse } from "../sketch/house.mjs";
import { newGame } from "../sketch/room/game.mjs";

/**
 * @import { Decor } from "../art/room-plan.mjs"
 */

/**
 * @typedef {object} Story A game played by a script of taps.
 * @property {string} id The file's name.
 * @property {string} title
 * @property {() => Game} start
 * @property {[number, string][]} taps A time in ms and what is tapped: an
 *   act a hit carries, `tile=<id>` for a thing on the open shelf, or
 *   `release` for the finger lifting from the fuzzball.
 * @property {[number, string][]} shots The moments a storyboard shows, each
 *   with its caption.
 * @property {number} [clip] How long the story's clip runs, in ms, where it
 *   has one.
 */

/**
 * Starts a game on a request, every request before it granted in full.
 *
 * @param {number} number
 * @param {Partial<Game>} [more]
 * @returns {Game}
 */
function onRequest(number, more = {}) {
  return newGame({
    visit: number,
    look: REQUESTS[number - 1].request.arrives,
    stars: REQUESTS.map((_, i) => (i < number - 1 ? 3 : 0)),
    ...more,
  });
}

/**
 * Starts a game in the dressing room with a number of requests granted.
 *
 * @param {number} granted
 * @param {Partial<Game>} [more]
 * @returns {Game}
 */
function inRoom(granted, more = {}) {
  return newGame({
    stars: REQUESTS.map((_, i) => (i < granted ? 3 : 0)),
    ...more,
  });
}

/**
 * Starts a game in a room of the house, with a number of requests granted.
 *
 * @param {string} den The room's id.
 * @param {Partial<Game>} [more]
 * @returns {Game}
 */
function inDen(den, more = {}) {
  return inRoom(12, { den, tab: "big", part: "big", ...more });
}

/**
 * Starts a game with a guest in the guest room, every guest before it
 * pleased in full.
 *
 * @param {number} number
 * @param {Partial<Decor>} [decor] What the guest room holds besides its
 *   walls and floor.
 * @param {Partial<Game>} [more]
 * @returns {Game}
 */
function onGuest(number, decor = {}, more = {}) {
  return inDen("guestRoom", {
    guest: number,
    look: GUESTS[number - 1].arrives,
    guestStars: GUESTS.map((_, i) => (i < number - 1 ? 3 : 0)),
    house: { ...newHouse(), guestRoom: { ...ROOM.guestRoom.decor, ...decor } },
    ...more,
  });
}

const PARTY = lookOf({
  cut: "tufts",
  dye: "violet",
  charge: 2,
  pattern: "tips",
  second: "gold",
  hat: "crown",
  glasses: "roundSpecs",
  neck: "bowTie",
  face: "cheeks",
  seat: "cushion",
  clingers: ["star", "heart", "bow"],
  backdrop: "party",
});

const BEACH = lookOf({
  cut: "curly",
  dye: "coral",
  charge: 1,
  hat: "sunHat",
  glasses: "shades",
  neck: "garland",
  backdrop: "beach",
});

const SUNNY = lookOf({
  cut: "curly",
  dye: "coral",
  charge: 1,
  hat: "sunHat",
  glasses: "shades",
});

const SNOWY = lookOf({
  cut: "topknot",
  dye: "violet",
  charge: 1,
  hat: "beanie",
  neck: "scarf",
  clingers: ["star"],
  backdrop: "snow",
});

const ALBUM = [
  BEACH,
  lookOf({
    cut: "spiky",
    dye: "lime",
    charge: 3,
    hat: "witchHat",
    backdrop: "meadow",
  }),
  PARTY,
  lookOf({
    cut: "round",
    dye: "gold",
    charge: 1,
    hat: "crown",
    neck: "pearls",
    seat: "cushion",
  }),
  lookOf({
    cut: "fringe",
    dye: "teal",
    charge: 0,
    glasses: "starSpecs",
    neck: "bandana",
    seat: "skateboard",
    backdrop: "field",
  }),
];

/**
 * The still screens, each a game as it stands.
 *
 * @type {Record<string, () => Game>}
 */
export const SCREENS = {
  "request-phone-dark": () =>
    onRequest(2, {
      look: SUNNY,
      undo: [SUNNY],
    }),
  "room-phone-dark": () =>
    inRoom(12, { look: PARTY, tab: "clinger", part: "clinger", undo: [PARTY] }),
  "room-phone-light": () =>
    inRoom(20, {
      palette: "felt",
      look: BEACH,
      tab: "neck",
      part: "neck",
      undo: [BEACH],
    }),
  "fur-static-phone-dark": () =>
    inRoom(30, {
      look: lookOf({
        cut: "spiky",
        dye: "teal",
        charge: 3,
        pattern: "spots",
        second: "gold",
        backdrop: "space",
      }),
      tab: "fur",
      part: "static",
    }),
  "fur-cut-phone-light": () =>
    inRoom(9, {
      palette: "felt",
      look: lookOf({ cut: "curly", dye: "pink", charge: 1 }),
      tab: "fur",
      part: "cut",
    }),
  "fur-color-phone-dark": () =>
    inRoom(4, {
      look: lookOf({ cut: "fringe", dye: "gold", charge: 1, hat: "cap" }),
      tab: "fur",
      part: "color",
    }),
  "scene-phone-dark": () =>
    inRoom(27, {
      look: lookOf({
        cut: "round",
        dye: "green",
        charge: 1,
        hat: "flowerCrown",
        seat: "flowerpot",
        backdrop: "meadow",
      }),
      tab: "scene",
      part: "backdrop",
    }),
  "arrives-phone-dark": () => onRequest(28, { card: { kind: "arrives" } }),
  "arrives-phone-light": () =>
    onRequest(19, { palette: "felt", card: { kind: "arrives" } }),
  "done-phone-dark": () =>
    onRequest(21, {
      look: SNOWY,
      card: { kind: "done", stars: 3, gift: "nightcap" },
    }),
  "done-one-star-phone-light": () =>
    onRequest(21, {
      palette: "felt",
      look: lookOf({ cut: "topknot", dye: "violet", charge: 1, hat: "sunHat" }),
      card: { kind: "done", stars: 1, gift: "nightcap" },
    }),
  "done-again-phone-light": () =>
    onRequest(21, {
      palette: "felt",
      look: SNOWY,
      stars: REQUESTS.map((_, i) => (i < 21 ? 3 : 0)),
      card: { kind: "done", stars: 3 },
    }),
  "requests-phone-light": () => {
    const stars = [3, 3, 2, 3, 1, 3, 2, 3, 3, 3, 2, 3, 1, 2, 3, 3, 2, 1, 3, 2];
    return newGame({
      palette: "felt",
      look: SNOWY,
      stars: REQUESTS.map((_, i) => stars[i] ?? 0),
      guestStars: [3, 2, 0, 0, 0, 0],
      card: {
        kind: "requests",
        stars: [...stars, 0],
        open: 21,
        guests: [3, 2, 0],
        guestOpen: 3,
      },
    });
  },
  "looks-phone-dark": () =>
    inRoom(12, {
      look: PARTY,
      looks: ALBUM,
      card: { kind: "looks", looks: ALBUM },
    }),
  "picture-phone-light": () =>
    inRoom(12, { palette: "felt", look: BEACH, card: { kind: "picture" } }),
  "request-wide-light": () =>
    onRequest(2, {
      palette: "felt",
      shape: "wide",
      look: SUNNY,
      undo: [SUNNY],
    }),
  "room-wide-dark": () =>
    inRoom(12, {
      shape: "wide",
      look: PARTY,
      tab: "clinger",
      part: "clinger",
      undo: [PARTY],
    }),
  "done-wide-dark": () =>
    onRequest(21, {
      shape: "wide",
      look: SNOWY,
      card: { kind: "done", stars: 3, gift: "nightcap" },
    }),
  "house-phone-dark": () =>
    inRoom(12, {
      look: PARTY,
      card: { kind: "house", stars: 31, says: LIANA_SAYS.waiting },
    }),
  "house-first-visit-phone-light": () =>
    newGame({
      palette: "felt",
      card: { kind: "house", stars: 0, says: LIANA_SAYS.hello },
    }),
  "house-wide-light": () =>
    inRoom(20, {
      palette: "felt",
      shape: "wide",
      look: BEACH,
      card: {
        kind: "house",
        stars: 52,
        says: LIANA_SAYS.woven("star necklace"),
      },
    }),
  "decorating-phone-dark": () =>
    inDen("parlor", { look: SUNNY, undoDecor: [ROOM.parlor.decor] }),
  "lamps-lit-phone-light": () =>
    inDen("parlor", {
      palette: "felt",
      look: lookOf({ cut: "curly", dye: "cotton", charge: 1 }),
      tab: "above",
      part: "above",
      house: {
        ...newHouse(),
        parlor: {
          ...ROOM.parlor.decor,
          above: { id: "pendant", lit: true },
          corner: { id: "floorLamp", lit: true },
        },
      },
    }),
  "decorating-walls-phone-light": () =>
    inDen("bedroom", {
      palette: "felt",
      look: SNOWY,
      tab: "walls",
      part: "walls",
    }),
  "decorating-wide-dark": () =>
    inDen("loomRoom", {
      shape: "wide",
      look: PARTY,
      tab: "hanging",
      part: "hanging",
    }),
  "dressing-in-a-room-phone-dark": () =>
    inRoom(12, {
      look: { ...PARTY, backdrop: "room:parlor" },
      tab: "scene",
      part: "backdrop",
      page: 1,
    }),
  "guest-arrives-phone-dark": () =>
    onGuest(4, {}, { card: { kind: "arrives" } }),
  "guest-phone-light": () =>
    onGuest(
      2,
      {
        big: { id: "teaTable" },
        window: { id: "windowBox" },
        rug: { id: "braided" },
      },
      { palette: "felt", tab: "hanging", part: "hanging" },
    ),
  "guest-done-phone-dark": () =>
    onGuest(
      5,
      {
        walls: { id: "panels" },
        hanging: { id: "cobweb" },
        corner: { id: "jackLantern" },
        rug: { id: "shag" },
        big: { id: "bed" },
      },
      { card: { kind: "done", stars: 3, gift: "room:wardrobe" } },
    ),
  "guest-wide-dark": () =>
    onGuest(
      4,
      {
        walls: { id: "starsWall" },
        rug: { id: "starRug", dye: "violet" },
        window: { id: "moonWindow" },
        above: { id: "starMobile" },
      },
      { shape: "wide", tab: "rug", part: "rug" },
    ),
};

/** @type {Story[]} */
export const STORIES = [
  {
    id: "a-request-arrives",
    title: "A request arrives",
    start: () => inRoom(2, { look: BEACH }),
    taps: [
      [200, "house"],
      [900, "requests"],
      [1700, "request:3"],
      [3500, "card:start"],
    ],
    shots: [
      [700, "The house. Requests come to the front door."],
      [1500, "Choose a request. The next one is ringed."],
      [1850, "A bell. The fuzzball hops in."],
      [2160, "3 hops, each shorter than the last."],
      [2900, "Its card says what it wishes for."],
      [3800, "Start. The wishes stay on screen."],
    ],
  },
  {
    id: "a-hat-goes-on",
    title: "A hat goes on",
    start: () => onRequest(1),
    taps: [[200, "tile=beanie"]],
    shots: [
      [150, "The fuzzball arrived bare."],
      [250, "You tap the beanie. Its tile dips."],
      [420, "The hat flies over. The eyes follow it."],
      [560, "It lands. The fur squashes flat under it."],
      [900, "A wish is granted. A hop and a bell."],
      [1700, "At rest, the first wish ticked."],
    ],
  },
  {
    id: "a-swap-and-off",
    title: "A swap, then nothing",
    start: () =>
      inRoom(6, {
        palette: "felt",
        look: lookOf({
          cut: "fringe",
          dye: "teal",
          charge: 2,
          hat: "beanie",
          backdrop: "meadow",
        }),
      }),
    taps: [
      [200, "tile=crown"],
      [1300, "tile=none"],
    ],
    shots: [
      [150, "A fuzzball in a beanie."],
      [430, "Tap the crown. It flies in."],
      [640, "It takes the beanie's place."],
      [1250, "Now tap Nothing."],
      [1380, "The crown lifts. The fur springs back up."],
      [1900, "It flies home to its tile."],
    ],
  },
  {
    id: "a-clinger-sticks",
    title: "Clingers stick by static",
    start: () => onRequest(4, { tab: "clinger", part: "clinger" }),
    taps: [
      [200, "tile=daisy"],
      [1500, "tile=leaf"],
      [2600, "tile=ladybug"],
    ],
    shots: [
      [300, "Tap the daisy. It spins toward the fur."],
      [560, "It sticks with a crackle."],
      [820, "A daisy was a wish."],
      [1820, "The leaf takes the next spot. 2 garden things."],
      [2920, "The third lands. 3 clingers is a wish too."],
      [4300, "All 3 wishes granted."],
    ],
    clip: 5200,
  },
  {
    id: "hold-to-charge",
    title: "Hold to charge",
    start: () => onRequest(12),
    taps: [
      [300, "doll"],
      [1300, "release"],
    ],
    shots: [
      [250, "The fur is Soft."],
      [420, "Hold the fuzzball. The fur starts to rise."],
      [800, "Fluffy. Sparks begin."],
      [1250, "Frizzy. It trembles, eyes wide."],
      [1450, "Let go. The fur springs to Frizzy."],
      [2100, "Frizzy fur was the wish."],
    ],
    clip: 3200,
  },
  {
    id: "the-fur",
    title: "Cut, color, pattern",
    start: () =>
      inRoom(14, {
        look: lookOf({
          cut: "round",
          dye: "blue",
          charge: 1,
          backdrop: "plain",
        }),
        tab: "fur",
        part: "cut",
      }),
    taps: [
      [200, "tile=mohawk"],
      [1300, "part:color"],
      [1700, "tile=pink"],
      [2600, "part:pattern"],
      [3000, "tile=tips"],
      [3900, "swatch:gold"],
    ],
    shots: [
      [280, "Tap a cut. The fur pulls in."],
      [520, "The new cut springs out. Trimmings fall."],
      [1900, "A new color soaks up from the bottom."],
      [2500, "Pink all over."],
      [3200, "A pattern wipes in the same way."],
      [4500, "The pattern has a color of its own."],
    ],
    clip: 5000,
  },
  {
    id: "it-minds",
    title: "A thing it won't wear",
    start: () => onRequest(19, { palette: "felt" }),
    taps: [
      [200, "tile=beanie"],
      [1700, "tab:face"],
      [2100, "tile=mustache"],
      [3400, "undo"],
    ],
    shots: [
      [150, "It arrived in a party hat, and wants nothing silly."],
      [900, "The beanie replaces it. Nothing silly: granted."],
      [2350, "Now a mustache, which is silly."],
      [2700, "It frowns and shakes. The wish unticks."],
      [3300, "Nothing is taken away. The mustache stays on."],
      [3600, "Undo, or carry on. It is your call."],
    ],
  },
  {
    id: "done",
    title: "Done",
    start: () =>
      onRequest(2, {
        look: { ...SUNNY, backdrop: "beach" },
        tab: "scene",
        part: "backdrop",
      }),
    taps: [
      [300, "done"],
      [4300, "card:next"],
    ],
    shots: [
      [250, "All 3 wishes are granted. Tap Done."],
      [560, "A crouch."],
      [820, "A jump, in a burst of fluff."],
      [1500, "The card rises. The stars light one at a time."],
      [2600, "A first star brings a gift."],
      [5300, "Next request. One hops off, the next hops in."],
    ],
  },
  {
    id: "surprise-and-undo",
    title: "Surprise me, and Undo",
    start: () => inRoom(18, { look: BEACH, rolls: 3 }),
    taps: [
      [200, "surprise"],
      [1700, "surprise"],
      [3200, "undo"],
      [3900, "undo"],
    ],
    shots: [
      [150, "A look you made."],
      [300, "Surprise me. Everything puffs away."],
      [520, "A new look lands, a thing at a time."],
      [1500, "Not this one?"],
      [2900, "Roll again."],
      [4200, "Undo goes back through each roll to your own look."],
    ],
    clip: 4800,
  },
  {
    id: "a-picture",
    title: "A picture",
    start: () => inRoom(12, { palette: "felt", look: PARTY }),
    taps: [[300, "picture"]],
    shots: [
      [250, "Tap Picture."],
      [330, "A flash."],
      [520, "The print slides up."],
      [
        1200,
        "Save it or share it. It never leaves your device unless you send it.",
      ],
    ],
  },
  {
    id: "a-whole-request",
    title: "A whole request",
    start: () =>
      inRoom(1, {
        look: lookOf({
          cut: "round",
          dye: "blue",
          charge: 1,
          hat: "beanie",
          glasses: "roundSpecs",
          neck: "scarf",
        }),
      }),
    taps: [
      [400, "house"],
      [1200, "requests"],
      [2000, "request:2"],
      [4300, "card:start"],
      [5000, "tile=sunHat"],
      [6400, "tab:glasses"],
      [6900, "tile=shades"],
      [8400, "tab:scene"],
      [8900, "part:backdrop"],
      [9500, "tile=beach"],
      [11300, "done"],
      [15300, "card:next"],
      [18100, "card:start"],
    ],
    shots: [
      [4000, "Beach day: 3 wishes."],
      [5800, "A sun hat. 1 wish."],
      [7700, "Shades. 2 sunny things."],
      [10400, "A sunny backdrop. All 3."],
      [13400, "3 stars."],
      [14600, "A swim ring to keep."],
    ],
    clip: 18900,
  },
  {
    id: "the-dressing-room",
    title: "The dressing room",
    start: () =>
      inRoom(12, {
        look: lookOf({
          cut: "tufts",
          dye: "violet",
          charge: 1,
          backdrop: "plain",
        }),
      }),
    taps: [
      [400, "tile=crown"],
      [1500, "swatch:teal"],
      [2300, "tab:glasses"],
      [2700, "tile=roundSpecs"],
      [3700, "tab:neck"],
      [4100, "tile=bowTie"],
      [5100, "tab:clinger"],
      [5500, "tile=star"],
      [6300, "tile=bow"],
      [7100, "swatch:coral"],
      [7900, "tab:scene"],
      [8300, "tile=cushion"],
      [9300, "part:backdrop"],
      [9800, "tile=party"],
      [10700, "doll"],
      [11400, "release"],
      [12500, "picture"],
    ],
    shots: [
      [1300, "A crown."],
      [2200, "Dyed teal."],
      [4900, "Glasses and a bow tie."],
      [7700, "2 clingers, one dyed."],
      [10500, "A seat and a party."],
      [13600, "A picture to keep."],
    ],
    clip: 14400,
  },
  {
    id: "the-house",
    title: "The house",
    start: () => inRoom(8, { look: SUNNY }),
    taps: [
      [200, "house"],
      [1300, "room:bedroom"],
      [2300, "spot:rug"],
      [2900, "tile=starRug"],
    ],
    shots: [
      [150, "Tap House in the bar."],
      [900, "The house. Every place is a tap away."],
      [1250, "Tap a room."],
      [1700, "You are in the bedroom, and so is your fuzzball."],
      [2600, "Tap the rug. It ripples, and its shelf opens."],
      [3800, "Tap a rug. It spreads out on the floor."],
    ],
  },
  {
    id: "furniture-lands",
    title: "Furniture lands",
    start: () => inDen("parlor", { look: SUNNY }),
    taps: [
      [200, "tile=bookshelf"],
      [1700, "tile=none"],
    ],
    shots: [
      [150, "The parlor, with a sofa."],
      [250, "Tap the bookshelf. Its tile dips."],
      [400, "It drops in where the sofa was."],
      [500, "It lands and squashes. The fuzzball feels the bump."],
      [1300, "Settled."],
      [1900, "Tap Nothing and the spot is bare."],
    ],
  },
  {
    id: "paint-and-dye",
    title: "Walls, floor and color",
    start: () =>
      inDen("bedroom", {
        palette: "felt",
        look: SNOWY,
        tab: "walls",
        part: "walls",
      }),
    taps: [
      [200, "tile=stripes"],
      [1300, "swatch:pink"],
      [2300, "part:floor"],
      [2800, "tile=checkers"],
      [3900, "tab:big"],
      [4400, "swatch:coral"],
    ],
    shots: [
      [150, "The bedroom, with starry walls."],
      [330, "Tap striped walls. They wash in."],
      [1200, "Stripes come in teal."],
      [1900, "Tap a color. The same 12 dye everything."],
      [3500, "The floor has a shelf of its own."],
      [5000, "The bed takes a color too."],
    ],
  },
  {
    id: "dress-up-in-a-room",
    title: "Dress up in a room",
    start: () => inDen("loomRoom", { look: SUNNY }),
    taps: [
      [300, "dress"],
      [1300, "tile=crown"],
      [2700, "tab:scene"],
      [3100, "part:backdrop"],
      [3700, "tile=room:bedroom"],
    ],
    shots: [
      [250, "While you decorate, your fuzzball stands in the room."],
      [800, "Tap Dress up. The room is now the backdrop."],
      [2300, "Dress as you would anywhere."],
      [3500, "Every room is on the Backdrop shelf."],
      [4300, "Tap one to move there."],
    ],
  },
  {
    id: "a-guest-stays",
    title: "A guest stays",
    start: () => inRoom(5, { look: SUNNY }),
    taps: [
      [400, "house"],
      [1300, "requests"],
      [2300, "guest:1"],
      [4700, "card:start"],
      [5500, "tile=bed"],
      [7100, "tab:rug"],
      [7600, "tile=roundRug"],
      [9200, "tab:window"],
      [9700, "tile=squareWindow"],
      [11700, "done"],
    ],
    shots: [
      [2100, "Guests come to the front door too."],
      [4400, "First guest: 3 wishes for the guest room."],
      [6400, "A bed. 1 wish."],
      [8600, "A rug. 2."],
      [10900, "A window. All 3."],
      [14600, "3 stars, and a flower rug off the loom."],
    ],
    clip: 16200,
  },
  {
    id: "decorating-a-room",
    title: "Decorating a room",
    start: () =>
      inRoom(24, {
        den: "guestRoom",
        tab: "walls",
        part: "walls",
        look: lookOf({ cut: "curly", dye: "teal", charge: 1 }),
      }),
    taps: [
      [400, "tile=starsWall"],
      [1300, "part:floor"],
      [1700, "tile=carpet"],
      [2600, "swatch:blue"],
      [3400, "tab:rug"],
      [3800, "tile=starRug"],
      [4800, "tab:window"],
      [5200, "tile=moonWindow"],
      [6200, "tab:hanging"],
      [6600, "tile=starMap"],
      [7600, "tab:big"],
      [8000, "tile=bed"],
      [9000, "tab:corner"],
      [9400, "tile=floorLamp"],
      [10400, "tab:above"],
      [10800, "tile=starMobile"],
      [12200, "dress"],
      [13100, "tile=nightcap"],
      [14600, "picture"],
    ],
    shots: [
      [300, "A bare room."],
      [3200, "Walls and a floor."],
      [5900, "A rug and a window."],
      [8800, "Something on the wall, and a bed."],
      [11800, "A lamp, a mobile. Every spot filled."],
      [15700, "Dress up in it, and take a picture."],
    ],
    clip: 16600,
  },
  {
    id: "a-room-answers",
    title: "A room answers",
    start: () => inDen("parlor", { look: SUNNY }),
    taps: [
      [200, "spot:above"],
      [1700, "spot:corner"],
      [3000, "spot:big"],
      [4000, "spot:hanging"],
      [5400, "spot:window"],
      [6600, "spot:above"],
    ],
    shots: [
      [150, "The parlor."],
      [420, "Tap the hanging lamp. It swings, and its light comes on."],
      [1950, "The floor lamp lights too. A light stays on."],
      [3090, "The sofa bounces."],
      [4250, "The portrait tips, then rights itself."],
      [7300, "Tap a lamp again and it goes dark."],
    ],
    clip: 8000,
  },
  {
    id: "liana-weaves-a-gift",
    title: "Liana weaves a gift",
    start: () =>
      onGuest(1, {
        big: { id: "bed" },
        rug: { id: "roundRug" },
        window: { id: "squareWindow" },
      }),
    taps: [
      [300, "done"],
      [4600, "card:back"],
      [5400, "house"],
    ],
    shots: [
      [200, "The first guest's room, with its 3 wishes granted."],
      [2100, "Done. The stars are counted."],
      [3700, "The loom clacks. A flower rug, from Liana."],
      [6300, "At the house, Liana tells you."],
    ],
    clip: 7400,
  },
];

/**
 * The 36 draft requests, in 4 sets of 9, and the wardrobe a new player starts
 * with. `build.mjs` checks them and writes a JSON file a set.
 */

import { BARE, CLING_SPOTS } from "../art/look.mjs";

/** @import { Look } from "../art/look.mjs" */
/** @import { PlainWish, Request, Wish } from "../sketch/rules.mjs" */
/** @import { Style } from "../art/wardrobe.mjs" */

/**
 * What the wardrobe holds before any request is granted. Every dye and every
 * charge of static is there from the start as well.
 */
export const START = [
  "cut:round",
  "cut:spiky",
  "cut:topknot",
  "cut:curly",
  "cut:fringe",
  "cut:tufts",
  "cut:smooth",
  "pattern:plain",
  "pattern:tips",
  "pattern:spots",
  "pattern:stripes",
  "beanie",
  "partyHat",
  "sunHat",
  "cap",
  "crown",
  "witchHat",
  "sweatband",
  "flowerCrown",
  "earmuffs",
  "roundSpecs",
  "shades",
  "starSpecs",
  "goggles",
  "scarf",
  "bowTie",
  "garland",
  "bandana",
  "pearls",
  "cheeks",
  "freckles",
  "mustache",
  "lashes",
  "daisy",
  "star",
  "bow",
  "button",
  "heart",
  "leaf",
  "shell",
  "pompom",
  "feather",
  "ladybug",
  "cushion",
  "skateboard",
  "flowerpot",
  "giftBox",
  "backdrop:plain",
  "backdrop:beach",
  "backdrop:meadow",
  "backdrop:party",
  "backdrop:snow",
  "backdrop:field",
];

/**
 * @typedef {object} Arrival A look written short: a slot's thing by its id, and
 *   clingers by their ids alone.
 * @property {string} [cut]
 * @property {string} [dye]
 * @property {string} [pattern]
 * @property {string} [second]
 * @property {number} [charge]
 * @property {string} [hat]
 * @property {string} [glasses]
 * @property {string} [neck]
 * @property {string} [face]
 * @property {string} [seat]
 * @property {string[]} [clingers]
 * @property {string} [backdrop]
 */

/**
 * Writes a short look out in full.
 *
 * @param {Arrival} short
 * @returns {Look}
 */
export function lookOf(short) {
  const { hat, glasses, neck, face, seat, clingers = [], ...fur } = short;
  return {
    ...BARE,
    ...fur,
    ...(hat ? { hat: { id: hat } } : {}),
    ...(glasses ? { glasses: { id: glasses } } : {}),
    ...(neck ? { neck: { id: neck } } : {}),
    ...(face ? { face: { id: face } } : {}),
    ...(seat ? { seat: { id: seat } } : {}),
    clingers: clingers.map((id, i) => ({ id, ...CLING_SPOTS[i] })),
  };
}

/** @type {(slot: "hat" | "glasses" | "neck" | "face" | "seat") => PlainWish} */
const wear = (slot) => ({ kind: "slot", slot });
/** @type {(...slots: ("hat" | "glasses" | "neck" | "face" | "seat")[]) => PlainWish} */
const bare = (...slots) => ({ kind: "bare", slots });
/** @type {(style: Style, count?: number) => PlainWish} */
const style = (name, count = 1) => ({ kind: "style", style: name, count });
/** @type {(style: Style) => PlainWish} */
const place = (name) => ({ kind: "place", style: name });
/** @type {(id: string, words: string) => PlainWish} */
const item = (id, words) => ({ kind: "item", id, words });
/** @type {(is: number) => PlainWish} */
const charge = (is) => ({ kind: "charge", is });
/** @type {(wish: PlainWish, hint: string) => Wish} */
const secret = (wish, hint) => ({ kind: "secret", wish, hint });

/**
 * @typedef {object} Draft A request as it is drafted, its looks written short.
 * @property {string} name
 * @property {string} says
 * @property {Arrival} arrives
 * @property {Request["keeps"]} [keeps]
 * @property {Arrival} [photo]
 * @property {[Wish, Wish, Wish]} wishes
 * @property {string} gift
 * @property {string} thanks
 */

/** @type {{id: string, name: string, brings: string, requests: Draft[]}[]} */
export const SETS = [
  {
    id: "opening-day",
    name: "Opening day",
    brings: "The shelves, the 8 styles, clingers, seats, backdrops and dye",
    requests: [
      {
        name: "First customer",
        says: "Hello! I've never worn anything before. Can I try a hat? And glasses. And something for my neck.",
        arrives: { cut: "round", dye: "blue" },
        wishes: [wear("hat"), wear("glasses"), wear("neck")],
        gift: "monocle",
        thanks:
          "I look like a new fuzzball! Liana wove you this. Look closely.",
      },
      {
        name: "Beach day",
        says: "I'm off to the beach. Make me sunny, hat and all, and take me somewhere sunny too.",
        arrives: { cut: "curly", dye: "coral" },
        wishes: [style("sunny", 2), wear("hat"), place("sunny")],
        gift: "swimRing",
        thanks: "Perfect. Liana wove you a ring too. Mine stays on.",
      },
      {
        name: "Game day",
        says: "Big game today. I want to look sporty. Something for my neck, and something to ride in on.",
        arrives: { cut: "spiky", dye: "green" },
        wishes: [style("sporty", 2), wear("neck"), wear("seat")],
        gift: "medal",
        thanks: "We won! Well, we will. Liana wove you a medal anyway.",
      },
      {
        name: "Stuck on you",
        says: "I love it when things stick in my fur. Flowers, mostly. 3 clingers, please, and one of them a daisy.",
        arrives: { cut: "tufts", dye: "pink" },
        wishes: [
          { kind: "clingers", count: 3 },
          item("daisy", "A daisy"),
          style("garden", 2),
        ],
        gift: "burr",
        thanks:
          "This one stuck to me on the way here. Liana wove you its twin.",
      },
      {
        name: "Birthday",
        says: "It's my birthday! I want to look silly from top to bottom. Something on my face, too. And a party behind me.",
        arrives: { cut: "topknot", dye: "gold" },
        wishes: [style("silly", 3), place("silly"), wear("face")],
        gift: "propeller",
        thanks: "Best birthday ever. Liana wove 2 of these. One is yours.",
      },
      {
        name: "No hats, thanks",
        says: "Hats flatten my fur, so no hat. But I'd still like to look fancy. With glasses, if you have some.",
        arrives: { cut: "fringe", dye: "violet" },
        wishes: [bare("hat"), style("fancy", 2), wear("glasses")],
        gift: "ruff",
        thanks:
          "Very fancy. Liana wove me a ruff. It never suited me. You have it.",
      },
      {
        name: "Going gold",
        says: "Gold is my color. Gold fur, and something gold to wear. Something starry would be nice as well.",
        arrives: { cut: "round", dye: "blue" },
        wishes: [
          { kind: "furDye", dye: "gold" },
          { kind: "wornDye", dye: "gold", count: 1 },
          style("starry"),
        ],
        gift: "starChain",
        thanks: "I shine! Liana wove a necklace to match.",
      },
      {
        name: "New look",
        says: "I've looked like this for years. A new cut, a new color, and take off everything I came in.",
        arrives: { cut: "curly", dye: "green", hat: "beanie", neck: "scarf" },
        wishes: [{ kind: "newCut" }, { kind: "newDye" }, { kind: "dropped" }],
        gift: "cut:mohawk",
        thanks: "Who is that? Oh, it's me. Liana knows a cut you should try.",
      },
      {
        name: "Garden party",
        says: "It's a garden party, so 3 garden things, please. No glasses, they pinch. And I'd like somewhere to sit.",
        arrives: { cut: "tufts", dye: "pink" },
        wishes: [style("garden", 3), bare("glasses"), wear("seat")],
        gift: "sprout",
        thanks: "Lovely. Something started growing on me. Liana wove you one.",
      },
    ],
  },
  {
    id: "static",
    name: "Static",
    brings: "The 4 charges of static, patterns, and colors that match",
    requests: [
      {
        name: "Fluff me up",
        says: "I got caught in the rain. Fluff me up, please! Then something cozy, and something round my neck.",
        arrives: { cut: "round", dye: "blue", charge: 0 },
        wishes: [charge(2), style("cozy"), wear("neck")],
        gift: "cut:shaggy",
        thanks: "Warm at last. Next time, try the cut Liana gave my cousin.",
      },
      {
        name: "Bad fur day",
        says: "I touched a doorknob. Calm my fur down. All the way down. Then a hat to keep it there. Something fancy.",
        arrives: { cut: "spiky", dye: "coral", charge: 3 },
        wishes: [charge(0), wear("hat"), style("fancy")],
        gift: "beret",
        thanks: "Sleek! Liana wove this beret. It's too small for me now.",
      },
      {
        name: "Mad scientist",
        says: "I want my fur standing on end. And goggles, for the sparks. And something silly, because science is fun.",
        arrives: { cut: "tufts", dye: "lime" },
        wishes: [charge(3), item("goggles", "Goggles"), style("silly")],
        gift: "bolt",
        thanks: "It's alive! Liana wove this in my lab. Careful, it tingles.",
      },
      {
        name: "Earning my stripes",
        says: "A fuzzball on my street has spots. I want a pattern too. And a hat the same color as my fur.",
        arrives: { cut: "round", dye: "orange" },
        wishes: [
          { kind: "pattern" },
          wear("hat"),
          { kind: "match", slot: "hat" },
        ],
        gift: "pattern:patch",
        thanks:
          "Now I'm the talk of the street. Liana has a new pattern for you.",
      },
      {
        name: "Matching set",
        says: "I like things to match. My hat and my neck, both the color of my fur. And fluffy, please.",
        arrives: { cut: "curly", dye: "violet" },
        wishes: [
          { kind: "match", slot: "hat" },
          { kind: "match", slot: "neck" },
          charge(2),
        ],
        gift: "pattern:dipped",
        thanks:
          "Everything matches. Even my mood. Liana says to dip the next one.",
      },
      {
        name: "Anything but pink",
        says: "I am so tired of pink. No pink anywhere. I still want 2 clingers and something on my face.",
        arrives: {
          cut: "round",
          dye: "pink",
          face: "cheeks",
          clingers: ["bow"],
        },
        wishes: [
          { kind: "notDye", dye: "pink" },
          { kind: "clingers", count: 2 },
          wear("face"),
        ],
        gift: "starPaint",
        thanks:
          "Not a speck of pink! Liana mixed you some face paint. It's gold.",
      },
      {
        name: "Keep it simple",
        says: "I don't like fuss. 2 things at most. But both of them cozy, and both of them fancy.",
        arrives: { cut: "fringe", dye: "gold" },
        wishes: [
          { kind: "atMost", count: 2 },
          style("cozy", 2),
          style("fancy", 2),
        ],
        gift: "stool",
        thanks: "Simple. Perfect. Liana is sending up a stool.",
      },
      {
        name: "More is more",
        says: "Pile it on! 6 things or more, and 3 of them silly. Just calm this frizz down first.",
        arrives: { cut: "tufts", dye: "teal", charge: 3 },
        wishes: [
          { kind: "atLeast", count: 6 },
          { kind: "notCharge", is: 3 },
          style("silly", 3),
        ],
        gift: "brows",
        thanks: "More! No, that's enough. Liana wove you some eyebrows.",
      },
      {
        name: "Thunderstorm",
        says: "A storm is coming, and I want to match it. Fur on end, tips on my fur, and that lightning bolt.",
        arrives: { cut: "spiky", dye: "lint", charge: 0 },
        wishes: [
          charge(3),
          { kind: "pattern", id: "tips" },
          item("bolt", "A lightning bolt"),
        ],
        gift: "cloud",
        thanks: "Boom! Liana wove you a bit of the storm. Sit on it.",
      },
    ],
  },
  {
    id: "picky-customers",
    name: "Picky customers",
    brings:
      "Things a fuzzball won't wear, things it keeps on, and secret wishes",
    requests: [
      {
        name: "Nothing silly",
        says: "I have a meeting. A hat, glasses, and nothing silly. Nothing.",
        arrives: { cut: "round", dye: "cocoa", hat: "partyHat" },
        wishes: [
          { kind: "notStyle", style: "silly" },
          wear("hat"),
          wear("glasses"),
        ],
        gift: "topHat",
        thanks:
          "Very serious. Good. Liana wove a hat for serious occasions only.",
      },
      {
        name: "My lucky hat",
        says: "The hat stays on. It's lucky. But I'm going to the beach, so make the rest of me sunny. And I'll need a seat.",
        arrives: { cut: "curly", dye: "green", hat: "witchHat" },
        keeps: ["hat"],
        wishes: [style("sunny", 3), place("sunny"), wear("seat")],
        gift: "cut:bunches",
        thanks:
          "The hat worked. It always does. Liana has a cut for a sunny day.",
      },
      {
        name: "Guess what I like",
        says: "Dress me cozy, with a hat. There's one more thing, but I'm too shy to say. I stay up late to look at the sky.",
        arrives: { cut: "topknot", dye: "violet" },
        wishes: [
          style("cozy", 2),
          wear("hat"),
          secret(style("starry"), "I stay up late to look at the sky."),
        ],
        gift: "nightcap",
        thanks:
          "You guessed! Liana wove a nightcap. I don't sleep much. Take it.",
      },
      {
        name: "Sensitive",
        says: "Scarves itch. Glasses pinch. Hats squash. I'd still like 4 things, and 2 of them cozy.",
        arrives: { cut: "round", dye: "pink" },
        wishes: [
          bare("hat", "glasses", "neck"),
          { kind: "atLeast", count: 4 },
          style("cozy", 2),
        ],
        gift: "snowflake",
        thanks: "Nothing itches! Liana wove you a snowflake. It never melts.",
      },
      {
        name: "Spooky, but cute",
        says: "I want to be scary. But not too scary. Something spooky, a heart, and rosy cheeks.",
        arrives: { cut: "tufts", dye: "orange" },
        wishes: [
          style("spooky"),
          item("heart", "A heart"),
          item("cheeks", "Rosy cheeks"),
        ],
        gift: "fangs",
        thanks: "Boo! Did I scare you? No? Liana wove these. Try them.",
      },
      {
        name: "Don't touch the fur",
        says: "I just had my fur done. Don't touch it. I need a hat that matches it, though. And 2 fancy things.",
        arrives: { cut: "fringe", dye: "lint", charge: 3 },
        keeps: ["fur"],
        wishes: [
          wear("hat"),
          { kind: "match", slot: "hat" },
          style("fancy", 2),
        ],
        gift: "cut:swirl",
        thanks: "Not a strand out of place. Liana does this cut too.",
      },
      {
        name: "Two secrets",
        says: "I'm going stargazing, so 2 starry things. I like shiny gold things. And heights make me dizzy.",
        arrives: { cut: "spiky", dye: "teal", seat: "skateboard" },
        wishes: [
          style("starry", 2),
          secret(
            { kind: "wornDye", dye: "gold", count: 1 },
            "I like shiny gold things.",
          ),
          secret(bare("seat"), "Heights make me dizzy."),
        ],
        gift: "moon",
        thanks: "You read my mind. Liana caught this on her loom last night.",
      },
      {
        name: "The critic",
        says: "The monocle stays, obviously. Nothing sporty. Nothing silly. 4 fancy things. Impress me.",
        arrives: { cut: "curly", dye: "cocoa", glasses: "monocle" },
        keeps: ["glasses"],
        wishes: [
          { kind: "notStyle", style: "sporty" },
          { kind: "notStyle", style: "silly" },
          style("fancy", 4),
        ],
        gift: "backdrop:stage",
        thanks: "Hm. Acceptable. Liana may weave you a stage.",
      },
      {
        name: "Midnight snack",
        says: "I'm sneaking to the kitchen at midnight. Something cozy and starry at once. Cover my eyes. And fur that crackles would give me away.",
        arrives: { cut: "round", dye: "violet", charge: 2 },
        wishes: [
          { kind: "both", styles: ["cozy", "starry"] },
          wear("glasses"),
          secret(charge(0), "Fur that crackles would give me away."),
        ],
        gift: "backdrop:moonlit",
        thanks:
          "Nobody saw a thing. The moon was lovely. Liana wove it for you.",
      },
    ],
  },
  {
    id: "the-fuzz-ball",
    name: "The Fuzz Ball",
    brings: "A photo to copy, and wishes about a whole look",
    requests: [
      {
        name: "Like my cousin",
        says: "My cousin always looks great. Dress me just like the photo: the things, the fur and the backdrop.",
        arrives: { cut: "round", dye: "blue" },
        photo: {
          cut: "curly",
          dye: "coral",
          hat: "sunHat",
          glasses: "shades",
          neck: "garland",
          backdrop: "beach",
        },
        wishes: [
          { kind: "copyThings" },
          { kind: "copyFur" },
          { kind: "copyPlace" },
        ],
        gift: "backdrop:space",
        thanks: "Nobody can tell us apart! Liana wove you somewhere far away.",
      },
      {
        name: "Opposites",
        says: "I want to be someone else tonight. New fur, a new backdrop, and something different everywhere I'm wearing something.",
        arrives: {
          cut: "curly",
          dye: "coral",
          charge: 2,
          hat: "beanie",
          glasses: "roundSpecs",
          neck: "scarf",
          face: "cheeks",
          seat: "cushion",
          backdrop: "snow",
        },
        wishes: [{ kind: "newFur" }, { kind: "allNew" }, { kind: "newPlace" }],
        gift: "eyePatch",
        thanks:
          "I don't know myself! Liana wove this. It finishes any disguise.",
      },
      {
        name: "Only stars",
        says: "Tonight is all about stars. 4 starry things, nothing that isn't starry, and the sky behind me.",
        arrives: { cut: "topknot", dye: "gold" },
        wishes: [
          style("starry", 4),
          { kind: "only", style: "starry" },
          place("starry"),
        ],
        gift: "visor",
        thanks: "I can see every star. With Liana's visor, even more.",
      },
      {
        name: "One of everything",
        says: "I can't choose. One thing in every place, 6 things with no color twice, and fluffy fur.",
        arrives: { cut: "tufts", dye: "pink" },
        wishes: [{ kind: "full" }, { kind: "rainbow", count: 6 }, charge(2)],
        gift: "antennae",
        thanks: "I have everything now. Except these. Liana wove them for you.",
      },
      {
        name: "Wallflower",
        says: "I want to blend in. 3 things, all the color of my fur. 2 garden things. And a garden to hide in.",
        arrives: { cut: "fringe", dye: "green" },
        wishes: [
          { kind: "matchFur", count: 3 },
          style("garden", 2),
          place("garden"),
        ],
        gift: "pumpkin",
        thanks:
          "Where did I go? Here I am. Liana wove you this to hide behind.",
      },
      {
        name: "Stage fright",
        says: "I'm singing tonight. 3 fancy things. I want everyone to see me. And I want to see everyone.",
        arrives: { cut: "round", dye: "lint", glasses: "shades" },
        wishes: [
          style("fancy", 3),
          secret(place("fancy"), "I want everyone to see me."),
          secret(bare("glasses"), "And I want to see everyone."),
        ],
        gift: "cape",
        thanks:
          "They clapped! A star needs a cape. Liana wove one for the stylist.",
      },
      {
        name: "Monster mash",
        says: "I'm going as a monster. 4 spooky things, fur on end, and a spooky night behind me.",
        arrives: { cut: "spiky", dye: "lime" },
        wishes: [style("spooky", 4), charge(3), place("spooky")],
        gift: "spider",
        thanks: "Raaar! Liana wove this little one. It's friendly.",
      },
      {
        name: "Witch's brew",
        says: "The hat stays on. I'm brewing something, so I need a pot to sit in and 3 garden things. Nothing fancy. Witches aren't fancy.",
        arrives: { cut: "fringe", dye: "violet", hat: "witchHat" },
        keeps: ["hat"],
        wishes: [
          item("flowerpot", "A pot to sit in"),
          style("garden", 3),
          { kind: "notStyle", style: "fancy" },
        ],
        gift: "cauldron",
        thanks:
          "It's bubbling! No flowerpot for this witch. Liana wove a real pot.",
      },
      {
        name: "The Fuzz Ball",
        says: "Tonight is the Fuzz Ball. 5 fancy things, all one color. And I want to look bigger than I am.",
        arrives: { cut: "round", dye: "cotton" },
        wishes: [
          style("fancy", 5),
          { kind: "allSame", count: 5 },
          secret(charge(2), "I want to look bigger than I am."),
        ],
        gift: "cut:star",
        thanks: "I was the star of the ball. Liana says you can be one too.",
      },
    ],
  },
];

/**
 * Writes a name as an id: lower case, with hyphens.
 *
 * @param {string} name
 * @returns {string}
 */
const slug = (name) =>
  name
    .toLowerCase()
    .replaceAll("'", "")
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");

/** Every request in full, numbered from 1, each with its set. */
export const REQUESTS = SETS.flatMap((set) =>
  set.requests.map((draft) => ({ set: set.id, draft })),
).map(({ set, draft }, i) => {
  const { arrives, photo, ...rest } = draft;
  return {
    number: i + 1,
    set,
    /** @type {Request} */
    request: {
      id: slug(draft.name),
      ...rest,
      arrives: lookOf(arrives),
      ...(photo ? { photo: lookOf(photo) } : {}),
    },
  };
});

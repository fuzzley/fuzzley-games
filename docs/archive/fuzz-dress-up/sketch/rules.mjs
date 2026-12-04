/**
 * The rules of a request, as plain functions: what a look wears, whether a
 * wish is granted, the words on a wish's chip and a request's stars.
 */

import { BACKDROPS } from "../art/backdrops.mjs";
import { ROOM_THING } from "../art/room.mjs";
import { CHARGES, CUTS, PATTERNS } from "../art/doll.mjs";
import { ITEM, STYLES } from "../art/wardrobe.mjs";

/** @import { Look, Worn } from "../art/look.mjs" */
/** @import { Slot, Style } from "../art/wardrobe.mjs" */
/** @import { RoomWish } from "../requests/guests.mjs" */

/** The slots that hold one thing each, in the order a look lists them. */
export const WORN_SLOTS = /** @type {const} */ ([
  "hat",
  "glasses",
  "neck",
  "face",
  "seat",
]);

/**
 * @typedef {(typeof WORN_SLOTS)[number]} WornSlot
 */

/** How many looks the album holds. */
export const ALBUM = 24;

/**
 * @typedef {object} Thing One different thing a look wears.
 * @property {string} id
 * @property {Slot} slot
 * @property {string} dye
 * @property {readonly Style[]} styles
 */

/**
 * @typedef {{kind: "slot", slot: WornSlot}
 *   | {kind: "bare", slots: WornSlot[]}
 *   | {kind: "item", id: string, words: string}
 *   | {kind: "style", style: Style, count: number}
 *   | {kind: "both", styles: [Style, Style]}
 *   | {kind: "notStyle", style: Style}
 *   | {kind: "only", style: Style}
 *   | {kind: "place", style: Style}
 *   | {kind: "clingers", count: number}
 *   | {kind: "furDye", dye: string}
 *   | {kind: "wornDye", dye: string, count: number}
 *   | {kind: "notDye", dye: string}
 *   | {kind: "match", slot: WornSlot}
 *   | {kind: "matchFur", count: number}
 *   | {kind: "allSame", count: number}
 *   | {kind: "rainbow", count: number}
 *   | {kind: "charge", is: number}
 *   | {kind: "notCharge", is: number}
 *   | {kind: "pattern", id?: string}
 *   | {kind: "newCut"}
 *   | {kind: "newDye"}
 *   | {kind: "newFur"}
 *   | {kind: "dropped"}
 *   | {kind: "allNew"}
 *   | {kind: "newPlace"}
 *   | {kind: "atMost", count: number}
 *   | {kind: "atLeast", count: number}
 *   | {kind: "full"}
 *   | {kind: "copyThings"}
 *   | {kind: "copyFur"}
 *   | {kind: "copyPlace"}} PlainWish
 */

/**
 * @typedef {PlainWish | {kind: "secret", wish: PlainWish, hint: string} | RoomWish} Wish
 */

/**
 * @typedef {object} Request One fuzzball's visit.
 * @property {string} id
 * @property {string} name
 * @property {string} says What the fuzzball says as it arrives.
 * @property {Look} arrives The look it comes in.
 * @property {("hat" | "glasses" | "neck" | "face" | "seat" | "fur")[]} [keeps] What the player may not change.
 * @property {Look} [photo] The look in the photo it brings.
 * @property {[Wish, Wish, Wish]} wishes
 * @property {string} gift The thing it leaves the first time a wish is granted.
 * @property {string} thanks What it says as it leaves the gift.
 */

/**
 * Returns the different things a look wears, each kind of clinger once.
 *
 * @param {Look} look
 * @returns {Thing[]}
 */
export function thingsOf(look) {
  /** @type {Thing[]} */
  const things = [];
  /** @param {Worn | undefined} wear */
  const add = (wear) => {
    if (!wear || things.some((thing) => thing.id === wear.id)) return;
    const item = ITEM[wear.id];
    things.push({
      id: item.id,
      slot: item.slot,
      dye: wear.dye ?? item.dye,
      styles: item.styles,
    });
  };
  for (const slot of WORN_SLOTS) add(look[slot]);
  for (const clinger of look.clingers ?? []) add(clinger);
  return things;
}

/**
 * Returns every dye a look shows: its fur's, its pattern's and its things'.
 *
 * @param {Look} look
 * @returns {string[]}
 */
export function dyesOf(look) {
  const second =
    (look.pattern ?? "plain") === "plain" ? [] : [look.second ?? "cotton"];
  return [
    look.dye,
    ...second,
    ...WORN_SLOTS.flatMap((slot) => {
      const wear = look[slot];
      return wear ? [wear.dye ?? ITEM[wear.id].dye] : [];
    }),
    ...(look.clingers ?? []).map((c) => c.dye ?? ITEM[c.id].dye),
  ];
}

/**
 * Returns whether a look grants a wish.
 *
 * @param {Wish} wish
 * @param {Look} look
 * @param {Request} request
 * @returns {boolean}
 */
export function grants(wish, look, request) {
  const things = thingsOf(look);
  const came = request.arrives;
  const styled = (/** @type {Style} */ style) =>
    things.filter((thing) => thing.styles.includes(style));
  switch (wish.kind) {
    case "secret":
      return grants(wish.wish, look, request);
    case "slot":
      return look[wish.slot] !== undefined;
    case "bare":
      return wish.slots.every((slot) => look[slot] === undefined);
    case "item":
      return things.some((thing) => thing.id === wish.id);
    case "style":
      return styled(wish.style).length >= wish.count;
    case "both":
      return things.some(
        (thing) =>
          thing.styles.includes(wish.styles[0]) &&
          thing.styles.includes(wish.styles[1]),
      );
    case "notStyle":
      return styled(wish.style).length === 0;
    case "only":
      return things.length > 0 && styled(wish.style).length === things.length;
    case "place":
      return /** @type {readonly string[]} */ (
        BACKDROPS[look.backdrop ?? "plain"]?.styles ?? []
      ).includes(wish.style);
    case "clingers":
      return (look.clingers ?? []).length >= wish.count;
    case "furDye":
      return look.dye === wish.dye;
    case "wornDye":
      return (
        things.filter((thing) => thing.dye === wish.dye).length >= wish.count
      );
    case "notDye":
      return !dyesOf(look).includes(wish.dye);
    case "match": {
      const wear = look[wish.slot];
      return wear !== undefined && (wear.dye ?? ITEM[wear.id].dye) === look.dye;
    }
    case "matchFur":
      return (
        things.length >= wish.count &&
        things.every((thing) => thing.dye === look.dye)
      );
    case "allSame":
      return (
        things.length >= wish.count &&
        things.every((thing) => thing.dye === things[0].dye)
      );
    case "rainbow":
      return (
        things.length >= wish.count &&
        new Set(things.map((thing) => thing.dye)).size === things.length
      );
    case "charge":
      return look.charge === wish.is;
    case "notCharge":
      return look.charge !== wish.is;
    case "pattern":
      return wish.id === undefined
        ? (look.pattern ?? "plain") !== "plain"
        : look.pattern === wish.id;
    case "newCut":
      return look.cut !== came.cut;
    case "newDye":
      return look.dye !== came.dye;
    case "newFur":
      return (
        look.cut !== came.cut &&
        look.dye !== came.dye &&
        look.charge !== came.charge
      );
    case "dropped": {
      const before = thingsOf(came).map((thing) => thing.id);
      return things.every((thing) => !before.includes(thing.id));
    }
    case "allNew":
      return WORN_SLOTS.every((slot) => {
        const before = came[slot];
        const now = look[slot];
        return !before || (now !== undefined && now.id !== before.id);
      });
    case "newPlace":
      return (look.backdrop ?? "plain") !== (came.backdrop ?? "plain");
    case "atMost":
      return things.length <= wish.count;
    case "atLeast":
      return things.length >= wish.count;
    case "full":
      return (
        WORN_SLOTS.every((slot) => look[slot] !== undefined) &&
        (look.clingers ?? []).length > 0
      );
    case "copyThings": {
      const photo = request.photo ?? came;
      return /** @type {const} */ (["hat", "glasses", "neck"]).every(
        (slot) => look[slot]?.id === photo[slot]?.id,
      );
    }
    case "copyFur": {
      const photo = request.photo ?? came;
      return look.cut === photo.cut && look.dye === photo.dye;
    }
    case "copyPlace": {
      const photo = request.photo ?? came;
      return (look.backdrop ?? "plain") === (photo.backdrop ?? "plain");
    }
    default:
      throw new Error(`No wish of kind ${/** @type {Wish} */ (wish).kind}`);
  }
}

/** The words a chip uses for a thing in each slot. */
const SLOT_WORDS = {
  hat: "A hat",
  glasses: "Glasses",
  neck: "Something for the neck",
  face: "Something on the face",
  seat: "A seat",
};

/** The words a chip uses for each slot left empty. */
const BARE_WORDS = {
  hat: "head",
  glasses: "eyes",
  neck: "neck",
  face: "face",
  seat: "seat",
};

/**
 * What a wish for one bare slot is called where the slot is named for the
 * thing it holds, not for where on the fuzzball it goes.
 *
 * @type {Partial<Record<WornSlot, string>>}
 */
const NO_WORDS = { hat: "No hat", glasses: "No glasses", seat: "No seat" };

/**
 * Writes the words on a wish's chip, as a player reads them.
 *
 * @param {Wish} wish
 * @param {boolean} [granted] Whether a secret wish is granted, and so told.
 * @returns {string}
 */
export function wishWords(wish, granted = false) {
  if (wish.kind === "room") return wish.words;
  const lower = (/** @type {string} */ name) => name.toLowerCase();
  switch (wish.kind) {
    case "secret":
      return granted ? wishWords(wish.wish) : "A secret wish";
    case "slot":
      return SLOT_WORDS[wish.slot];
    case "bare":
      return wish.slots.length === 1
        ? (NO_WORDS[wish.slots[0]] ??
            `Nothing on the ${BARE_WORDS[wish.slots[0]]}`)
        : `Nothing on ${wish.slots
            .map((slot) => BARE_WORDS[slot])
            .join(", ")
            .replace(/, ([^,]*)$/, " or $1")}`;
    case "item":
      return wish.words;
    case "style":
      return wish.count === 1
        ? `Something ${lower(STYLES[wish.style].name)}`
        : `${wish.count} ${lower(STYLES[wish.style].name)} things`;
    case "both":
      return `Something ${lower(STYLES[wish.styles[0]].name)} and ${lower(STYLES[wish.styles[1]].name)}`;
    case "notStyle":
      return `Nothing ${lower(STYLES[wish.style].name)}`;
    case "only":
      return `Only ${lower(STYLES[wish.style].name)} things`;
    case "place":
      return `A ${lower(STYLES[wish.style].name)} backdrop`;
    case "clingers":
      return wish.count === 1 ? "A clinger" : `${wish.count} clingers`;
    case "furDye":
      return `${dyeWord(wish.dye)} fur`;
    case "wornDye":
      return wish.count === 1
        ? `Something ${lower(dyeWord(wish.dye))}`
        : `${wish.count} ${lower(dyeWord(wish.dye))} things`;
    case "notDye":
      return `No ${lower(dyeWord(wish.dye))} at all`;
    case "match":
      return `${SLOT_WORDS[wish.slot]} to match the fur`;
    case "matchFur":
      return `${wish.count} things in the fur's color`;
    case "allSame":
      return `${wish.count} things, all one color`;
    case "rainbow":
      return `${wish.count} things, no color twice`;
    case "charge":
      return `${CHARGES[wish.is].name} fur`;
    case "notCharge":
      return wish.is === 3 ? "No frizz" : `Not ${lower(CHARGES[wish.is].name)}`;
    case "pattern":
      return wish.id === undefined
        ? "A pattern"
        : (PATTERNS.find((p) => p.id === wish.id)?.name ?? wish.id);
    case "newCut":
      return "A new cut";
    case "newDye":
      return "A new fur color";
    case "newFur":
      return "New cut, color and static";
    case "dropped":
      return "Nothing it came in";
    case "allNew":
      return "Something new in each place";
    case "newPlace":
      return "A new backdrop";
    case "atMost":
      return `${wish.count} things at most`;
    case "atLeast":
      return `${wish.count} things or more`;
    case "full":
      return "One thing in every place";
    case "copyThings":
      return "The photo's hat, glasses and neck";
    case "copyFur":
      return "The photo's fur";
    case "copyPlace":
      return "The photo's backdrop";
    default:
      throw new Error(`No wish of kind ${/** @type {Wish} */ (wish).kind}`);
  }
}

/** The dyes' short names, as a chip writes them. */
const DYE_WORDS = /** @type {Record<string, string>} */ ({
  lint: "Gray",
  cotton: "White",
});

/**
 * Returns a dye's short name.
 *
 * @param {string} id
 * @returns {string}
 */
export function dyeWord(id) {
  return DYE_WORDS[id] ?? id[0].toUpperCase() + id.slice(1);
}

/**
 * Returns which of a request's wishes a look grants, and its stars.
 *
 * @param {Request} request
 * @param {Look} look
 * @returns {{granted: [boolean, boolean, boolean], stars: number}}
 */
export function judge(request, look) {
  const granted = /** @type {[boolean, boolean, boolean]} */ (
    request.wishes.map((wish) => grants(wish, look, request))
  );
  return { granted, stars: granted.filter(Boolean).length };
}

/**
 * Returns the name of a thing a request can give: a worn thing, a cut, a
 * pattern or a backdrop.
 *
 * @param {string} gift Such as `beret`, `cut:mohawk` or `backdrop:stage`.
 * @returns {{kind: string, id: string, name: string}}
 */
export function giftOf(gift) {
  const [kind, id] = gift.includes(":") ? gift.split(":") : ["item", gift];
  if (kind === "cut") return { kind, id, name: `${CUTS[id].name} cut` };
  if (kind === "pattern") {
    const pattern = PATTERNS.find((p) => p.id === id);
    if (!pattern) throw new Error(`No pattern called ${id}`);
    return { kind, id, name: `${pattern.name} pattern` };
  }
  if (kind === "room") return { kind, id, name: ROOM_THING[id].name };
  if (kind === "backdrop") {
    return { kind, id, name: `${BACKDROPS[id].name} backdrop` };
  }
  if (!ITEM[id]) throw new Error(`No thing called ${id}`);
  return { kind, id, name: ITEM[id].name };
}

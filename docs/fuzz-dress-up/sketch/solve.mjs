/**
 * Two players for the requests: a search that finds how few changes grant all
 * 3 wishes, and a random dresser that says how often luck alone does.
 */

import { BACKDROPS } from "../art/backdrops.mjs";
import { CUTS, PATTERNS } from "../art/doll.mjs";
import { seeded } from "../art/kit.mjs";
import { CLING_SPOTS } from "../art/look.mjs";
import { PALETTES } from "../art/palette.mjs";
import { ITEM, ITEMS } from "../art/wardrobe.mjs";
import { REQUESTS, START } from "../requests/requests.mjs";
import { WORN_SLOTS, dyesOf, grants, judge, thingsOf } from "./rules.mjs";

/** @import { Look } from "../art/look.mjs" */
/** @import { Request, Wish } from "./rules.mjs" */

/** Every dye's id. */
export const DYES = PALETTES.midnight.dyeOrder;

/**
 * @typedef {object} Wardrobe What a player has to dress a fuzzball with.
 * @property {string[]} cuts
 * @property {string[]} patterns
 * @property {string[]} backdrops
 * @property {Record<"hat" | "glasses" | "neck" | "face" | "seat" | "clinger", string[]>} items
 */

/**
 * Returns the wardrobe a player has on reaching a request, every request
 * before it having been granted once.
 *
 * @param {number} number The request's number, from 1.
 * @returns {Wardrobe}
 */
export function wardrobeAt(number) {
  const have = [
    ...START,
    ...REQUESTS.filter((r) => r.number < number).map((r) => r.request.gift),
  ];
  const of = (/** @type {string} */ kind) =>
    have
      .filter((id) => id.startsWith(kind + ":"))
      .map((id) => id.split(":")[1]);
  const plain = have.filter((id) => !id.includes(":"));
  const inSlot = (/** @type {string} */ slot) =>
    plain.filter((id) => ITEM[id].slot === slot);
  return {
    cuts: of("cut"),
    patterns: of("pattern"),
    backdrops: of("backdrop"),
    items: {
      hat: inSlot("hat"),
      glasses: inSlot("glasses"),
      neck: inSlot("neck"),
      face: inSlot("face"),
      seat: inSlot("seat"),
      clinger: inSlot("clinger"),
    },
  };
}

/**
 * Returns every look one change away from a look, with what a request keeps
 * left alone.
 *
 * @param {Look} look
 * @param {Wardrobe} wardrobe
 * @param {Request} request
 * @returns {Look[]}
 */
export function oneChangeFrom(look, wardrobe, request) {
  const keeps = request.keeps ?? [];
  /** @type {Look[]} */
  const out = [];
  for (const slot of WORN_SLOTS) {
    if (keeps.includes(slot)) continue;
    const worn = look[slot];
    if (worn) {
      const { [slot]: _off, ...without } = look;
      out.push(without);
      for (const dye of DYES) {
        if (dye !== (worn.dye ?? ITEM[worn.id].dye)) {
          out.push({ ...look, [slot]: { id: worn.id, dye } });
        }
      }
    }
    for (const id of wardrobe.items[slot]) {
      if (id !== worn?.id) out.push({ ...look, [slot]: { id } });
    }
  }
  const clingers = look.clingers ?? [];
  if (clingers.length < CLING_SPOTS.length) {
    for (const id of wardrobe.items.clinger) {
      out.push({
        ...look,
        clingers: [...clingers, { id, ...CLING_SPOTS[clingers.length] }],
      });
    }
  }
  clingers.forEach((clinger, i) => {
    out.push({ ...look, clingers: clingers.filter((_, at) => at !== i) });
    for (const dye of DYES) {
      if (dye !== (clinger.dye ?? ITEM[clinger.id].dye)) {
        out.push({
          ...look,
          clingers: clingers.map((c, at) => (at === i ? { ...c, dye } : c)),
        });
      }
    }
  });
  if (!keeps.includes("fur")) {
    for (const cut of wardrobe.cuts) {
      if (cut !== look.cut) out.push({ ...look, cut });
    }
    for (const dye of DYES) {
      if (dye !== look.dye) out.push({ ...look, dye });
      if ((look.pattern ?? "plain") !== "plain" && dye !== look.second) {
        out.push({ ...look, second: dye });
      }
    }
    for (const pattern of wardrobe.patterns) {
      if (pattern !== (look.pattern ?? "plain")) out.push({ ...look, pattern });
    }
    for (const charge of [0, 1, 2, 3]) {
      if (charge !== look.charge) out.push({ ...look, charge });
    }
  }
  for (const backdrop of wardrobe.backdrops) {
    if (backdrop !== (look.backdrop ?? "plain"))
      out.push({ ...look, backdrop });
  }
  return out;
}

/**
 * Returns how near a look is to granting a wish, from 0 to 1, so a search
 * can tell progress on a wish that counts things.
 *
 * @param {Wish} wish
 * @param {Look} look
 * @param {Request} request
 * @returns {number}
 */
function nearness(wish, look, request) {
  if (grants(wish, look, request)) return 1;
  const plain = wish.kind === "secret" ? wish.wish : wish;
  const things = thingsOf(look);
  const share = (/** @type {number} */ have, /** @type {number} */ need) =>
    0.9 * Math.min(1, have / need);
  switch (plain.kind) {
    case "style":
      return share(
        things.filter((t) => t.styles.includes(plain.style)).length,
        plain.count,
      );
    case "only": {
      const off = things.filter((t) => !t.styles.includes(plain.style)).length;
      return things.length ? 0.9 / (1 + off) : 0.2;
    }
    case "notStyle":
      return (
        0.9 / (1 + things.filter((t) => t.styles.includes(plain.style)).length)
      );
    case "notDye":
      return 0.9 / (1 + dyesOf(look).filter((dye) => dye === plain.dye).length);
    case "atLeast":
      return share(things.length, plain.count);
    case "clingers":
      return share((look.clingers ?? []).length, plain.count);
    case "wornDye":
      return share(
        things.filter((t) => t.dye === plain.dye).length,
        plain.count,
      );
    case "matchFur":
      return share(
        things.filter((t) => t.dye === look.dye).length -
          things.filter((t) => t.dye !== look.dye).length,
        plain.count,
      );
    case "allSame": {
      const counts = new Map();
      for (const t of things) counts.set(t.dye, (counts.get(t.dye) ?? 0) + 1);
      const most = Math.max(0, ...counts.values());
      return share(most - (things.length - most), plain.count);
    }
    case "rainbow":
      return share(
        new Set(things.map((t) => t.dye)).size -
          (things.length - new Set(things.map((t) => t.dye)).size),
        plain.count,
      );
    case "full":
      return share(
        WORN_SLOTS.filter((slot) => look[slot]).length +
          ((look.clingers ?? []).length ? 1 : 0),
        6,
      );
    case "allNew":
      return share(
        WORN_SLOTS.filter((slot) => {
          const before = request.arrives[slot];
          return !before || (look[slot] && look[slot]?.id !== before.id);
        }).length,
        5,
      );
    case "newFur":
      return share(
        [
          look.cut !== request.arrives.cut,
          look.dye !== request.arrives.dye,
          look.charge !== request.arrives.charge,
        ].filter(Boolean).length,
        3,
      );
    case "copyThings": {
      const photo = request.photo ?? request.arrives;
      return share(
        /** @type {const} */ (["hat", "glasses", "neck"]).filter(
          (slot) => look[slot]?.id === photo[slot]?.id,
        ).length,
        3,
      );
    }
    case "copyFur": {
      const photo = request.photo ?? request.arrives;
      return share(
        [look.cut === photo.cut, look.dye === photo.dye].filter(Boolean).length,
        2,
      );
    }
    case "dropped": {
      const before = thingsOf(request.arrives).map((t) => t.id);
      return 0.9 / (1 + things.filter((t) => before.includes(t.id)).length);
    }
    case "bare":
      return 0.9 / (1 + plain.slots.filter((slot) => look[slot]).length);
    default:
      return 0;
  }
}

/**
 * Finds a short way from a request's arrival to a look that grants all 3
 * wishes, one change at a time.
 *
 * @param {Request} request
 * @param {Wardrobe} wardrobe
 * @param {{width?: number, depth?: number}} [limits]
 * @returns {{changes: number, look: Look} | undefined} The fewest changes the
 *   search found, which no shorter way was found to beat.
 */
export function fewestChanges(request, wardrobe, limits = {}) {
  const { width = 120, depth = 22 } = limits;
  const score = (/** @type {Look} */ look) =>
    request.wishes.reduce(
      (sum, wish) => sum + nearness(wish, look, request),
      0,
    );
  let beam = [request.arrives];
  if (judge(request, request.arrives).stars === 3) {
    return { changes: 0, look: request.arrives };
  }
  const seen = new Set([JSON.stringify(request.arrives)]);
  for (let changes = 1; changes <= depth; changes++) {
    /** @type {{look: Look, score: number}[]} */
    const next = [];
    for (const look of beam) {
      for (const changed of oneChangeFrom(look, wardrobe, request)) {
        const key = JSON.stringify(changed);
        if (seen.has(key)) continue;
        seen.add(key);
        if (judge(request, changed).stars === 3)
          return { changes, look: changed };
        next.push({ look: changed, score: score(changed) });
      }
    }
    next.sort((a, b) => b.score - a.score);
    beam = next.slice(0, width).map((entry) => entry.look);
    if (!beam.length) return undefined;
  }
  return undefined;
}

/**
 * Dresses a fuzzball at random from a wardrobe, leaving alone what a request
 * keeps.
 *
 * @param {Request} request
 * @param {Wardrobe} wardrobe
 * @param {() => number} rand
 * @returns {Look}
 */
export function randomLook(request, wardrobe, rand) {
  const keeps = request.keeps ?? [];
  const pick = (/** @type {string[]} */ list) =>
    list[Math.floor(rand() * list.length)];
  const dyed = (/** @type {string} */ id) =>
    rand() < 0.3 ? { id, dye: pick(DYES) } : { id };
  /** @type {Look} */
  const look = keeps.includes("fur")
    ? { ...request.arrives }
    : {
        ...request.arrives,
        cut: pick(wardrobe.cuts),
        dye: pick(DYES),
        pattern: rand() < 0.5 ? "plain" : pick(wardrobe.patterns),
        second: pick(DYES),
        charge: Math.floor(rand() * 4),
      };
  for (const slot of WORN_SLOTS) {
    if (keeps.includes(slot)) continue;
    delete look[slot];
    if (rand() < 0.6 && wardrobe.items[slot].length) {
      look[slot] = dyed(pick(wardrobe.items[slot]));
    }
  }
  const count = Math.floor(rand() * 5);
  look.clingers = Array.from({ length: count }, (_, i) => ({
    ...dyed(pick(wardrobe.items.clinger)),
    ...CLING_SPOTS[i],
  }));
  look.backdrop = pick(wardrobe.backdrops);
  return look;
}

/**
 * Returns how often a random dresser earns at least 1, at least 2 and all 3
 * stars on a request.
 *
 * @param {Request} request
 * @param {Wardrobe} wardrobe
 * @param {number} [games]
 * @returns {[number, number, number]} Each a share from 0 to 1.
 */
export function randomDresser(request, wardrobe, games = 4000) {
  const rand = seeded(request.id.length * 7919 + games);
  const atLeast = [0, 0, 0];
  for (let i = 0; i < games; i++) {
    const { stars } = judge(request, randomLook(request, wardrobe, rand));
    for (let s = 0; s < stars; s++) atLeast[s]++;
  }
  return [atLeast[0] / games, atLeast[1] / games, atLeast[2] / games];
}

/**
 * Lists what is wrong with the drafts as data, before any is played.
 *
 * @returns {string[]} One line a fault, none where the drafts are sound.
 */
export function draftFaults() {
  /** @type {string[]} */
  const faults = [];
  const everything = [
    ...Object.keys(CUTS).map((id) => `cut:${id}`),
    ...PATTERNS.map((p) => `pattern:${p.id}`),
    ...Object.keys(BACKDROPS).map((id) => `backdrop:${id}`),
    ...ITEMS.map((item) => item.id),
  ];
  const gifts = REQUESTS.map((r) => r.request.gift);
  for (const id of [...START, ...gifts]) {
    if (!everything.includes(id)) faults.push(`${id} is not a thing`);
  }
  for (const id of everything) {
    const times = [...START, ...gifts].filter((have) => have === id).length;
    if (times !== 1) {
      faults.push(`${id} is in the start or a gift ${times} times, not once`);
    }
  }
  for (const { number, request } of REQUESTS) {
    const wardrobe = wardrobeAt(number);
    const { stars } = judge(request, request.arrives);
    if (stars === 3) faults.push(`${number} arrives with all 3 wishes granted`);
    for (const thing of thingsOf(request.arrives)) {
      const slot = /** @type {keyof Wardrobe["items"]} */ (thing.slot);
      const kept = (request.keeps ?? []).includes(/** @type {never} */ (slot));
      if (!kept && !wardrobe.items[slot].includes(thing.id)) {
        faults.push(`${number} arrives in ${thing.id}, which is not yet given`);
      }
    }
    if (request.says.split(/\s+/).length > 34) {
      faults.push(`${number} says more than 34 words`);
    }
  }
  return faults;
}

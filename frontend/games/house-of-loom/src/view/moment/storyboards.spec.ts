import { itemAt } from "@fz/core/records";
import type { Judged, WishIndex } from "@fz/dress-up/rules/wishes";
import type { DyeId } from "../../rules/catalog/dyes";
import { ROOMS, type RoomId } from "../../rules/catalog/rooms";
import type { RoomThingId } from "../../rules/catalog/room_things";
import { SPOT_IDS, type SpotId } from "../../rules/catalog/spots";
import type { ThingId } from "../../rules/catalog/wardrobe";
import type { Change } from "../../rules/game/change";
import type { Decor, Placed } from "../../rules/house/decor";
import type { Worn } from "../../rules/look/look";
import type { Visit } from "../../rules/visits/visit";
import { designPart } from "../../testing/design_files";
import { type ShortLook, type ShortWorn, lookOf } from "../../testing/looks";
import { type ShortDecor, answerOf } from "../../testing/rooms";
import {
  NO_WISHES,
  type TapMore,
  dressedUpIn,
  tapIn,
  tapOn,
} from "../../testing/taps";
import { BEACH_DAY, FIRST_GUEST, GAME_DAY } from "../../testing/visits";
import type { StageAtTap } from "./build";
import { type EffectsFrame, effectsFor, sampleEffects } from "./effects";
import { FEEL } from "./feel";
import type { Moment, MomentFrame } from "./moment";
import { momentOf } from "./moment_of";
import { frameFor, sampleAt } from "./sample";

/** Where a tapped tile lies, in the fuzzball's units. */
const TILE = [-150, 400] as const;

/** A wish ticked by a change. */
const A_WISH = { ticked: [1], unticked: [], minded: false } as const;

/** Describes a tap of a storyboard's script: when, what the script taps, what it changed and the stage as it landed. */
interface Tap {
  readonly atMs: number;
  readonly script: string;
  readonly change: Change;
  readonly stage: StageAtTap;
}

/** Describes a frame of a storyboard: when, its caption, what it reads of the frame the moment of the tap before it shows then, or of the moment, and what the caption says that is. */
interface Shot {
  readonly atMs: number;
  readonly caption: string;
  readonly reads: (
    frame: MomentFrame,
    effects: EffectsFrame,
    played: Played,
  ) => Readonly<Record<string, unknown>>;
  readonly shows: Readonly<Record<string, unknown>>;
}

/** Describes the moment of the tap before a frame, and how far into it the frame is. */
interface Played {
  readonly moment: Moment;
  readonly ms: number;
}

/** Describes a storyboard: its file's name, the taps of its script whose moments its frames show, and its frames. */
interface Story {
  readonly id: string;
  readonly taps: readonly Tap[];
  readonly shots: readonly Shot[];
}

/** Describes a tap as the design's script writes it: when, and the script's own words for it. */
interface ScriptTap {
  readonly atMs: number;
  readonly written: string;
}

/** Returns the part of the design's script that writes a storyboard, up to the next or the list's end, each run of spaces one space. */
function scriptOf(id: string): string {
  const stories = designPart("mocks/stories.mjs", `    id: "${id}",`, "];");
  const next = stories.indexOf(`    id: "`, 1);
  return (next < 0 ? stories : stories.slice(0, next))
    .replaceAll(/\s+/g, " ")
    .trim();
}

/** Returns each tap a storyboard's script plays, in order. */
function scriptTaps(script: string): readonly ScriptTap[] {
  const taps = script.slice(
    script.indexOf("taps: ["),
    script.indexOf("shots: ["),
  );
  return Array.from(taps.matchAll(/\[(\d+), "[^"]+"\]/g), (match) => ({
    atMs: Number(match[1]),
    written: match[0],
  }));
}

/** Returns a tap as the design's script writes it. */
function written({ atMs, script }: Tap): string {
  return `[${String(atMs)}, "${script}"]`;
}

/** Returns a tap of a storyboard's script. */
function tap(
  atMs: number,
  script: string,
  change: Change,
  was: ShortLook,
  is: ShortLook,
  more: TapMore = {},
): Tap {
  return { atMs, script, change, stage: tapOn(was, is, more) };
}

/** Returns a frame of a storyboard. */
function shot(
  atMs: number,
  caption: string,
  reads: Shot["reads"],
  shows: Shot["shows"],
): Shot {
  return { atMs, caption, reads, shows };
}

/** Returns a change of the dressing room that puts a hat on, swaps it or takes it off. */
function hat(
  was: ThingId | undefined,
  is: ThingId | undefined,
  liked = false,
): Change {
  return {
    kind: "wear",
    slot: "hat",
    was: was === undefined ? undefined : { id: was },
    is: is === undefined ? undefined : { id: is },
    wishes: liked ? A_WISH : NO_WISHES,
  };
}

/** Returns a tap of a storyboard's script that begins a visit, the fuzzball before it hopping off where one was in play, in a room where given. */
function begins(
  atMs: number,
  script: string,
  visit: Visit,
  left: ShortLook | undefined,
  decor?: Decor,
): Tap {
  return {
    atMs,
    script,
    change: {
      kind: "begin",
      visit,
      left: left === undefined ? undefined : lookOf(left),
    },
    stage: { ...tapOn(left ?? {}, {}), is: { look: visit.arrives, decor } },
  };
}

/** Returns a tap of a storyboard's script that puts a thing in an empty spot of the guest room as the first guest stays, granting its wish at a place in its 3. */
function placed(
  atMs: number,
  script: string,
  spot: SpotId,
  [was, is]: readonly [Decor, Decor],
  wish: WishIndex,
  judged: Judged,
): Tap {
  const look = FIRST_GUEST.arrives;
  return {
    atMs,
    script,
    change: {
      kind: "place",
      room: "guestRoom",
      spot,
      was: undefined,
      is: is[spot],
      wishes: { ticked: [wish], unticked: [], minded: false },
    },
    stage: {
      ...tapOn({}, {}, { tile: TILE, judged }),
      was: { look, decor: was },
      is: { look, decor: is },
    },
  };
}

/** Returns the sounds a moment has played by a while into it, in order. */
function sounded({ moment, ms }: Played): readonly string[] {
  return moment.cues
    .filter((cue) => cue.kind === "play" && cue.atMs <= ms)
    .map((cue) => cue.sound);
}

/** Returns the bells of the wishes a moment has granted by a while into it, in order. */
function rung(played: Played): readonly string[] {
  return sounded(played).filter((sound) => /^wish-\d$/.test(sound));
}

/** Returns whether a visit's card is up by a while into a moment. */
function risen({ moment, ms }: Played): boolean {
  return moment.card !== undefined && moment.card.untilMs <= ms;
}

/** Returns how many of a visit's stars are lit on its card by a while into a moment. */
function litStars({ moment, ms }: Played): number {
  return (moment.card?.litMs ?? []).filter((litMs) => litMs <= ms).length;
}

/** Returns whether the gift woven shows on a visit's card by a while into a moment. */
function giftShown({ moment, ms }: Played): boolean {
  const giftMs = moment.card?.giftMs;
  return giftMs !== undefined && giftMs <= ms;
}

/** Returns the thing in the air in a frame, or none. */
function flyer(frame: MomentFrame): Worn | undefined {
  return itemAt(frame.flying, 0).thing;
}

/** Returns a change sticking the last of a look's clingers in the fur. */
function cling(clingers: readonly ShortWorn[], liked: boolean): Change {
  const stuck = lookOf({ clingers }).clingers;
  return {
    kind: "cling",
    clingers: [itemAt(stuck, stuck.length - 1)],
    on: true,
    wishes: liked ? A_WISH : NO_WISHES,
  };
}

/** Returns a change of Surprise me or Undo from one whole look to another. */
function madeOver(
  how: "surprise" | "undo",
  was: ShortLook,
  is: ShortLook,
): Change {
  return {
    kind: "look",
    how,
    was: lookOf(was),
    is: lookOf(is),
    wishes: NO_WISHES,
  };
}

/** The look the "surprise-and-undo" storyboard starts from, its BEACH. */
const BEACH: ShortLook = {
  cut: "curly",
  dye: "coral",
  charge: 1,
  hat: "sunHat",
  glasses: "shades",
  neck: "garland",
  backdrop: "beach",
};

/** A look Surprise me might land, a hat to a seat and 2 clingers. */
const ROLLED: ShortLook = {
  cut: "spiky",
  dye: "gold",
  charge: 2,
  hat: "crown",
  glasses: "goggles",
  seat: "cushion",
  clingers: ["star", "moon"],
};

/** A look Surprise me might land rolled again, from the next seed. */
const ROLLED_AGAIN: ShortLook = {
  cut: "mohawk",
  dye: "teal",
  charge: 0,
  hat: "beanie",
  neck: "bowTie",
  face: "cheeks",
  clingers: ["daisy"],
  backdrop: "meadow",
};

/** The look the "the-dressing-room" storyboard starts from. */
const VIOLET: ShortLook = {
  cut: "tufts",
  dye: "violet",
  charge: 1,
  backdrop: "plain",
};

/** The look as the crown is dyed teal. */
const TEAL_CROWN: ShortLook = { ...VIOLET, hat: { id: "crown", dye: "teal" } };

/** The look as round specs go on under the crown. */
const SPECS: ShortLook = { ...TEAL_CROWN, glasses: "roundSpecs" };

/** The look as a bow tie goes on with the specs. */
const BOW_TIE: ShortLook = { ...SPECS, neck: "bowTie" };

/** The look as its second clinger is dyed coral. */
const CORAL_BOW: ShortLook = {
  ...BOW_TIE,
  clingers: ["star", { id: "bow", dye: "coral" }],
};

/** The look as it stands somewhere new, on a cushion. */
const AT_A_PARTY: ShortLook = {
  ...CORAL_BOW,
  seat: "cushion",
  backdrop: "party",
};

/** The look request 19, Nothing silly, arrives in. */
const NOTHING_SILLY: ShortLook = { dye: "cocoa", hat: "partyHat" };

/** Its look once a beanie replaces its party hat. */
const SERIOUS: ShortLook = { ...NOTHING_SILLY, hat: "beanie" };

/** Its look once a mustache goes on with the beanie. */
const SILLY: ShortLook = { ...SERIOUS, face: "mustache" };

/** The look Beach day is done in, as the "done" storyboard dresses it. */
const BEACH_DONE: ShortLook = {
  cut: "curly",
  dye: "coral",
  hat: "sunHat",
  glasses: "shades",
  backdrop: "beach",
};

/** The first guest standing in the guest room it is done with. */
const FIRST_GUEST_STAYS: ShortLook = {
  cut: "curly",
  dye: "teal",
  hat: "nightcap",
};

/** Beach day's visitor as it arrives. */
const BEACH_ARRIVES: ShortLook = { cut: "curly", dye: "coral" };

/** Beach day's visitor once a sun hat is on. */
const SUN_HAT: ShortLook = { ...BEACH_ARRIVES, hat: "sunHat" };

/** Beach day's visitor once shades are on with the sun hat. */
const SHADES: ShortLook = { ...SUN_HAT, glasses: "shades" };

/** The guest room as a guest arrives, stripped to its walls and floor. */
const GUEST_ROOM: Decor = ROOMS.guestRoom.decor;

/** The guest room once the first guest has a bed. */
const WITH_A_BED: Decor = { ...GUEST_ROOM, big: { id: "bed" } };

/** The guest room once a rug is down by the bed. */
const WITH_A_RUG: Decor = { ...WITH_A_BED, rug: { id: "roundRug" } };

/** The guest room once a window looks out over them. */
const WITH_A_WINDOW: Decor = {
  ...WITH_A_RUG,
  window: { id: "squareWindow" },
};

/** The storyboards of the dressing room, each tap and frame as the design's script has it. */
const STORYBOARDS: readonly Story[] = [
  {
    id: "a-hat-goes-on",
    taps: [
      tap(
        200,
        "tile=beanie",
        hat(undefined, "beanie", true),
        {},
        { hat: "beanie" },
        { tile: TILE, judged: { granted: [false, true, false], stars: 1 } },
      ),
    ],
    shots: [
      shot(
        250,
        "You tap the beanie. Its tile dips.",
        (frame) => ({ hat: frame.look.hat, flying: flyer(frame) }),
        { hat: undefined, flying: undefined },
      ),
      shot(
        420,
        "The hat flies over. The eyes follow it.",
        (frame) => ({
          flying: flyer(frame)?.id,
          face: frame.face,
          following: frame.gazeX !== 0,
        }),
        { flying: "beanie", face: "wide", following: true },
      ),
      shot(
        560,
        "It lands. The fur squashes flat under it.",
        (frame) => ({
          hat: frame.look.hat?.id,
          flying: flyer(frame),
          squashed: frame.body.squash < 1,
        }),
        { hat: "beanie", flying: undefined, squashed: true },
      ),
      shot(
        900,
        "A wish is granted. A hop and a bell.",
        (frame, _, played) => ({
          face: frame.face,
          hopping: frame.body.y < 0,
          bell: sounded(played).at(-1),
        }),
        { face: "happy", hopping: true, bell: "wish-1" },
      ),
      shot(
        1700,
        "At rest, the first wish ticked.",
        (frame) => ({ over: frame.over }),
        { over: true },
      ),
    ],
  },
  {
    id: "a-swap-and-off",
    taps: [
      tap(
        200,
        "tile=crown",
        hat("beanie", "crown"),
        { hat: "beanie" },
        { hat: "crown" },
        { tile: TILE },
      ),
      tap(
        1300,
        "tile=none",
        hat("crown", undefined),
        { hat: "crown" },
        {},
        { tile: TILE },
      ),
    ],
    shots: [
      shot(
        430,
        "Tap the crown. It flies in.",
        (frame) => ({ flying: flyer(frame)?.id, hat: frame.look.hat?.id }),
        { flying: "crown", hat: "beanie" },
      ),
      shot(
        640,
        "It takes the beanie's place.",
        (frame) => ({ hat: frame.look.hat?.id, flying: flyer(frame) }),
        { hat: "crown", flying: undefined },
      ),
      shot(1250, "Now tap Nothing.", (frame) => ({ over: frame.over }), {
        over: true,
      }),
      shot(
        1380,
        "The crown lifts. The fur springs back up.",
        (frame) => ({
          lifted: frame.worn.hat.y < 0,
          unpressed: frame.unpressed,
        }),
        { lifted: true, unpressed: true },
      ),
      shot(
        1900,
        "It flies home to its tile.",
        (frame) => ({ hat: frame.look.hat, flying: flyer(frame) }),
        { hat: undefined, flying: undefined },
      ),
    ],
  },
  {
    id: "a-clinger-sticks",
    taps: [
      tap(
        200,
        "tile=daisy",
        cling(["daisy"], true),
        {},
        { clingers: ["daisy"] },
        { tile: TILE },
      ),
      tap(
        1500,
        "tile=leaf",
        cling(["daisy", "leaf"], false),
        { clingers: ["daisy"] },
        { clingers: ["daisy", "leaf"] },
        { tile: TILE },
      ),
      tap(
        2600,
        "tile=ladybug",
        cling(["daisy", "leaf", "ladybug"], true),
        { clingers: ["daisy", "leaf"] },
        { clingers: ["daisy", "leaf", "ladybug"] },
        { tile: TILE },
      ),
    ],
    shots: [
      shot(
        300,
        "Tap the daisy. It spins toward the fur.",
        (frame) => ({
          flying: flyer(frame)?.id,
          spinning: itemAt(frame.flying, 0).turn !== 0,
        }),
        { flying: "daisy", spinning: true },
      ),
      shot(
        560,
        "It sticks with a crackle.",
        (frame, effects) => ({
          clingers: frame.look.clingers.length,
          sparks: effects.boltsDrawn,
        }),
        { clingers: 1, sparks: 3 },
      ),
      shot(820, "A daisy was a wish.", (frame) => ({ face: frame.face }), {
        face: "happy",
      }),
      shot(
        1820,
        "The leaf takes the next spot. 2 garden things.",
        (frame) => ({ clingers: frame.look.clingers.length }),
        { clingers: 2 },
      ),
      shot(
        2920,
        "The third lands. 3 clingers is a wish too.",
        (frame) => ({ clingers: frame.look.clingers.length, face: frame.face }),
        { clingers: 3, face: "happy" },
      ),
      shot(4300, "All 3 wishes granted.", (frame) => ({ over: frame.over }), {
        over: true,
      }),
    ],
  },
  {
    id: "hold-to-charge",
    taps: [
      tap(300, "doll", { kind: "hold", from: 1 }, { charge: 1 }, { charge: 1 }),
      tap(
        1300,
        "release",
        { kind: "charge", was: 1, is: 3, wishes: A_WISH },
        { charge: 1 },
        { charge: 3 },
        { held: 3 },
      ),
    ],
    shots: [
      shot(
        420,
        "Hold the fuzzball. The fur starts to rise.",
        (frame) => ({
          level: Math.floor(frame.charge),
          risen: frame.charge > 1,
        }),
        { level: 1, risen: true },
      ),
      shot(
        800,
        "Fluffy. Sparks begin.",
        (frame, effects) => ({
          level: Math.floor(frame.charge),
          sparks: effects.boltsDrawn > 0,
        }),
        { level: 2, sparks: true },
      ),
      shot(
        1250,
        "Frizzy. It trembles, eyes wide.",
        (frame) => ({
          charge: frame.charge,
          trembling: frame.body.squash !== FEEL.holdSquash,
          face: frame.face,
        }),
        { charge: 3, trembling: true, face: "wide" },
      ),
      shot(
        1450,
        "Let go. The fur springs to Frizzy.",
        (frame) => ({
          charge: frame.charge,
          springing: frame.body.squash !== 1,
          face: frame.face,
        }),
        { charge: 3, springing: true, face: "wide" },
      ),
      shot(
        2100,
        "Frizzy fur was the wish.",
        (frame) => ({ over: frame.over }),
        { over: true },
      ),
    ],
  },
  {
    id: "the-fur",
    taps: [
      tap(
        200,
        "tile=mohawk",
        { kind: "cut", was: "round", is: "mohawk", wishes: NO_WISHES },
        { cut: "round" },
        { cut: "mohawk" },
      ),
      tap(
        1700,
        "tile=pink",
        {
          kind: "dye",
          part: "fur",
          was: "blue",
          is: "pink",
          wishes: NO_WISHES,
        },
        { cut: "mohawk" },
        { cut: "mohawk", dye: "pink" },
      ),
      tap(
        3000,
        "tile=tips",
        { kind: "pattern", was: "plain", is: "tips", wishes: NO_WISHES },
        { cut: "mohawk", dye: "pink" },
        { cut: "mohawk", dye: "pink", pattern: "tips", second: "cotton" },
      ),
      tap(
        3900,
        "swatch:gold",
        {
          kind: "dye",
          part: "second",
          was: "cotton",
          is: "gold",
          wishes: NO_WISHES,
        },
        { cut: "mohawk", dye: "pink", pattern: "tips", second: "cotton" },
        { cut: "mohawk", dye: "pink", pattern: "tips", second: "gold" },
      ),
    ],
    shots: [
      shot(
        280,
        "Tap a cut. The fur pulls in.",
        (frame) => ({ cut: frame.look.cut, pulledIn: frame.charge < 1 }),
        { cut: "round", pulledIn: true },
      ),
      shot(
        520,
        "The new cut springs out. Trimmings fall.",
        (frame, effects) => ({
          cut: frame.look.cut,
          trimmings: effects.tuftsDrawn,
        }),
        { cut: "mohawk", trimmings: 12 },
      ),
      shot(
        1900,
        "A new color soaks up from the bottom.",
        (frame) => ({ dye: frame.look.dye, soaking: frame.soak?.look.dye }),
        { dye: "blue", soaking: "pink" },
      ),
      shot(
        2500,
        "Pink all over.",
        (frame) => ({ dye: frame.look.dye, soaking: frame.soak }),
        { dye: "pink", soaking: undefined },
      ),
      shot(
        3200,
        "A pattern wipes in the same way.",
        (frame) => ({ soaking: frame.soak?.look.pattern }),
        { soaking: "tips" },
      ),
      shot(
        4500,
        "The pattern has a color of its own.",
        (frame) => ({ second: frame.look.second, soaking: frame.soak }),
        { second: "gold", soaking: undefined },
      ),
    ],
  },
  {
    id: "surprise-and-undo",
    taps: [
      tap(200, "surprise", madeOver("surprise", BEACH, ROLLED), BEACH, ROLLED),
      tap(
        1700,
        "surprise",
        madeOver("surprise", ROLLED, ROLLED_AGAIN),
        ROLLED,
        ROLLED_AGAIN,
      ),
      tap(
        3200,
        "undo",
        madeOver("undo", ROLLED_AGAIN, ROLLED),
        ROLLED_AGAIN,
        ROLLED,
      ),
      tap(3900, "undo", madeOver("undo", ROLLED, BEACH), ROLLED, BEACH),
    ],
    shots: [
      shot(
        300,
        "Surprise me. Everything puffs away.",
        (frame) => ({
          hat: frame.look.hat?.id,
          puffing: frame.worn.hat.fade > 0,
          face: frame.face,
        }),
        { hat: "sunHat", puffing: true, face: "wide" },
      ),
      shot(
        520,
        "A new look lands, a thing at a time.",
        (frame) => ({
          hat: frame.look.hat?.id,
          hatFade: frame.worn.hat.fade,
          seatFade: frame.worn.seat.fade,
        }),
        { hat: "crown", hatFade: 0, seatFade: 1 },
      ),
      shot(
        1500,
        "Not this one?",
        (frame) => ({ over: frame.over, hat: frame.look.hat?.id }),
        { over: true, hat: "crown" },
      ),
      shot(
        2900,
        "Roll again.",
        (frame) => ({ over: frame.over, hat: frame.look.hat?.id }),
        { over: true, hat: "beanie" },
      ),
      shot(
        4200,
        "Undo goes back through each roll to your own look.",
        (frame) => ({ over: frame.over, hat: frame.look.hat?.id }),
        { over: true, hat: "sunHat" },
      ),
    ],
  },
  {
    id: "a-picture",
    taps: [tap(300, "picture", { kind: "picture" }, {}, {})],
    shots: [
      shot(330, "A flash.", (_, effects) => ({ flashing: effects.flash > 0 }), {
        flashing: true,
      }),
      shot(
        520,
        "The print slides up.",
        (frame, effects) => ({ flash: effects.flash, face: frame.face }),
        { flash: 0, face: "happy" },
      ),
    ],
  },
  {
    id: "the-dressing-room",
    taps: [
      tap(
        400,
        "tile=crown",
        hat(undefined, "crown"),
        VIOLET,
        { ...VIOLET, hat: "crown" },
        { tile: TILE },
      ),
      tap(
        1500,
        "swatch:teal",
        {
          kind: "dye",
          part: "hat",
          was: "blue",
          is: "teal",
          wishes: NO_WISHES,
        },
        { ...VIOLET, hat: "crown" },
        TEAL_CROWN,
      ),
      tap(
        4100,
        "tile=bowTie",
        {
          kind: "wear",
          slot: "neck",
          was: undefined,
          is: { id: "bowTie" },
          wishes: NO_WISHES,
        },
        SPECS,
        BOW_TIE,
        { tile: TILE },
      ),
      tap(
        7100,
        "swatch:coral",
        {
          kind: "dye",
          part: "clingers",
          was: "blue",
          is: "coral",
          wishes: NO_WISHES,
        },
        { ...BOW_TIE, clingers: ["star", "bow"] },
        CORAL_BOW,
      ),
      tap(
        9800,
        "tile=party",
        { kind: "backdrop", was: "plain", is: "party", wishes: NO_WISHES },
        { ...AT_A_PARTY, backdrop: "plain" },
        AT_A_PARTY,
      ),
      tap(12500, "picture", { kind: "picture" }, AT_A_PARTY, AT_A_PARTY),
    ],
    shots: [
      shot(
        1300,
        "A crown.",
        (frame) => ({ over: frame.over, hat: frame.look.hat?.id }),
        { over: true, hat: "crown" },
      ),
      shot(
        2200,
        "Dyed teal.",
        (frame) => ({ over: frame.over, dye: frame.look.hat?.dye }),
        { over: true, dye: "teal" },
      ),
      shot(
        4900,
        "Glasses and a bow tie.",
        (frame) => ({
          over: frame.over,
          glasses: frame.look.glasses?.id,
          neck: frame.look.neck?.id,
        }),
        { over: true, glasses: "roundSpecs", neck: "bowTie" },
      ),
      shot(
        7700,
        "2 clingers, one dyed.",
        (frame) => ({
          over: frame.over,
          dyes: frame.look.clingers.map((clung) => clung.dye),
        }),
        { over: true, dyes: [undefined, "coral"] },
      ),
      shot(
        10500,
        "A seat and a party.",
        (frame) => ({
          over: frame.over,
          seat: frame.look.seat?.id,
          backdrop: frame.look.backdrop,
        }),
        { over: true, seat: "cushion", backdrop: "party" },
      ),
      shot(
        13600,
        "A picture to keep.",
        (frame, effects) => ({ over: frame.over, flash: effects.flash }),
        { over: true, flash: 0 },
      ),
    ],
  },
  {
    id: "a-request-arrives",
    taps: [begins(1700, "request:3", GAME_DAY, undefined)],
    shots: [
      shot(
        1850,
        "A bell. The fuzzball hops in.",
        (frame, _, played) => ({
          fromTheSide: frame.body.x > 0,
          hopping: frame.body.y < 0,
          sounds: sounded(played),
        }),
        { fromTheSide: true, hopping: true, sounds: ["bell", "hello"] },
      ),
      shot(
        2160,
        "3 hops, each shorter than the last.",
        (frame, _, played) => ({
          across: Math.round(frame.body.x),
          hopping: frame.body.y < 0,
          landed: sounded(played).filter((sound) => sound === "hop").length,
        }),
        // 330 across, less the first hop's 150 and 91% of the second's 110.
        { across: 80, hopping: true, landed: 1 },
      ),
      shot(
        2900,
        "Its card says what it wishes for.",
        (frame, _, played) => ({
          standing: frame.body.x === 0 && frame.body.y === 0,
          card: risen(played),
        }),
        { standing: true, card: true },
      ),
    ],
  },
  {
    id: "it-minds",
    taps: [
      tap(
        200,
        "tile=beanie",
        {
          kind: "wear",
          slot: "hat",
          was: { id: "partyHat" },
          is: { id: "beanie" },
          wishes: { ticked: [0], unticked: [], minded: false },
        },
        NOTHING_SILLY,
        SERIOUS,
        { tile: TILE, judged: { granted: [true, true, false], stars: 2 } },
      ),
      tap(
        2100,
        "tile=mustache",
        {
          kind: "wear",
          slot: "face",
          was: undefined,
          is: { id: "mustache" },
          wishes: { ticked: [], unticked: [0], minded: true },
        },
        SERIOUS,
        SILLY,
        { tile: TILE, judged: { granted: [false, true, false], stars: 1 } },
      ),
      tap(
        3400,
        "undo",
        {
          kind: "look",
          how: "undo",
          was: lookOf(SILLY),
          is: lookOf(SERIOUS),
          wishes: { ticked: [0], unticked: [], minded: false },
        },
        SILLY,
        SERIOUS,
        { judged: { granted: [true, true, false], stars: 2 } },
      ),
    ],
    shots: [
      shot(
        900,
        "The beanie replaces it. Nothing silly: granted.",
        (frame, _, played) => ({
          hat: frame.look.hat?.id,
          face: frame.face,
          bell: sounded(played).at(-1),
        }),
        { hat: "beanie", face: "happy", bell: "wish-2" },
      ),
      shot(
        2350,
        "Now a mustache, which is silly.",
        (frame) => ({ flying: flyer(frame)?.id, face: frame.face }),
        { flying: "mustache", face: "wide" },
      ),
      shot(
        2700,
        "It frowns and shakes. The wish unticks.",
        (frame, _, played) => ({
          face: frame.face,
          shaking: frame.body.turn !== 0,
          sound: sounded(played).at(-1),
        }),
        { face: "cross", shaking: true, sound: "dislike" },
      ),
      shot(
        3300,
        "Nothing is taken away. The mustache stays on.",
        (frame) => ({
          mustache: frame.look.face?.id,
          face: frame.face,
          over: frame.over,
        }),
        { mustache: "mustache", face: "rest", over: true },
      ),
      shot(
        3600,
        "Undo, or carry on. It is your call.",
        (frame, _, played) => ({
          mustache: frame.look.face,
          over: frame.over,
          sounds: sounded(played),
        }),
        { mustache: undefined, over: true, sounds: ["undo"] },
      ),
    ],
  },
  {
    id: "done",
    taps: [
      tap(
        300,
        "done",
        {
          kind: "judged",
          visit: BEACH_DAY,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: BEACH_DAY.gift, isNew: true },
        },
        BEACH_DONE,
        BEACH_DONE,
      ),
      begins(4300, "card:next", GAME_DAY, BEACH_DONE),
    ],
    shots: [
      shot(
        560,
        "A crouch.",
        (frame) => ({ crouched: frame.body.squash < 1, face: frame.face }),
        { crouched: true, face: "wide" },
      ),
      shot(
        820,
        "A jump, in a burst of fluff.",
        (frame, effects) => ({
          jumping: frame.body.y < 0,
          fluff: effects.tuftsDrawn > 0,
          face: frame.face,
        }),
        { jumping: true, fluff: true, face: "happy" },
      ),
      shot(
        1500,
        "The card rises. The stars light one at a time.",
        (_, __, played) => ({
          risen: (played.moment.card?.untilMs ?? Infinity) <= played.ms,
          lit: litStars(played),
        }),
        // The first star lights with its sound, 80 after this frame.
        { risen: true, lit: 0 },
      ),
      shot(
        2600,
        "A first star brings a gift.",
        (_, __, played) => ({
          lit: litStars(played),
          gift: giftShown(played),
        }),
        // The design's mock shows the gift on the card from the start, as
        // the sketch's count() does; its decision 35 has the loom clack
        // first, 20 after this frame, and the gift show 620 later.
        { lit: 3, gift: false },
      ),
      shot(
        5300,
        "Next request. One hops off, the next hops in.",
        (frame, _, played) => ({
          cut: frame.look.cut,
          hopping: frame.body.y < 0,
          sounds: sounded(played),
        }),
        {
          cut: "spiky",
          hopping: true,
          sounds: ["goodbye", "bell", "hello", "hop", "hop"],
        },
      ),
    ],
  },
  {
    id: "a-whole-request",
    taps: [
      begins(2000, "request:2", BEACH_DAY, undefined),
      tap(
        5000,
        "tile=sunHat",
        hat(undefined, "sunHat", true),
        BEACH_ARRIVES,
        SUN_HAT,
        {
          tile: TILE,
          judged: { granted: [false, true, false], stars: 1 },
        },
      ),
      tap(
        6900,
        "tile=shades",
        {
          kind: "wear",
          slot: "glasses",
          was: undefined,
          is: { id: "shades" },
          wishes: { ticked: [0], unticked: [], minded: false },
        },
        SUN_HAT,
        SHADES,
        { tile: TILE, judged: { granted: [true, true, false], stars: 2 } },
      ),
      tap(
        9500,
        "tile=beach",
        {
          kind: "backdrop",
          was: "plain",
          is: "beach",
          wishes: { ticked: [2], unticked: [], minded: false },
        },
        SHADES,
        BEACH_DONE,
        { tile: TILE, judged: { granted: [true, true, true], stars: 3 } },
      ),
      tap(
        11300,
        "done",
        {
          kind: "judged",
          visit: BEACH_DAY,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: BEACH_DAY.gift, isNew: true },
        },
        BEACH_DONE,
        BEACH_DONE,
      ),
    ],
    shots: [
      shot(
        4000,
        "Beach day: 3 wishes.",
        (frame, _, played) => ({
          cut: frame.look.cut,
          card: risen(played),
        }),
        { cut: "curly", card: true },
      ),
      shot(
        5800,
        "A sun hat. 1 wish.",
        (frame, _, played) => ({
          hat: frame.look.hat?.id,
          bells: rung(played),
        }),
        { hat: "sunHat", bells: ["wish-1"] },
      ),
      shot(
        7700,
        "Shades. 2 sunny things.",
        (frame, _, played) => ({
          glasses: frame.look.glasses?.id,
          bells: rung(played),
        }),
        { glasses: "shades", bells: ["wish-2"] },
      ),
      shot(
        10400,
        "A sunny backdrop. All 3.",
        (frame, _, played) => ({
          backdrop: frame.look.backdrop,
          bells: rung(played),
          chord: sounded(played).includes("perfect"),
        }),
        { backdrop: "beach", bells: ["wish-3"], chord: true },
      ),
      shot(13400, "3 stars.", (_, __, played) => ({ lit: litStars(played) }), {
        lit: 3,
      }),
      shot(
        14600,
        "A swim ring to keep.",
        (_, __, played) => ({ gift: giftShown(played) }),
        { gift: true },
      ),
    ],
  },
  {
    id: "a-guest-stays",
    taps: [
      begins(2300, "guest:1", FIRST_GUEST, undefined, GUEST_ROOM),
      placed(5500, "tile=bed", "big", [GUEST_ROOM, WITH_A_BED], 0, {
        granted: [true, false, false],
        stars: 1,
      }),
      placed(7600, "tile=roundRug", "rug", [WITH_A_BED, WITH_A_RUG], 1, {
        granted: [true, true, false],
        stars: 2,
      }),
      placed(
        9700,
        "tile=squareWindow",
        "window",
        [WITH_A_RUG, WITH_A_WINDOW],
        2,
        { granted: [true, true, true], stars: 3 },
      ),
      tap(
        11700,
        "done",
        {
          kind: "judged",
          visit: FIRST_GUEST,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: FIRST_GUEST.gift, isNew: true },
        },
        FIRST_GUEST_STAYS,
        FIRST_GUEST_STAYS,
      ),
    ],
    shots: [
      shot(
        4400,
        "First guest: 3 wishes for the guest room.",
        (frame, _, played) => ({
          room: frame.decor,
          cut: frame.look.cut,
          card: risen(played),
        }),
        { room: GUEST_ROOM, cut: "curly", card: true },
      ),
      shot(
        6400,
        "A bed. 1 wish.",
        (_, __, played) => ({ bells: rung(played) }),
        { bells: ["wish-1"] },
      ),
      shot(8600, "A rug. 2.", (_, __, played) => ({ bells: rung(played) }), {
        bells: ["wish-2"],
      }),
      shot(
        10900,
        "A window. All 3.",
        (_, __, played) => ({
          bells: rung(played),
          chord: sounded(played).includes("perfect"),
        }),
        { bells: ["wish-3"], chord: true },
      ),
      shot(
        14600,
        "3 stars, and a flower rug off the loom.",
        (_, __, played) => ({
          lit: litStars(played),
          loom: sounded(played).includes("loom"),
          gift: giftShown(played),
        }),
        // The design's mock shows the gift on the card as the loom clacks,
        // as the sketch's count() does; its decision 35 has the gift show
        // 620 after the clack, 40 after this frame.
        { lit: 3, loom: true, gift: false },
      ),
    ],
  },
  {
    id: "liana-weaves-a-gift",
    taps: [
      tap(
        300,
        "done",
        {
          kind: "judged",
          visit: FIRST_GUEST,
          judged: { granted: [true, true, true], stars: 3 },
          gift: { gift: FIRST_GUEST.gift, isNew: true },
        },
        FIRST_GUEST_STAYS,
        FIRST_GUEST_STAYS,
      ),
    ],
    shots: [
      shot(
        2100,
        "Done. The stars are counted.",
        (_, __, played) => ({
          lit: litStars(played),
          gift: giftShown(played),
        }),
        { lit: 2, gift: false },
      ),
      shot(
        3700,
        "The loom clacks. A flower rug, from Liana.",
        (_, __, played) => ({
          loom: sounded(played).includes("loom"),
          gift: giftShown(played),
        }),
        { loom: true, gift: true },
      ),
    ],
  },
];

/** The look the rooms' storyboards stand the fuzzball in, the design's SUNNY. */
const SUNNY: ShortLook = {
  cut: "curly",
  dye: "coral",
  charge: 1,
  hat: "sunHat",
  glasses: "shades",
};

/** The look the "paint-and-dye" storyboard stands the fuzzball in, the design's SNOWY. */
const SNOWY: ShortLook = {
  cut: "topknot",
  dye: "violet",
  charge: 1,
  hat: "beanie",
  neck: "scarf",
  clingers: ["star"],
  backdrop: "snow",
};

/** The look the "decorating-a-room" storyboard stands the fuzzball in. */
const TEAL_CURLS: ShortLook = { cut: "curly", dye: "teal", charge: 1 };

/** The parlor as a game finds it. */
const PARLOR: ShortDecor = ROOMS.parlor.decor;

/** The bedroom as a game finds it. */
const BEDROOM: ShortDecor = ROOMS.bedroom.decor;

/** Returns a tap of a storyboard's script in a room, from the room as it showed to the room as the tap left it, written short, the fuzzball standing in it in a look written short. */
function tapInRoom(
  atMs: number,
  script: string,
  change: Change,
  was: ShortDecor,
  is: ShortDecor,
  look: ShortLook,
): Tap {
  return { atMs, script, change, stage: tapIn(was, is, look) };
}

/** Returns a tap of a storyboard's script in a room that opens another spot's shelf, the room left as it was. */
function shelfInRoom(
  atMs: number,
  script: string,
  part: SpotId,
  decor: ShortDecor,
  look: ShortLook,
): Tap {
  return tapInRoom(atMs, script, { kind: "shelf", part }, decor, decor, look);
}

/** Returns Dress up's tap of a storyboard's script: the fuzzball, in a look written short, gone from a room to the dressing room, the room its backdrop. */
function dressUp(
  atMs: number,
  room: RoomId,
  decor: ShortDecor,
  look: ShortLook,
): Tap {
  return {
    atMs,
    script: "dress",
    change: { kind: "dressedUp", room, was: lookOf(look).backdrop },
    stage: dressedUpIn(room, decor, look),
  };
}

/** Returns a change of a room that puts a thing in a spot, swaps it or takes it out, granting no wish. */
function furnished(
  room: RoomId,
  spot: SpotId,
  was: Placed | undefined,
  is: Placed | undefined,
): Change {
  return {
    kind: "place",
    room,
    spot,
    was,
    is,
    wishes: NO_WISHES,
  };
}

/** Returns a change of a room that gives a spot's thing a dye, granting no wish. */
function tinted(room: RoomId, spot: SpotId, was: DyeId, is: DyeId): Change {
  return { kind: "tint", room, spot, was, is, wishes: NO_WISHES };
}

/** Returns a change of the parlor whose spot's thing answers a tap, switching its lamp on or off where lit says. */
function answeredIn(spot: SpotId, thing: RoomThingId, lit?: boolean): Change {
  return {
    kind: "answer",
    room: "parlor",
    spot,
    thing,
    answer: answerOf(thing),
    lit,
  };
}

/** The parlor with a bookshelf where its sofa was. */
const SHELVED: ShortDecor = { ...PARLOR, big: "bookshelf" };

/** The parlor with nothing where its sofa was. */
const { big: _bookshelf, ...BARE_BIG } = SHELVED;

/** The bedroom with striped walls. */
const STRIPED: ShortDecor = { ...BEDROOM, walls: "stripes" };

/** The bedroom with its stripes dyed pink. */
const PINK: ShortDecor = { ...STRIPED, walls: { id: "stripes", dye: "pink" } };

/** The bedroom with a checked floor. */
const CHECKED: ShortDecor = { ...PINK, floor: "checkers" };

/** The bedroom with its bed dyed coral. */
const CORAL_BED: ShortDecor = { ...CHECKED, big: { id: "bed", dye: "coral" } };

/** The guest room with starry walls. */
const STARRY: ShortDecor = { ...GUEST_ROOM, walls: "starsWall" };

/** The guest room with a carpet. */
const CARPETED: ShortDecor = { ...STARRY, floor: "carpet" };

/** The guest room with its carpet dyed blue. */
const BLUE_CARPET: ShortDecor = {
  ...CARPETED,
  floor: { id: "carpet", dye: "blue" },
};

/** The guest room with a starry rug. */
const STAR_RUG: ShortDecor = { ...BLUE_CARPET, rug: "starRug" };

/** The guest room with a moon window. */
const MOON_WINDOW: ShortDecor = { ...STAR_RUG, window: "moonWindow" };

/** The guest room with a star map on the wall. */
const STAR_MAP: ShortDecor = { ...MOON_WINDOW, hanging: "starMap" };

/** The guest room with a bed. */
const BED: ShortDecor = { ...STAR_MAP, big: "bed" };

/** The guest room with a floor lamp. */
const FLOOR_LAMP: ShortDecor = { ...BED, corner: "floorLamp" };

/** The guest room with every spot filled, a star mobile the last. */
const STAR_MOBILE: ShortDecor = { ...FLOOR_LAMP, above: "starMobile" };

/** The look as it stands in the guest room in the dressing room. */
const IN_GUEST_ROOM: ShortLook = { ...TEAL_CURLS, backdrop: "room:guestRoom" };

/** The look in the guest room in a nightcap. */
const NIGHTCAP: ShortLook = { ...IN_GUEST_ROOM, hat: "nightcap" };

/** The look as it stands in the loom room in the dressing room. */
const IN_LOOM_ROOM: ShortLook = { ...SUNNY, backdrop: "room:loomRoom" };

/** The look in the loom room in a crown. */
const CROWNED: ShortLook = { ...IN_LOOM_ROOM, hat: "crown" };

/** The parlor with its hanging lamp lit. */
const LAMP_LIT: ShortDecor = { ...PARLOR, above: { id: "pendant", lit: true } };

/** The parlor with both its lamps lit. */
const LAMPS_LIT: ShortDecor = {
  ...LAMP_LIT,
  corner: { id: "floorLamp", lit: true },
};

/** The parlor with its hanging lamp gone dark, its floor lamp still lit. */
const LAMP_DARK: ShortDecor = { ...LAMPS_LIT, above: "pendant" };

/** The "a-room-answers" storyboard's tap that lights its hanging lamp. */
const HANGING_LAMP_ON = tapInRoom(
  200,
  "spot:above",
  answeredIn("above", "pendant", true),
  PARLOR,
  LAMP_LIT,
  SUNNY,
);

/** The "a-room-answers" storyboard's tap that lights its floor lamp too. */
const FLOOR_LAMP_ON = tapInRoom(
  1700,
  "spot:corner",
  answeredIn("corner", "floorLamp", true),
  LAMP_LIT,
  LAMPS_LIT,
  SUNNY,
);

/** The "a-room-answers" storyboard's tap that puts its hanging lamp out. */
const HANGING_LAMP_OFF = tapInRoom(
  6600,
  "spot:above",
  answeredIn("above", "pendant", false),
  LAMPS_LIT,
  LAMP_DARK,
  SUNNY,
);

/** The storyboards of the rooms, each tap and frame as the design's script has it, from its first tap: a frame before it shows the room as a game finds it, which no moment plays. */
const ROOM_STORYBOARDS: readonly Story[] = [
  {
    id: "furniture-lands",
    taps: [
      tapInRoom(
        200,
        "tile=bookshelf",
        furnished("parlor", "big", { id: "sofa" }, { id: "bookshelf" }),
        PARLOR,
        SHELVED,
        SUNNY,
      ),
      tapInRoom(
        1700,
        "tile=none",
        furnished("parlor", "big", { id: "bookshelf" }, undefined),
        SHELVED,
        BARE_BIG,
        SUNNY,
      ),
    ],
    shots: [
      shot(
        250,
        "Tap the bookshelf. Its tile dips.",
        (frame) => ({
          big: frame.decor?.big?.id,
          shown: frame.spots.big.fade < 1,
        }),
        { big: "bookshelf", shown: false },
      ),
      shot(
        400,
        "It drops in where the sofa was.",
        (frame) => ({
          shown: frame.spots.big.fade < 1,
          above: frame.spots.big.y < 0,
        }),
        { shown: true, above: true },
      ),
      shot(
        500,
        "It lands and squashes. The fuzzball feels the bump.",
        (frame) => ({
          squashed: frame.spots.big.scale < 1,
          bumped: frame.body.y < 0,
        }),
        { squashed: true, bumped: true },
      ),
      shot(
        1300,
        "Settled.",
        (frame) => ({ over: frame.over, big: frame.decor?.big?.id }),
        { over: true, big: "bookshelf" },
      ),
      shot(
        1900,
        "Tap Nothing and the spot is bare.",
        (frame) => ({ over: frame.over, big: frame.decor?.big }),
        { over: true, big: undefined },
      ),
    ],
  },
  {
    id: "paint-and-dye",
    taps: [
      tapInRoom(
        200,
        "tile=stripes",
        furnished("bedroom", "walls", { id: "starsWall" }, { id: "stripes" }),
        BEDROOM,
        STRIPED,
        SNOWY,
      ),
      tapInRoom(
        1300,
        "swatch:pink",
        tinted("bedroom", "walls", "teal", "pink"),
        STRIPED,
        PINK,
        SNOWY,
      ),
      shelfInRoom(2300, "part:floor", "floor", PINK, SNOWY),
      tapInRoom(
        2800,
        "tile=checkers",
        furnished(
          "bedroom",
          "floor",
          { id: "carpet", dye: "blue" },
          { id: "checkers" },
        ),
        PINK,
        CHECKED,
        SNOWY,
      ),
      shelfInRoom(3900, "tab:big", "big", CHECKED, SNOWY),
      tapInRoom(
        4400,
        "swatch:coral",
        tinted("bedroom", "big", "violet", "coral"),
        CHECKED,
        CORAL_BED,
        SNOWY,
      ),
    ],
    shots: [
      shot(
        330,
        "Tap striped walls. They wash in.",
        (frame) => ({
          walls: frame.decor?.walls.id,
          washing: frame.spots.walls.fade > 0,
        }),
        { walls: "stripes", washing: true },
      ),
      shot(
        1200,
        "Stripes come in teal.",
        (frame) => ({ over: frame.over, walls: frame.decor?.walls }),
        { over: true, walls: { id: "stripes" } },
      ),
      shot(
        1900,
        "Tap a color. The same 12 dye everything.",
        (frame) => ({ over: frame.over, walls: frame.decor?.walls }),
        { over: true, walls: { id: "stripes", dye: "pink" } },
      ),
      shot(
        3500,
        "The floor has a shelf of its own.",
        (frame) => ({
          floor: frame.decor?.floor,
          fade: frame.spots.floor.fade,
        }),
        { floor: { id: "checkers" }, fade: 0 },
      ),
      shot(
        5000,
        "The bed takes a color too.",
        (frame) => ({ over: frame.over, big: frame.decor?.big }),
        { over: true, big: { id: "bed", dye: "coral" } },
      ),
    ],
  },
  {
    id: "dress-up-in-a-room",
    taps: [
      dressUp(300, "loomRoom", ROOMS.loomRoom.decor, SUNNY),
      tap(1300, "tile=crown", hat("sunHat", "crown"), IN_LOOM_ROOM, CROWNED),
      tap(2700, "tab:scene", { kind: "shelf", part: "seat" }, CROWNED, CROWNED),
      tap(
        3100,
        "part:backdrop",
        { kind: "shelf", part: "backdrop" },
        CROWNED,
        CROWNED,
      ),
      tap(
        3700,
        "tile=room:bedroom",
        {
          kind: "backdrop",
          was: "room:loomRoom",
          is: "room:bedroom",
          wishes: NO_WISHES,
        },
        CROWNED,
        { ...CROWNED, backdrop: "room:bedroom" },
      ),
    ],
    shots: [
      shot(
        800,
        "Tap Dress up. The room is now the backdrop.",
        (frame) => ({
          over: frame.over,
          backdrop: frame.look.backdrop,
          inRoom: frame.decor !== undefined,
        }),
        { over: true, backdrop: "room:loomRoom", inRoom: false },
      ),
      shot(
        2300,
        "Dress as you would anywhere.",
        (frame) => ({ hat: frame.look.hat?.id }),
        { hat: "crown" },
      ),
      shot(
        3500,
        "Every room is on the Backdrop shelf.",
        (frame) => ({ over: frame.over, backdrop: frame.look.backdrop }),
        { over: true, backdrop: "room:loomRoom" },
      ),
      shot(
        4300,
        "Tap one to move there.",
        (frame) => ({ over: frame.over, backdrop: frame.look.backdrop }),
        { over: true, backdrop: "room:bedroom" },
      ),
    ],
  },
  {
    id: "decorating-a-room",
    taps: [
      tapInRoom(
        400,
        "tile=starsWall",
        furnished("guestRoom", "walls", { id: "paint" }, { id: "starsWall" }),
        GUEST_ROOM,
        STARRY,
        TEAL_CURLS,
      ),
      shelfInRoom(1300, "part:floor", "floor", STARRY, TEAL_CURLS),
      tapInRoom(
        1700,
        "tile=carpet",
        furnished("guestRoom", "floor", { id: "boards" }, { id: "carpet" }),
        STARRY,
        CARPETED,
        TEAL_CURLS,
      ),
      tapInRoom(
        2600,
        "swatch:blue",
        tinted("guestRoom", "floor", "coral", "blue"),
        CARPETED,
        BLUE_CARPET,
        TEAL_CURLS,
      ),
      shelfInRoom(3400, "tab:rug", "rug", BLUE_CARPET, TEAL_CURLS),
      tapInRoom(
        3800,
        "tile=starRug",
        furnished("guestRoom", "rug", undefined, { id: "starRug" }),
        BLUE_CARPET,
        STAR_RUG,
        TEAL_CURLS,
      ),
      shelfInRoom(4800, "tab:window", "window", STAR_RUG, TEAL_CURLS),
      tapInRoom(
        5200,
        "tile=moonWindow",
        furnished("guestRoom", "window", undefined, { id: "moonWindow" }),
        STAR_RUG,
        MOON_WINDOW,
        TEAL_CURLS,
      ),
      shelfInRoom(6200, "tab:hanging", "hanging", MOON_WINDOW, TEAL_CURLS),
      tapInRoom(
        6600,
        "tile=starMap",
        furnished("guestRoom", "hanging", undefined, { id: "starMap" }),
        MOON_WINDOW,
        STAR_MAP,
        TEAL_CURLS,
      ),
      shelfInRoom(7600, "tab:big", "big", STAR_MAP, TEAL_CURLS),
      tapInRoom(
        8000,
        "tile=bed",
        furnished("guestRoom", "big", undefined, { id: "bed" }),
        STAR_MAP,
        BED,
        TEAL_CURLS,
      ),
      shelfInRoom(9000, "tab:corner", "corner", BED, TEAL_CURLS),
      tapInRoom(
        9400,
        "tile=floorLamp",
        furnished("guestRoom", "corner", undefined, { id: "floorLamp" }),
        BED,
        FLOOR_LAMP,
        TEAL_CURLS,
      ),
      shelfInRoom(10400, "tab:above", "above", FLOOR_LAMP, TEAL_CURLS),
      tapInRoom(
        10800,
        "tile=starMobile",
        furnished("guestRoom", "above", undefined, { id: "starMobile" }),
        FLOOR_LAMP,
        STAR_MOBILE,
        TEAL_CURLS,
      ),
      dressUp(12200, "guestRoom", STAR_MOBILE, TEAL_CURLS),
      tap(
        13100,
        "tile=nightcap",
        hat(undefined, "nightcap"),
        IN_GUEST_ROOM,
        NIGHTCAP,
      ),
      tap(14600, "picture", { kind: "picture" }, NIGHTCAP, NIGHTCAP),
    ],
    shots: [
      shot(
        3200,
        "Walls and a floor.",
        (frame) => ({
          over: frame.over,
          walls: frame.decor?.walls,
          floor: frame.decor?.floor,
        }),
        {
          over: true,
          walls: { id: "starsWall" },
          floor: { id: "carpet", dye: "blue" },
        },
      ),
      shot(
        5900,
        "A rug and a window.",
        (frame) => ({
          rug: frame.decor?.rug?.id,
          window: frame.decor?.window?.id,
        }),
        { rug: "starRug", window: "moonWindow" },
      ),
      shot(
        8800,
        "Something on the wall, and a bed.",
        (frame) => ({
          hanging: frame.decor?.hanging?.id,
          big: frame.decor?.big?.id,
        }),
        { hanging: "starMap", big: "bed" },
      ),
      shot(
        11800,
        "A lamp, a mobile. Every spot filled.",
        (frame) => ({
          over: frame.over,
          spots: Object.keys(frame.decor ?? {}).length,
        }),
        { over: true, spots: SPOT_IDS.length },
      ),
      shot(
        15700,
        "Dress up in it, and take a picture.",
        (frame, effects) => ({
          over: frame.over,
          backdrop: frame.look.backdrop,
          hat: frame.look.hat?.id,
          flash: effects.flash,
        }),
        {
          over: true,
          backdrop: "room:guestRoom",
          hat: "nightcap",
          flash: 0,
        },
      ),
    ],
  },
  {
    id: "a-room-answers",
    taps: [
      HANGING_LAMP_ON,
      FLOOR_LAMP_ON,
      tapInRoom(
        3000,
        "spot:big",
        answeredIn("big", "sofa"),
        LAMPS_LIT,
        LAMPS_LIT,
        SUNNY,
      ),
      tapInRoom(
        4000,
        "spot:hanging",
        answeredIn("hanging", "portrait"),
        LAMPS_LIT,
        LAMPS_LIT,
        SUNNY,
      ),
      tapInRoom(
        5400,
        "spot:window",
        answeredIn("window", "squareWindow"),
        LAMPS_LIT,
        LAMPS_LIT,
        SUNNY,
      ),
      HANGING_LAMP_OFF,
    ],
    // The lit frames read the room the tap leaves, which the stage gives and
    // no moment plays; that the moment switches each lamp is held by its
    // light effect, below.
    shots: [
      shot(
        420,
        "Tap the hanging lamp. It swings, and its light comes on.",
        (frame) => ({
          swinging: frame.spots.above.turn > 0,
          lit: frame.decor?.above?.lit,
        }),
        { swinging: true, lit: true },
      ),
      shot(
        1950,
        "The floor lamp lights too. A light stays on.",
        (frame) => ({
          above: frame.decor?.above?.lit,
          corner: frame.decor?.corner?.lit,
        }),
        { above: true, corner: true },
      ),
      shot(
        3090,
        "The sofa bounces.",
        (frame) => ({ bouncing: frame.spots.big.squash < 1 }),
        { bouncing: true },
      ),
      shot(
        4250,
        "The portrait tips, then rights itself.",
        (frame) => ({ tipped: frame.spots.hanging.turn !== 0 }),
        { tipped: true },
      ),
      shot(
        7300,
        "Tap a lamp again and it goes dark.",
        (frame) => ({
          above: frame.decor?.above?.lit,
          corner: frame.decor?.corner?.lit,
        }),
        { above: undefined, corner: true },
      ),
    ],
  },
];

/** Every storyboard, the dressing room's and the rooms'. */
const ALL_STORYBOARDS: readonly Story[] = [...STORYBOARDS, ...ROOM_STORYBOARDS];

/** Returns the last of a storyboard's taps by a time, or throws where it has none. */
function lastTap(story: Story, atMs: number): Tap {
  const last = story.taps.filter((each) => each.atMs <= atMs).at(-1);
  if (last === undefined) {
    throw new RangeError(`${story.id} has no tap by ${String(atMs)}.`);
  }
  return last;
}

/** Returns the frame and the effects the moment of the last tap before a time shows then, and the moment playing. */
function showing(
  story: Story,
  atMs: number,
): [MomentFrame, EffectsFrame, Played] {
  const last = lastTap(story, atMs);
  const moment: Moment = momentOf(last.change, last.stage, FEEL, "full");
  const ms = atMs - last.atMs;
  return [
    sampleAt(moment, ms, frameFor()),
    sampleEffects(moment, ms, FEEL, effectsFor()),
    { moment, ms },
  ];
}

describe.each(ALL_STORYBOARDS)("the storyboard $id", (story) => {
  const script = scriptOf(story.id);

  it.each(story.taps)(
    "is drawn from its script's tap at $atMs, $script",
    (each) => {
      expect(script).toContain(written(each));
    },
  );

  it.each(story.shots)(
    "is drawn from its script's frame at $atMs",
    ({ atMs, caption }) => {
      expect(script).toContain(`[${String(atMs)}, "${caption}"]`);
    },
  );

  it.each(story.shots)(
    "plays the moment of its script's last tap before its frame at $atMs",
    ({ atMs }) => {
      expect(
        scriptTaps(script)
          .filter((each) => each.atMs <= atMs)
          .at(-1)?.written,
      ).toBe(written(lastTap(story, atMs)));
    },
  );

  it.each(story.shots)(
    "shows its frame at $atMs: $caption",
    ({ atMs, reads, shows }) => {
      expect(reads(...showing(story, atMs))).toEqual(shows);
    },
  );
});

describe("the lamps of the storyboard a-room-answers", () => {
  it.each([
    { tap: HANGING_LAMP_ON, spot: "above", on: true },
    { tap: FLOOR_LAMP_ON, spot: "corner", on: true },
    { tap: HANGING_LAMP_OFF, spot: "above", on: false },
  ] as const)(
    "switches the lamp in $spot as its tap lands, on: $on",
    ({ tap: { change, stage }, spot, on }) => {
      expect(momentOf(change, stage, FEEL, "full").effects).toContainEqual({
        kind: "light",
        atMs: 0,
        spot,
        on,
      });
    },
  );
});

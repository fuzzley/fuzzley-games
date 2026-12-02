import { itemAt } from "@fz/core/records";
import type { ThingId } from "../../rules/catalog/wardrobe";
import type { Change } from "../../rules/game/change";
import type { Worn } from "../../rules/look/look";
import { designPart } from "../../testing/design_files";
import { type ShortLook, type ShortWorn, lookOf } from "../../testing/looks";
import { NO_WISHES, type TapMore, tapOn } from "../../testing/taps";
import { BEACH_DAY, FIRST_GUEST } from "../../testing/visits";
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

/** Describes a storyboard of the dressing room: its file's name, the taps of its script whose moments its frames show, and its frames. */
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

/** Returns the sounds a moment has played by a while into it, in order. */
function sounded({ moment, ms }: Played): readonly string[] {
  return moment.cues
    .filter((cue) => cue.kind === "play" && cue.atMs <= ms)
    .map((cue) => cue.sound);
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
          gift: BEACH_DAY.gift,
        },
        BEACH_DONE,
        BEACH_DONE,
      ),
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
          gift: FIRST_GUEST.gift,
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

describe.each(STORYBOARDS)("the storyboard $id", (story) => {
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

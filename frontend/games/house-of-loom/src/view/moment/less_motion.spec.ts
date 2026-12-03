import { itemAt } from "@fz/core/records";
import { NO_TURN } from "@fz/dress-up/rules/wishes";
import type { Change } from "../../rules/game/change";
import { lookOf } from "../../testing/looks";
import { tapOn } from "../../testing/taps";
import { FEEL } from "./feel";
import { lessMomentOf } from "./less_motion";
import type { Moment } from "./moment";
import { frameFor, sampleAt } from "./sample";

/** A wish ticked by a change. */
const A_WISH_TICKED = { ticked: [1], unticked: [], minded: false } as const;

/** A beanie put on a plain fuzzball, tapped on its tile. */
const BEANIE_ON = {
  kind: "wear",
  slot: "hat",
  was: undefined,
  is: { id: "beanie" },
  wishes: NO_TURN,
} as const;

/** The stage as a beanie is put on a plain fuzzball. */
const BEANIE_STAGE = tapOn({}, { hat: "beanie" }, { tile: [-150, 400] });

/** A daisy stuck in the fur. */
const DAISY_ON = {
  kind: "cling",
  clingers: [itemAt(lookOf({ clingers: ["daisy"] }).clingers, 0)],
  on: true,
  wishes: NO_TURN,
} as const;

/** Returns the sounds a moment plays, in order. */
function soundsOf(moment: Moment): readonly string[] {
  return moment.cues.map((cue) => `${cue.kind} ${cue.sound}@${cue.atMs}`);
}

describe("lessMomentOf", () => {
  it("puts a thing on at once rather than flying it", () => {
    const moment = lessMomentOf(BEANIE_ON, BEANIE_STAGE, FEEL);

    expect([sampleAt(moment, 0, frameFor()).look.hat, moment.flying]).toEqual([
      { id: "beanie" },
      [],
    ]);
  });

  it("sounds the slot's note as the thing appears", () => {
    expect(soundsOf(lessMomentOf(BEANIE_ON, BEANIE_STAGE, FEEL))).toEqual([
      "play hat-on@0",
    ]);
  });

  it("blinks as the thing appears, then is happy where it grants a wish", () => {
    const moment = lessMomentOf(
      { ...BEANIE_ON, wishes: A_WISH_TICKED },
      BEANIE_STAGE,
      FEEL,
    );

    expect(moment.faces.map((face) => face.face)).toEqual([
      "blink",
      "happy",
      "rest",
    ]);
  });

  it("takes a thing off at once, its note falling", () => {
    const moment = lessMomentOf(
      { ...BEANIE_ON, was: { id: "beanie" }, is: undefined },
      tapOn({ hat: "beanie" }, {}),
      FEEL,
    );

    expect([moment.untilMs, soundsOf(moment)]).toEqual([0, ["play hat-off@0"]]);
  });

  it("sounds nothing where a slot held nothing and holds nothing", () => {
    const moment = lessMomentOf(
      { ...BEANIE_ON, is: undefined },
      tapOn({}, {}),
      FEEL,
    );

    expect(moment.cues).toEqual([]);
  });

  it("sticks a clinger in at once, sounding, rather than flying it", () => {
    const moment = lessMomentOf(
      DAISY_ON,
      tapOn({}, { clingers: ["daisy"] }, { tile: [-150, 400] }),
      FEEL,
    );

    expect([moment.flying, soundsOf(moment)]).toEqual([[], ["play cling@0"]]);
  });

  it("takes a clinger off at once, sounding", () => {
    const moment = lessMomentOf(
      { ...DAISY_ON, on: false },
      tapOn({ clingers: ["daisy"] }, {}),
      FEEL,
    );

    expect(soundsOf(moment)).toEqual(["play cling-off@0"]);
  });

  it("takes every clinger of a kind off at once, sounding once, as the sketch's tile() does", () => {
    const daisies = lookOf({ clingers: ["daisy", "daisy"] }).clingers;
    const moment = lessMomentOf(
      {
        ...DAISY_ON,
        clingers: [itemAt(daisies, 0), itemAt(daisies, 1)],
        on: false,
      },
      tapOn({ clingers: ["daisy", "daisy"] }, {}),
      FEEL,
    );

    expect(soundsOf(moment)).toEqual(["play cling-off@0"]);
  });

  it("shakes the clingers off at once, each sounding as in Full motion", () => {
    const moment = lessMomentOf(
      {
        kind: "shake",
        clingers: lookOf({ clingers: ["star", "daisy"] }).clingers,
        wishes: NO_TURN,
      },
      tapOn({ clingers: ["star", "daisy"] }, {}),
      FEEL,
    );

    expect([
      sampleAt(moment, 0, frameFor()).look.clingers,
      soundsOf(moment),
    ]).toEqual([[], ["play cling-off@90", "play cling-off@160"]]);
  });

  it.each([
    [
      {
        kind: "dye",
        part: "fur",
        was: "blue",
        is: "gold",
        wishes: NO_TURN,
      },
      "dye",
    ],
    [
      {
        kind: "pattern",
        was: "plain",
        is: "stripes",
        wishes: NO_TURN,
      },
      "pattern",
    ],
    [{ kind: "cut", was: "round", is: "spiky", wishes: NO_TURN }, "cut"],
  ] as const)("changes the fur at once: %o sounds %s", (change, sound) => {
    const moment = lessMomentOf(change, tapOn({}, {}), FEEL);

    expect([moment.untilMs, soundsOf(moment)]).toEqual([
      0,
      [`play ${sound}@0`],
    ]);
  });

  it("steps the fur's charge at once, sounding its new level", () => {
    const moment = lessMomentOf(
      { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
      tapOn({ charge: 1 }, { charge: 2 }),
      FEEL,
    );

    expect([sampleAt(moment, 0, frameFor()).charge, soundsOf(moment)]).toEqual([
      2,
      ["play charge-2@0"],
    ]);
  });

  it("brings the fur to the level a hold reached at once as the finger lifts", () => {
    const moment = lessMomentOf(
      { kind: "charge", was: 1, is: 2, wishes: NO_TURN },
      tapOn({ charge: 1 }, { charge: 2 }, { held: 1.8 }),
      FEEL,
    );

    expect([sampleAt(moment, 0, frameFor()).charge, soundsOf(moment)]).toEqual([
      2,
      ["stop charging@0", "play charge-2@0"],
    ]);
  });

  it("still charges the fur while a finger is held on it", () => {
    const moment = lessMomentOf(
      { kind: "hold", from: 1 },
      tapOn({ charge: 1 }, { charge: 1 }),
      FEEL,
    );

    expect(sampleAt(moment, FEEL.holdALevelMs, frameFor()).charge).toBe(2);
  });

  it("cuts the charging sound short as a finger lets go at the charge it had", () => {
    const moment = lessMomentOf(
      { kind: "letGo" },
      tapOn({ charge: 1 }, { charge: 1 }, { held: 1.3 }),
      FEEL,
    );

    expect([sampleAt(moment, 0, frameFor()).charge, soundsOf(moment)]).toEqual([
      1,
      ["stop charging@0"],
    ]);
  });

  it("keeps only a hop's happy face, sounding as a hop would land", () => {
    const moment = lessMomentOf({ kind: "hop" }, tapOn({}, {}), FEEL);

    expect([moment.body, moment.faces, soundsOf(moment)]).toEqual([
      {},
      [
        { atMs: 0, face: "happy" },
        { atMs: FEEL.hopMs, face: "rest" },
      ],
      [`play hop@${String(FEEL.hopMs)}`],
    ]);
  });

  it.each([
    { why: "locked" },
    { why: "kept", kept: "fur" },
    { why: "clingersFull" },
  ] as const)(
    "keeps only the shut eyes of a tap refused as $why, sounding a miss",
    (refusal) => {
      const moment = lessMomentOf(
        { kind: "refused", refusal },
        tapOn({}, {}),
        FEEL,
      );

      expect([moment.body, moment.faces, soundsOf(moment)]).toEqual([
        {},
        [
          { atMs: 0, face: "blink" },
          { atMs: FEEL.refusalBlinkMs, face: "rest" },
        ],
        ["play miss@0"],
      ]);
    },
  );

  it("sounds only a miss as the album is full", () => {
    const moment = lessMomentOf(
      { kind: "refused", refusal: { why: "albumFull" } },
      tapOn({}, {}),
      FEEL,
    );

    expect([moment.faces, soundsOf(moment)]).toEqual([[], ["play miss@0"]]);
  });

  it("takes a picture with no flash, happy, its shutter and print sounding", () => {
    const moment = lessMomentOf({ kind: "picture" }, tapOn({}, {}), FEEL);

    expect([moment.effects, moment.faces, soundsOf(moment)]).toEqual([
      [],
      [
        { atMs: 0, face: "happy" },
        { atMs: FEEL.pictureHappyMs, face: "rest" },
      ],
      ["play shutter@0", `play print@${FEEL.flashMs}`],
    ]);
  });

  it.each([
    ["surprise", ["play surprise@0"]],
    ["restart", ["play restart@0"]],
    ["undo", ["play undo@0"]],
    ["album", ["play button@0"]],
  ] as const)(
    "changes a whole look at once for %s, sounding as its way does",
    (how, sounds) => {
      const stage = tapOn({ hat: "beanie" }, { hat: "crown" });
      const moment = lessMomentOf(
        {
          kind: "look",
          how,
          was: stage.was.look,
          is: stage.is.look,
          wishes: NO_TURN,
        },
        stage,
        FEEL,
      );

      expect([moment.untilMs, soundsOf(moment)]).toEqual([0, sounds]);
    },
  );

  it.each([
    [
      { kind: "backdrop", was: "plain", is: "party", wishes: NO_TURN },
      "backdrop",
    ],
    [{ kind: "kept" }, "save"],
    [{ kind: "deleted" }, "delete"],
    [{ kind: "shelf", part: "glasses" }, "tab"],
  ] as const)("shows %o at once, sounding %s", (change, sound) => {
    expect(soundsOf(lessMomentOf(change, tapOn({}, {}), FEEL))).toEqual([
      `play ${sound}@0`,
    ]);
  });

  it("shows at once, sounding nothing, the player back from a house card never shown", () => {
    const moment = lessMomentOf({ kind: "unshown" }, tapOn({}, {}), FEEL);

    expect([moment.untilMs, moment.cues]).toEqual([0, []]);
  });

  it("shows at once, sounding nothing, Liana's welcome closed with no choice", () => {
    const moment = lessMomentOf({ kind: "welcomed" }, tapOn({}, {}), FEEL);

    expect([moment.untilMs, moment.cues]).toEqual([0, []]);
  });

  it("shows at once, sounding nothing, a move that leaves the stage as it stood", () => {
    const moment = lessMomentOf(
      {
        kind: "moved",
        from: { kind: "dressingRoom", part: "hat" },
        to: { kind: "frontDoor" },
      },
      tapOn({}, {}),
      FEEL,
    );

    expect([moment.untilMs, moment.cues]).toEqual([0, []]);
  });

  it.each([
    [
      "the house card opened",
      "house",
      { kind: "dressingRoom", part: "hat" },
      { kind: "houseCard", over: { kind: "dressingRoom", part: "hat" } },
    ],
    [
      "a room gone into",
      "door",
      { kind: "houseCard" },
      { kind: "room", room: "bath", part: "big" },
    ],
    [
      "the house card closed",
      "button",
      { kind: "houseCard" },
      { kind: "dressingRoom", part: "hat" },
    ],
  ] as const)("shows %s at once, sounding %s", (_, sound, from, to) => {
    const moment = lessMomentOf(
      { kind: "moved", from, to },
      tapOn({}, {}),
      FEEL,
    );

    expect([moment.untilMs, soundsOf(moment)]).toEqual([
      0,
      [`play ${sound}@0`],
    ]);
  });

  it("spawns no fluff, flash, crackle or flicker for any change", () => {
    const stage = tapOn({ hat: "beanie" }, { hat: "crown" });
    const changes: readonly Change[] = [
      BEANIE_ON,
      DAISY_ON,
      { kind: "cut", was: "round", is: "spiky", wishes: NO_TURN },
      { kind: "charge", was: 2, is: 3, wishes: NO_TURN },
      { kind: "hold", from: 1 },
      { kind: "picture" },
      {
        kind: "look",
        how: "surprise",
        was: stage.was.look,
        is: stage.is.look,
        wishes: NO_TURN,
      },
    ];

    expect(
      changes.flatMap((change) => lessMomentOf(change, stage, FEEL).effects),
    ).toEqual([]);
  });
});

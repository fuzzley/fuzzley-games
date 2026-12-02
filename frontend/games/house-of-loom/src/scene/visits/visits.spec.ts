import { ROOMS } from "../../rules/catalog/rooms";
import type { Decor } from "../../rules/house/decor";
import type { Look } from "../../rules/look/look";
import type { Visit } from "../../rules/visits/visit";
import { imagesShown } from "../../testing/images_shown";
import { type ShortLook, lookOf } from "../../testing/looks";
import { decorOf } from "../../testing/rooms";
import {
  type Stage,
  lookOn,
  playTo,
  roomOn,
  startStage,
} from "../../testing/scene_shell";
import { tapIn, tapOn } from "../../testing/taps";
import { BEACH_DAY, FIRST_GUEST, GAME_DAY } from "../../testing/visits";
import { FEEL } from "../../view/moment/feel";
import type { Moment } from "../../view/moment/moment";
import { momentOf } from "../../view/moment/moment_of";
import type { Judging } from "../../view/moment/visits/done";
import { IN_ROOM, ON_STAGE } from "../../view/stage/stage_layout";
import type { OnStage } from "../../view/stage/stage_view";

/** The guest before the first, done in the Guest room in its goggles. */
const GUEST_BEFORE: ShortLook = {
  cut: "round",
  dye: "gold",
  glasses: "goggles",
};

/** The Guest room as the guest before left it, a thing in every spot, its lamps lit. */
const DONE_ROOM = decorOf({
  walls: "stripes",
  floor: "boards",
  window: "squareWindow",
  hanging: "mirror",
  above: { id: "pendant", lit: true },
  rug: "roundRug",
  big: "bed",
  corner: { id: "floorLamp", lit: true },
});

/** The Guest room stripped for a guest, its walls painted and its floor of boards. */
const STRIPPED = ROOMS.guestRoom.decor;

/** Returns the Guest room on the stage, decorated as the rules' decor has it, as the catalog strips it for a guest, a look standing small in it. */
function guestRoomOn(decor: Decor, look: Look): OnStage {
  return { kind: "room", room: "guestRoom", decor, look };
}

/** The first guest begun as the guest before hops off, in the Guest room stripped from the tap. */
const GUEST_ARRIVES: Moment = momentOf(
  { kind: "begin", visit: FIRST_GUEST, left: lookOf(GUEST_BEFORE) },
  {
    ...tapOn(GUEST_BEFORE, {}),
    was: { look: lookOf(GUEST_BEFORE), decor: DONE_ROOM },
    is: { look: FIRST_GUEST.arrives, decor: STRIPPED },
  },
  FEEL,
  "full",
);

/** Game day begun on the dressing room's stage as the guest before hops off. */
const REQUEST_ARRIVES: Moment = momentOf(
  { kind: "begin", visit: GAME_DAY, left: lookOf(GUEST_BEFORE) },
  tapOn(GUEST_BEFORE, {}),
  FEEL,
  "full",
);

/** Describes a visit's gift as its result shows it: woven new, the player's already, or none. */
type Given = "new" | "yours" | "none";

/** Returns a visit judged with all its wishes granted or none, and its gift as its result shows it. */
function judging(visit: Visit, stars: 0 | 3, given: Given): Judging {
  const granted = stars > 0;
  return {
    kind: "judged",
    visit,
    judged: { granted: [granted, granted, granted], stars },
    gift:
      given === "none"
        ? undefined
        : { gift: visit.gift, isNew: given === "new" },
  };
}

/** The look Beach day is done in. */
const SUNNY: ShortLook = { cut: "curly", dye: "coral", hat: "sunHat" };

/** The Guest room as the first guest wished it: a bed, a rug and a window. */
const WISHED = {
  walls: "paint",
  floor: "boards",
  window: "squareWindow",
  rug: "roundRug",
  big: "bed",
} as const;

/** Returns the moment Done plays as on the dressing room's stage, Beach day judged so. */
function doneOnStage(stars: 0 | 3, given: Given): Moment {
  return momentOf(
    judging(BEACH_DAY, stars, given),
    tapOn(SUNNY, SUNNY),
    FEEL,
    "full",
  );
}

/** The moment Done plays as in the Guest room, the first guest's 3 wishes granted and a flower rug woven. */
const DONE_IN_ROOM: Moment = momentOf(
  judging(FIRST_GUEST, 3, "new"),
  tapIn(WISHED, WISHED, SUNNY),
  FEEL,
  "full",
);

/** How much smaller the fuzzball stands in a room than on the dressing room's stage. */
const IN_ROOM_SHARE = IN_ROOM.scale / ON_STAGE.scale;

/** Returns where a stage lays the fuzzball's body from where the fuzzball stands, across and down in device pixels, and the body's scale down. */
function bodyOf(stage: Stage): readonly number[] {
  const { fur, shadow } = stage.scene.layers;
  return [fur.x - shadow.x, fur.y - shadow.y, fur.scaleY];
}

/** Returns what a stage lays out on the dressing room's stage as it would lay it out in a room, where the fuzzball stands smaller. */
function inARoom(onStage: readonly number[]): readonly unknown[] {
  return onStage.map((value): unknown =>
    expect.closeTo(value * IN_ROOM_SHARE, 6),
  );
}

/** Runs the stage on something, at rest. */
async function stageOn(shown: OnStage): Promise<Stage> {
  return startStage((shell) => {
    shell.shown = shown;
  });
}

/** Runs the stage on something, playing a moment a time in. */
async function playing(
  shown: OnStage,
  moment: Moment,
  ms: number,
): Promise<Stage> {
  const stage = await stageOn(shown);
  playTo(stage, moment, ms);
  return stage;
}

/** Returns each sound the stage plays as a moment plays to its end, at the time into it it plays, the stage on Beach day's look unless on something else. */
async function heardThrough(
  moment: Moment,
  shown: OnStage = lookOn(SUNNY),
): Promise<readonly string[]> {
  const stage = await stageOn(shown);
  const heard: string[] = [];
  vi.spyOn(stage.scene.sounds.player, "playRisen").mockImplementation(
    (sound) => {
      heard.push(`${sound}@${String(stage.scene.momentMs)}`);
    },
  );

  playTo(stage, moment, moment.untilMs);

  return heard;
}

describe("a visit on the stage", () => {
  describe("a guest arriving", () => {
    /** Runs the stage on the guest before in the room it left, then has the first guest begin and plays it a time in. */
    async function arriving(ms: number): Promise<Stage> {
      const stage = await stageOn(guestRoomOn(DONE_ROOM, lookOf(GUEST_BEFORE)));
      stage.shell.shown = guestRoomOn(STRIPPED, FIRST_GUEST.arrives);
      playTo(stage, GUEST_ARRIVES, ms);
      return stage;
    }

    it("strips the Guest room to its walls and its floor from the tap, the one before hopping off in it", async () => {
      const stage = await arriving(200);

      expect([
        imagesShown(stage.scene.layers.behind).length,
        stage.scene.parts.worn.glasses.front.image.visible,
        stage.scene.parts.worn.hat.front.image.visible,
      ]).toEqual([2, true, false]);
    });

    it("hops the guest in, in its nightcap, once the one before has gone", async () => {
      const stage = await arriving(FEEL.leaveMs + 100);

      expect([
        stage.scene.parts.worn.glasses.front.image.visible,
        stage.scene.parts.worn.hat.front.image.visible,
      ]).toEqual([false, true]);
    });

    it.each([200, FEEL.leaveMs + 100, FEEL.leaveMs + 500])(
      "hops each fuzzball as a visitor's hops on the stage, at the size it stands in a room: at %i",
      async (ms) => {
        const onStage = await playing(lookOn(), REQUEST_ARRIVES, ms);
        const inRoom = await playing(
          guestRoomOn(STRIPPED, lookOf({})),
          GUEST_ARRIVES,
          ms,
        );

        expect(bodyOf(inRoom)).toEqual(inARoom(bodyOf(onStage)));
      },
    );
  });

  describe("Done in a room", () => {
    /** Returns the stage playing Done a time in on the dressing room's stage and in the Guest room. */
    async function doneAt(ms: number): Promise<readonly [Stage, Stage]> {
      return [
        await playing(lookOn(SUNNY), doneOnStage(3, "new"), ms),
        await playing(roomOn("guestRoom", WISHED, SUNNY), DONE_IN_ROOM, ms),
      ];
    }

    it.each([
      ["crouches", 150],
      ["jumps", FEEL.drumRollMs + FEEL.jumpMs / 2],
      ["lands", FEEL.drumRollMs + FEEL.jumpMs + 100],
    ])("%s as on the stage, at the size it stands in a room", async (_, ms) => {
      const [onStage, inRoom] = await doneAt(ms);

      expect(bodyOf(inRoom)).toEqual(inARoom(bodyOf(onStage)));
    });

    it("flings as many tufts of fluff as on the stage, in the fuzzball's frame at the size it stands in a room", async () => {
      const [onStage, inRoom] = await doneAt(FEEL.drumRollMs + 100);
      const { effects } = onStage.scene.layers;
      const tufts = imagesShown(effects).length;

      expect([
        tufts > 0,
        imagesShown(inRoom.scene.layers.effects).length,
        inRoom.scene.layers.effects.scaleX,
      ]).toEqual([
        true,
        tufts,
        expect.closeTo(effects.scaleX * IN_ROOM_SHARE, 6),
      ]);
    });
  });

  describe("Done's sounds, each at the first frame of 16 ms that reaches its time", () => {
    it("are the ta-da, each star's as it is counted, then the loom's clack and the gift, a new gift woven", async () => {
      expect(await heardThrough(doneOnStage(3, "new"))).toEqual([
        "ta-da@0",
        "star-1@1280",
        "star-2@1584",
        "star-3@1888",
        "loom@2320",
        "gift@2944",
      ]);
    });

    it("are the ta-da and each star's, the loom still, a gift the player has already", async () => {
      expect(await heardThrough(doneOnStage(3, "yours"))).toEqual([
        "ta-da@0",
        "star-1@1280",
        "star-2@1584",
        "star-3@1888",
      ]);
    });

    it("are the ta-da and a miss for each star, no wish granted", async () => {
      expect(await heardThrough(doneOnStage(0, "none"))).toEqual([
        "ta-da@0",
        "no-star@1280",
        "no-star@1584",
        "no-star@1888",
      ]);
    });

    it("are those Done plays on the stage, in a room", async () => {
      expect(
        await heardThrough(DONE_IN_ROOM, roomOn("guestRoom", WISHED, SUNNY)),
      ).toEqual(await heardThrough(doneOnStage(3, "new")));
    });
  });
});

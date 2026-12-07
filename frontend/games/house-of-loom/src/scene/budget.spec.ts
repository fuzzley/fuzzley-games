import { ROOMS } from "../rules/catalog/rooms";
import type { Decor } from "../rules/house/decor";
import type { Visit } from "../rules/visits/visit";
import { imagesShown } from "../testing/images_shown";
import { type ShortLook, lookOf } from "../testing/looks";
import { type ShortDecor, answerOf, decorOf } from "../testing/rooms";
import {
  PLAIN_HOUSE,
  lookOn,
  momentFrom,
  roomOn,
  startStage,
} from "../testing/scene_shell";
import { tapIn } from "../testing/taps";
import { BEACH_DAY, FIRST_GUEST, GAME_DAY } from "../testing/visits";
import type { Showing, StageAtTap } from "../view/moment/build";
import { POOLS } from "../view/moment/effects";
import { FEEL } from "../view/moment/feel";
import type { Moment } from "../view/moment/moment";
import { momentOf } from "../view/moment/moment_of";
import { MOCK_STAGES } from "../view/stage/stage_layout";
import type { OnStage } from "../view/stage/stage_view";
import { TEXTURE_BUDGET } from "./textures/textures";

/** The wide window's mock at a pixel ratio of 3, the most the budget is held at. */
const WIDE_AT_3 = {
  width: MOCK_STAGES.wide,
  height: MOCK_STAGES.wide,
  pixelRatio: 3,
};

/** A look wearing something in every slot, a cape and a seat among them, 8 clingers of 8 kinds, its fur Frizzy and patterned. */
const DRESSED: ShortLook = {
  hat: "topHat",
  glasses: "goggles",
  neck: "cape",
  face: "mustache",
  seat: "cushion",
  clingers: [
    "daisy",
    "leaf",
    "ladybug",
    "star",
    "moon",
    "bow",
    "button",
    "shell",
  ],
  charge: 3,
  pattern: "dipped",
};

/** Returns how many textures a stage holds, and how many device pixels they hold in all. */
async function heldBy(
  setUp: Parameters<typeof startStage>[0],
): Promise<readonly [count: number, pixels: number]> {
  const { scene } = await startStage(setUp, WIDE_AT_3);
  return [scene.partTextures.count, scene.partTextures.pixels];
}

/** A look wearing everything, on its backdrop, a second cape flying in over it. */
const FLOWN: Moment = {
  ...momentFrom({ kind: "hop" }, DRESSED, DRESSED),
  untilMs: 600,
  flying: [
    {
      thing: { id: "cape", dye: "gold" },
      fromMs: 0,
      untilMs: 500,
      keys: {},
    },
  ],
};

/** A room with a thing in every spot, its two lamps lit and a starry mirror on its wall. */
const FILLED: ShortDecor = {
  walls: "stripes",
  floor: "boards",
  window: "roundWindow",
  hanging: "mirror",
  above: { id: "pendant", lit: true },
  rug: "roundRug",
  big: "sofa",
  corner: { id: "floorLamp", lit: true },
};

/** The mirror in that room answering a tap, its stars popping. */
const STARS: Moment = momentOf(
  {
    kind: "answer",
    room: "parlor",
    spot: "hanging",
    thing: "mirror",
    answer: answerOf("mirror"),
    lit: undefined,
  },
  tapIn(FILLED, FILLED, DRESSED),
  FEEL,
  "full",
);

describe("the stage's textures", () => {
  it.each([
    ["a look wearing everything on its backdrop", lookOn(DRESSED), null],
    [
      "a look wearing everything on its backdrop as another cape flies in",
      lookOn(DRESSED),
      FLOWN,
    ],
    [
      "a look wearing everything in a room with every spot filled",
      roomOn(
        "parlor",
        {
          walls: "stripes",
          floor: "boards",
          window: "roundWindow",
          hanging: "tapestry",
          above: "pendant",
          rug: "roundRug",
          big: "sofa",
          corner: "plant",
        },
        DRESSED,
      ),
      null,
    ],
    [
      "a look wearing everything before a room of the house with every spot filled, its lamps lit",
      lookOn(
        { ...DRESSED, backdrop: "room:parlor" },
        { ...PLAIN_HOUSE, parlor: decorOf(FILLED) },
      ),
      null,
    ],
  ])(
    "keep to the budget at the wide mock at 3 device pixels a CSS pixel, for %s",
    async (_, shown, playing) => {
      const [count, pixels] = await heldBy((shell) => {
        shell.shown = shown;
        shell.playing = playing;
      });

      expect([count, pixels]).toEqual([
        expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.count),
        expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.pixels),
      ]);
    },
  );

  it("keep to the budget at the wide mock at 3 device pixels a CSS pixel, for a look wearing everything in a room with every spot filled, its lamps lit, as a starry thing's stars pop", async () => {
    const { scene, run } = await startStage((shell) => {
      shell.shown = roomOn("parlor", FILLED, DRESSED);
      shell.playing = STARS;
    }, WIDE_AT_3);

    run.advance(FEEL.starsGapMs * 3 + 16);

    const { count, pixels } = scene.partTextures;
    expect([
      imagesShown(scene.layers.roomEffects).length > 0,
      count,
      pixels,
    ]).toEqual([
      true,
      expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.count),
      expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.pixels),
    ]);
  });
});

/** A look wearing something else in every slot, a seat with a part behind it among them, 8 clingers none in a dye the first look wears it in, its fur Frizzy and patterned another way. */
const DRESSED_OTHERWISE: ShortLook = {
  cut: "shaggy",
  dye: "violet",
  hat: "witchHat",
  glasses: "starSpecs",
  neck: "ruff",
  face: "starPaint",
  seat: "cloud",
  clingers: [
    "bolt",
    "burr",
    "spider",
    "pompom",
    "heart",
    "feather",
    "snowflake",
    { id: "daisy", dye: "violet" },
  ],
  charge: 3,
  pattern: "stripes",
};

/** The Guest room stripped for a guest. */
const STRIPPED = ROOMS.guestRoom.decor;

/** Returns the Guest room on the stage, decorated so, a look standing small in it. */
function guestRoomOn(decor: Decor, look: ShortLook): OnStage {
  return { kind: "room", room: "guestRoom", decor, look: lookOf(look) };
}

/** Returns what the stage shows of something on it, as a moment starts from it. */
function showingOf(on: OnStage): Showing {
  return { look: on.look, decor: on.kind === "room" ? on.decor : undefined };
}

/** Returns the stage as a tap lands, from what it showed to what it shows once the tap's change has landed, tapped on no tile, ending no hold and judging no wish. */
function atTap(before: OnStage, after: OnStage): StageAtTap {
  return {
    was: showingOf(before),
    is: showingOf(after),
    tile: undefined,
    held: undefined,
    judged: undefined,
  };
}

/** Returns the moment a visit begins in, in Full motion, as a look hops off what the stage showed and another hops onto what it shows. */
function arrival(visit: Visit, before: OnStage, after: OnStage): Moment {
  return momentOf(
    { kind: "begin", visit, left: before.look },
    atTap(before, after),
    FEEL,
    "full",
  );
}

/**
 * Returns the moment Done plays as in Full motion on something, every wish
 * of a visit granted and its gift woven new.
 *
 * The wishes are handed in granted whatever the stage shows, since what the
 * stage holds does not hang on them.
 */
function done(visit: Visit, on: OnStage): Moment {
  return momentOf(
    {
      kind: "judged",
      visit,
      judged: { granted: [true, true, true], stars: 3 },
      gift: { gift: visit.gift, isNew: true },
    },
    atTap(on, on),
    FEEL,
    "full",
  );
}

/** Describes the most a stage held at once as a moment played: textures, and device pixels in all. */
interface Most {
  readonly count: number;
  readonly pixels: number;
}

/**
 * Returns the most a stage at the wide mock at 3 device pixels a CSS pixel
 * holds at once as it plays a moment to its end, from something on it at
 * rest to what the moment leaves it on: its textures counted after each
 * part is painted or held and after each frame, so a frame's own peak, the
 * one before's textures and the visitor's both held, is counted too.
 */
async function mostThrough(
  before: OnStage,
  after: OnStage,
  moment: Moment,
): Promise<Most> {
  const { scene, run, shell } = await startStage((setUp) => {
    setUp.shown = before;
  }, WIDE_AT_3);
  const cache = scene.partTextures;
  const most = { count: 0, pixels: 0 };
  const note = (): void => {
    most.count = Math.max(most.count, cache.count);
    most.pixels = Math.max(most.pixels, cache.pixels);
  };
  const paint = cache.paint.bind(cache);
  const hold = cache.hold.bind(cache);
  vi.spyOn(cache, "paint").mockImplementation((...painting) => {
    const painted = paint(...painting);
    note();
    return painted;
  });
  vi.spyOn(cache, "hold").mockImplementation((...held) => {
    hold(...held);
    note();
  });
  shell.shown = after;
  shell.playing = moment;
  for (let ms = 0; ms <= moment.untilMs; ms += 16) {
    run.advance(16);
    note();
  }
  return most;
}

/** Returns the most tufts of fluff the view samples at once as a stage plays a moment to its end, from something on it, and the most images the stage shows them in. */
async function mostTuftsThrough(
  on: OnStage,
  moment: Moment,
): Promise<readonly [sampled: number, shown: number]> {
  const { scene, run } = await startStage((setUp) => {
    setUp.shown = on;
    setUp.playing = moment;
  });
  let sampled = 0;
  let shown = 0;
  for (let ms = 0; ms <= moment.untilMs; ms += 16) {
    run.advance(16);
    sampled = Math.max(sampled, scene.effects.tuftsDrawn);
    shown = Math.max(shown, imagesShown(scene.layers.effects).length);
  }
  return [sampled, shown];
}

/** Returns how many tufts of fluff a moment flings in all, every burst's. */
function flung(moment: Moment): number {
  return moment.effects.reduce(
    (sum, effect) => sum + (effect.kind === "fluff" ? effect.count : 0),
    0,
  );
}

describe("a visit's textures and pools", () => {
  /** A guest wearing everything in the Guest room with every spot filled, its lamps lit. */
  const GUEST_IN_FULL_ROOM = guestRoomOn(decorOf(FILLED), DRESSED);

  /** The next guest wearing everything else, in the Guest room stripped for it. */
  const NEXT_GUEST = guestRoomOn(STRIPPED, DRESSED_OTHERWISE);

  it.each([
    [
      "a guest wearing everything else hopping into the Guest room stripped for it, as a guest wearing everything, last at rest in that room full and lit, hops off",
      GUEST_IN_FULL_ROOM,
      NEXT_GUEST,
      arrival(FIRST_GUEST, GUEST_IN_FULL_ROOM, NEXT_GUEST),
    ],
    [
      "a request wearing everything else hopping onto the dressing room's stage, as a guest wearing everything, last at rest in a full lit room, hops off",
      GUEST_IN_FULL_ROOM,
      lookOn(DRESSED_OTHERWISE),
      arrival(GAME_DAY, GUEST_IN_FULL_ROOM, lookOn(DRESSED_OTHERWISE)),
    ],
    [
      "a request wearing everything else hopping onto the dressing room's stage, as one wearing everything hops off",
      lookOn(DRESSED),
      lookOn(DRESSED_OTHERWISE),
      arrival(GAME_DAY, lookOn(DRESSED), lookOn(DRESSED_OTHERWISE)),
    ],
    [
      "Done, 3 stars, a guest wearing everything in a full lit room",
      GUEST_IN_FULL_ROOM,
      GUEST_IN_FULL_ROOM,
      done(FIRST_GUEST, GUEST_IN_FULL_ROOM),
    ],
    [
      "Done, 3 stars, a request wearing everything on the dressing room's stage",
      lookOn(DRESSED),
      lookOn(DRESSED),
      done(BEACH_DAY, lookOn(DRESSED)),
    ],
  ])(
    "keep to the budget at every frame at the wide mock at 3 device pixels a CSS pixel, for %s",
    async (_, before, after, moment) => {
      const { count, pixels } = await mostThrough(before, after, moment);

      expect([count, pixels]).toEqual([
        expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.count),
        expect.toSatisfy((held: number) => held <= TEXTURE_BUDGET.pixels),
      ]);
    },
  );

  it("hold a guest gone from its full lit room in none of the cache, once the next guest stands in the room stripped for it", async () => {
    const fresh = await startStage((setUp) => {
      setUp.shown = NEXT_GUEST;
    }, WIDE_AT_3);
    const moment = arrival(FIRST_GUEST, GUEST_IN_FULL_ROOM, NEXT_GUEST);
    const { scene, run, shell } = await startStage((setUp) => {
      setUp.shown = GUEST_IN_FULL_ROOM;
    }, WIDE_AT_3);

    shell.shown = NEXT_GUEST;
    shell.playing = moment;
    run.advance(moment.untilMs + 16);

    expect([scene.partTextures.count, scene.partTextures.pixels]).toEqual([
      fresh.scene.partTextures.count,
      fresh.scene.partTextures.pixels,
    ]);
  });

  it("draw every tuft of fluff Done flings at once, the pool holding them all", async () => {
    const moment = done(FIRST_GUEST, GUEST_IN_FULL_ROOM);

    const [sampled, shown] = await mostTuftsThrough(GUEST_IN_FULL_ROOM, moment);

    expect([sampled, shown, POOLS.tufts]).toEqual([
      flung(moment),
      flung(moment),
      expect.toSatisfy((pool: number) => pool > flung(moment)),
    ]);
  });
});

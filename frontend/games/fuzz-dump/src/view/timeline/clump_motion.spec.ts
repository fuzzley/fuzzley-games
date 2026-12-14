import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import type { PlayEvent } from "../../rules/play/events";
import { stepOf } from "../../rules/play/steps";
import { PINNED_TIMING } from "../../rules/timing";
import {
  type ClumpLook,
  type ClumpMemory,
  clumpLookAt,
  createClumpMemory,
  rememberClump,
} from "./clump_motion";
import { PINNED_FEEL } from "./feel";
import { playMsOf } from "./play_ms";

/** Returns a memory that heard each event at its time of play. */
function heard(events: readonly (readonly [number, PlayEvent])[]): ClumpMemory {
  const memory = createClumpMemory();
  for (const [ms, event] of events) {
    rememberClump(memory, event, playMsOf(ms), PINNED_FEEL);
  }
  return memory;
}

/** Returns how a clump is drawn at a time of play, from a memory, settling or not. */
function lookAt(memory: ClumpMemory, ms: number, settling = false): ClumpLook {
  return clumpLookAt(memory, settling, playMsOf(ms), PINNED_FEEL, {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
  });
}

/** A rest that placed nothing and cleared nothing. */
const STILL_REST: RestRecord = {
  placed: [],
  dropped: 0,
  waves: [],
  levelBefore: 1,
  levelAfter: 1,
  over: false,
};

/** A shake that moved nothing. */
const STILL_SHAKE: ShakeRecord = {
  falls: [],
  rows: [],
  cleared: [],
  settle: [],
  score: 0,
  holesBefore: 0,
};

const MOVED_RIGHT: PlayEvent = { type: "moved", by: 1 };
const TURNED: PlayEvent = { type: "turned", nudge: { x: 0, y: 0 } };
const SQUEEZED_LEFT: PlayEvent = { type: "turned", nudge: { x: -1, y: 0 } };

describe("clumpLookAt()", () => {
  it("draws a clump that heard nothing on its squares, at its size", () => {
    expect(lookAt(createClumpMemory(), 1000)).toEqual({
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
    });
  });

  it("glides a clump moved right 63% of the way to its square in 32 ms", () => {
    const memory = heard([[1000, MOVED_RIGHT]]);

    expect(lookAt(memory, 1032).x).toBeCloseTo(-0.37, 2);
  });

  it("glides on from where its last move left it", () => {
    const memory = heard([
      [1000, MOVED_RIGHT],
      [1032, MOVED_RIGHT],
    ]);

    expect(lookAt(memory, 1032).x).toBeCloseTo(-1 - Math.exp(-1), 6);
  });

  it("glides a clump down to the row it falls to", () => {
    const memory = heard([[1000, { type: "stepped" }]]);

    expect(lookAt(memory, 1000).y).toBe(-1);
  });

  it("brings a new clump in from 0.6 of a square above, wherever the last one glided", () => {
    const memory = heard([
      [1000, MOVED_RIGHT],
      [1010, { type: "arrived", shape: "tee", fromPocket: false }],
    ]);

    expect(lookAt(memory, 1010)).toEqual({
      x: 0,
      y: -0.6,
      scaleX: 1,
      scaleY: 1,
    });
  });

  it("shrinks a turned clump to 88% and lets it spring back over 110 ms", () => {
    const memory = heard([[1000, TURNED]]);

    expect([1000, 1055, 1110].map((ms) => lookAt(memory, ms).scaleX)).toEqual([
      0.88,
      0.88 + 0.12 * (1 - 0.5 ** 3),
      1,
    ]);
  });

  it("narrows a clump a turn squeezed over and stretches it, back over 160 ms, as it glides from where it was", () => {
    const memory = heard([[1000, SQUEEZED_LEFT]]);
    const squeeze = 0.14 * Math.sin(0.75 * Math.PI);

    // 120 ms in, the turn's spring is over and the squeeze three quarters through.
    expect(lookAt(memory, 1120)).toEqual({
      x: Math.exp(-120 / 32),
      y: 0,
      scaleX: 1 - squeeze,
      scaleY: 1 + squeeze * 0.6,
    });
  });

  it("squeezes nothing in a turn that had room", () => {
    const memory = heard([[1000, TURNED]]);

    expect(lookAt(memory, 1120)).toEqual({
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
    });
  });

  it("lets a settling clump breathe 3% taller", () => {
    const memory = createClumpMemory();
    const breathMost = 60 * (Math.PI / 2);

    expect(lookAt(memory, breathMost, true).scaleY).toBeCloseTo(1.03, 9);
  });

  // A clump on the pile of a relaxed game, which never rests by itself.
  it("lets a clump whose settle isn't counting down breathe not at all", () => {
    const memory = createClumpMemory();

    expect(lookAt(memory, 60 * (Math.PI / 2), false).scaleY).toBe(1);
  });

  it("writes into the record it is handed, and returns it", () => {
    const into = { x: 9, y: 9, scaleX: 9, scaleY: 9 };

    const look = clumpLookAt(
      createClumpMemory(),
      false,
      playMsOf(1000),
      PINNED_FEEL,
      into,
    );

    expect({ same: look === into, into }).toEqual({
      same: true,
      into: { x: 0, y: 0, scaleX: 1, scaleY: 1 },
    });
  });
});

describe("rememberClump()", () => {
  it("forgets the last clump's turn and squeeze as a new one comes in", () => {
    const memory = heard([
      [1000, SQUEEZED_LEFT],
      [1010, { type: "arrived", shape: "tee", fromPocket: true }],
    ]);

    expect(lookAt(memory, 1010)).toEqual({
      x: 0,
      y: -0.6,
      scaleX: 1,
      scaleY: 1,
    });
  });

  it.each<PlayEvent>([
    { type: "refused" },
    {
      type: "rested",
      record: STILL_REST,
      at: stepOf(1010),
      busyUntil: stepOf(1100),
      timing: PINNED_TIMING,
    },
    {
      type: "shook",
      record: STILL_SHAKE,
      at: stepOf(1010),
      busyUntil: stepOf(1500),
      timing: PINNED_TIMING,
    },
    { type: "pocketed", swapped: true },
    { type: "meterFull" },
    { type: "level", level: 2, newShapes: false },
    { type: "nearRim", near: true },
    { type: "over", at: stepOf(1010), byRest: true, timing: PINNED_TIMING },
  ])("keeps nothing of a $type event", (event) => {
    const memory = heard([
      [1000, SQUEEZED_LEFT],
      [1010, event],
    ]);

    expect(memory).toEqual(heard([[1000, SQUEEZED_LEFT]]));
  });
});

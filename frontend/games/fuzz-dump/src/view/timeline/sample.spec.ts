import { PINNED_FEEL } from "./feel";
import { sampleAt } from "./sample";
import type { Look, Timeline, Track } from "./timeline";

/** A fuzzball's look at rest in the middle of the square 2 across and 5 down. */
const RESTING: Look = {
  x: 2.5,
  y: 5.5,
  scaleX: 1,
  scaleY: 1,
  turn: 0,
  alpha: 1,
  lift: 0,
};

/** Returns a red fuzzball's track, numbered 1, resting in its square, with what a spec gives it. */
function trackOf(track: Partial<Track>): Track {
  return {
    id: 1,
    kind: "red",
    look: RESTING,
    keys: {},
    faces: [],
    untilMs: null,
    doneMs: 1000,
    ...track,
  };
}

/** Returns a timeline of tracks that is over once its tracks are, with no effect and no sound. */
function timelineWith(...tracks: readonly Track[]): Timeline {
  return {
    tracks: new Map(tracks.map((track) => [track.id, track])),
    effects: [],
    cues: [],
    endMs: 1000,
    feel: PINNED_FEEL,
  };
}

describe("sampleAt()", () => {
  it("moves a fuzzball's look by its keys, each from where the last left it", () => {
    const timeline = timelineWith(
      trackOf({
        keys: {
          y: [
            { atMs: 100, ms: 100, to: 6.5, easing: "linear" },
            { atMs: 200, ms: 200, to: 7.5, easing: "in" },
          ],
        },
      }),
    );

    const ys = [50, 150, 300].map(
      (ms) => sampleAt(timeline, ms).tracks.get(1)?.look.y,
    );

    expect(ys).toEqual([5.5, 6, 6.75]);
  });

  it("shows the last face a fuzzball took by a time, and rests its face before the first", () => {
    const timeline = timelineWith(
      trackOf({
        faces: [
          { atMs: 100, face: "eep" },
          { atMs: 200, face: "happy" },
        ],
      }),
    );

    const faces = [50, 100, 250].map(
      (ms) => sampleAt(timeline, ms).tracks.get(1)?.face,
    );

    expect(faces).toEqual(["rest", "eep", "happy"]);
  });

  it("gives each fuzzball the kind its track has, which the tray may no longer hold", () => {
    const timeline = timelineWith(
      trackOf({ kind: "violet", untilMs: 300, doneMs: 300 }),
    );

    expect(sampleAt(timeline, 0).tracks.get(1)?.kind).toBe("violet");
  });

  it("leaves out a fuzzball once the moment is done with it", () => {
    const timeline = timelineWith(trackOf({ doneMs: 300 }));

    const shown = [299, 300].map((ms) => sampleAt(timeline, ms).tracks.has(1));

    expect(shown).toEqual([true, false]);
  });

  it("keeps a fuzzball the moment holds to its end, however long after", () => {
    const timeline = timelineWith(
      trackOf({ doneMs: null, faces: [{ atMs: 100, face: "sleepy" }] }),
    );

    expect(sampleAt(timeline, 60_000).tracks.get(1)?.face).toBe("sleepy");
  });
});

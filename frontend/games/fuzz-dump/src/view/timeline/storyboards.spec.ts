// The design's storyboards, each a moment in pictures captioned with their
// times from the press: what each picture shows, the timeline shows at its
// time. Where a picture catches a beat, the beat is held exactly, and its
// caption is it rounded up to the next 10 ms.

import { squareOf } from "@fz/core/grid";
import { itemAt } from "@fz/core/records";
import type { FuzzballFace } from "@fz/style/fuzzball";
import { type Beats, beatsOf, nodOffMs } from "../../rules/beats/beats";
import type { Game } from "../../rules/game/game";
import type { RestRecord, ShakeRecord } from "../../rules/game/records";
import { drop } from "../../rules/game/rest";
import { shake } from "../../rules/game/shake";
import { PINNED_TIMING } from "../../rules/timing";
import {
  COLUMNS,
  type Fall,
  type Placed,
  SKY_ROWS,
  type Tray,
} from "../../rules/tray/tray";
import type { SceneName } from "../../testing/scenes";
import { PINNED_FEEL } from "./feel";
import { lastingMsOf } from "./parts";
import { type EffectPart, type TimelineSample, sampleAt } from "./sample";
import { type Pressed, pressedOn, timelineFor } from "./testing/moments";
import type { Timeline } from "./timeline";

/** Describes one of the design's storyboards played: the press's record, its beats, its timeline and the tray it left. */
interface Played<R> extends Pressed<R> {
  readonly beats: Beats;
  readonly timeline: Timeline;
}

/** Returns a press on one of the design's boards played out in the design's feel. */
function played<R extends RestRecord | ShakeRecord>(
  name: SceneName,
  press: (game: Game) => R | null,
): Played<R> {
  const { record, tray } = pressedOn(name, press);
  const timeline = timelineFor(record, PINNED_FEEL, tray);
  return { record, tray, beats: beatsOf(record, PINNED_TIMING), timeline };
}

/** Returns a time rounded up to the next 10 ms, as a storyboard captions it. */
function captioned(ms: number): number {
  return Math.ceil(ms / 10) * 10;
}

/** Returns the ids of fuzzballs as they stood. */
function idsOf(placed: readonly Placed[]): readonly number[] {
  return placed.map(({ cell }) => cell.id);
}

/** Returns the parts of one kind a sample's effects show. */
function partsOfKind<W extends EffectPart["what"]>(
  sample: TimelineSample,
  what: W,
): readonly Extract<EffectPart, { what: W }>[] {
  return sample.parts.filter(
    (part): part is Extract<EffectPart, { what: W }> => part.what === what,
  );
}

/** Returns the faces of fuzzballs in a sample, none for one it has done with. */
function facesOf(
  sample: TimelineSample,
  ids: readonly number[],
): readonly (FuzzballFace | undefined)[] {
  return ids.map((id) => sample.tracks.get(id)?.face);
}

/** Returns where a fuzzball that stood on a square is in a sample, written as its column and its row's middle, or "gone". */
function whereIn(sample: TimelineSample, { cell }: Placed): string {
  const track = sample.tracks.get(cell.id);
  return track ? `${String(track.look.x)}, ${track.look.y.toFixed(2)}` : "gone";
}

/** Returns a square's middle written as `whereIn()` writes a place. */
function middleWritten(x: number, y: number): string {
  return `${String(x + 0.5)}, ${(y + 0.5).toFixed(2)}`;
}

/** Returns the square a fuzzball stands in in a sample, written as its column and row, or "between squares". */
function squareIn(sample: TimelineSample, id: number): string {
  const look = sample.tracks.get(id)?.look;
  return look && standsIn(sample, id)
    ? `${String(Math.floor(look.x))}, ${String(Math.floor(look.y))}`
    : "between squares";
}

/** Returns the first time a fuzzball shows a face, by its track's faces. */
function firstFaceMs(
  timeline: Timeline,
  id: number,
  face: FuzzballFace,
): number {
  const key = timeline.tracks.get(id)?.faces.find((at) => at.face === face);
  if (!key) throw new Error(`Fuzzball #${String(id)} never shows ${face}.`);
  return key.atMs;
}

/** Returns whether a fuzzball stands in a square, its look off its middle by no more than a landing leaves it. */
function standsIn(sample: TimelineSample, id: number): boolean {
  const look = sample.tracks.get(id)?.look;
  if (look === undefined) return false;
  return (
    look.x === Math.floor(look.x) + 0.5 &&
    Math.abs(look.y - (Math.floor(look.y) + 0.5)) < 0.1
  );
}

/**
 * Returns whether a fuzzball is on its way down: past the square it stood
 * in, short of the one `by` rows below it, and in no square's middle.
 */
function fallingFrom(
  sample: TimelineSample,
  { cell, at }: Placed,
  by: number,
): boolean {
  const y = sample.tracks.get(cell.id)?.look.y;
  return (
    y !== undefined &&
    y > at.y + 0.5 &&
    y < at.y + by + 0.5 &&
    squareIn(sample, cell.id) === "between squares"
  );
}

/** Returns the square a rest's first wave cut loose, as cut-loose and a-chain have it. */
function cutLooseSquare(record: RestRecord): Fall | undefined {
  return itemAt(record.waves, 0).falls.find(({ cells }) => cells.length === 4);
}

describe("the storyboard a-row", () => {
  const { record, beats, timeline } = played("a-row", drop);
  const wave = itemAt(record.waves, 0);
  const placed = idsOf(record.placed);
  const row = [...wave.cleared].sort((a, b) => a.at.x - b.at.x);
  const cutLoose = wave.falls.flatMap(({ cells }) => cells);

  it("at 40 ms, the clump dropped squashes as it lands, and blinks", () => {
    const blinkMs = Math.min(
      ...placed.map((id) => firstFaceMs(timeline, id, "blink")),
    );
    const sample = sampleAt(timeline, blinkMs);

    expect({
      at: captioned(blinkMs),
      faces: facesOf(sample, placed),
      squashed: placed.map(
        (id) => (sample.tracks.get(id)?.look.scaleY ?? 1) < 1,
      ),
    }).toEqual({
      at: 40,
      faces: ["blink", "blink", "blink"],
      squashed: [true, true, true],
    });
  });

  it("at 130 ms, as the points show, static runs along the full row from the left wall, halfway across", () => {
    const { clearMs } = itemAt(beats.waves, 0);
    const sample = sampleAt(timeline, clearMs);

    expect({
      at: captioned(clearMs),
      bolts: partsOfKind(sample, "bolt").map(({ row, head }) => [
        row,
        head.x.toFixed(2),
      ]),
      points: partsOfKind(sample, "score").map(({ points }) => points),
    }).toEqual({ at: 130, bolts: [[14, "4.00"]], points: [wave.score] });
  });

  it("at 230 ms, the whole row has frizzed up as the static reached it, and those it reached first have hopped off", () => {
    const sample = sampleAt(timeline, 230);

    expect({
      lifts: row.map(({ cell }) => sample.tracks.get(cell.id)?.look.lift),
      faces: facesOf(sample, idsOf(row)),
    }).toEqual({
      lifts: Array.from({ length: COLUMNS }, () => 1),
      faces: [...Array.from({ length: 6 }, () => "happy"), "eep", "eep"],
    });
  });

  it("at 350 ms, the static has gone, and the fluff and the points are left", () => {
    const [bolt] = timeline.effects.filter(({ what }) => what === "bolt");
    const goneMs =
      (bolt?.atMs ?? 0) + (bolt ? lastingMsOf(bolt, PINNED_FEEL) : 0);
    const sample = sampleAt(timeline, goneMs);

    expect({
      at: captioned(goneMs),
      shown: [...new Set(sample.parts.map(({ what }) => what))].sort(),
    }).toEqual({ at: 350, shown: ["score", "tuft"] });
  });

  it("at 570 ms, what the row cut loose falls toward the row below", () => {
    const sample = sampleAt(timeline, 570);

    expect(
      cutLoose.map((stood) => {
        const y = sample.tracks.get(stood.cell.id)?.look.y ?? 0;
        return y > stood.at.y + 0.5 && y < stood.at.y + 1.5;
      }),
    ).toEqual(cutLoose.map(() => true));
  });

  it("at 900 ms, the pile is at rest, about 600 ms after the drop", () => {
    const sample = sampleAt(timeline, 900);

    expect({
      moving: sample.tracks.size,
      restsAbout: Math.round(timeline.endMs / 100) * 100,
    }).toEqual({ moving: 0, restsAbout: 600 });
  });
});

describe("the storyboard four-rows", () => {
  const { record, timeline } = played("four-rows", drop);
  const wave = itemAt(record.waves, 0);
  const placed = idsOf(record.placed);
  const cleared = idsOf(wave.cleared);
  const cutLoose = wave.falls.flatMap(({ cells }) => cells);

  it("at 60 ms, the stick dropped is squashed its deepest", () => {
    const [squash] = timeline.tracks.get(placed[0] ?? 0)?.keys.scaleY ?? [];
    const deepestMs = (squash?.atMs ?? 0) + (squash?.ms ?? 0);
    const sample = sampleAt(timeline, deepestMs);

    expect({
      at: captioned(deepestMs),
      scales: placed.map((id) => sample.tracks.get(id)?.look.scaleY.toFixed(2)),
    }).toEqual({ at: 60, scales: ["0.80", "0.80", "0.80", "0.80"] });
  });

  it("at 170 ms, static runs all 4 rows at once, the strum of 4 rows sounded", () => {
    const sample = sampleAt(timeline, 170);
    const bolts = partsOfKind(sample, "bolt");

    expect({
      rows: bolts.map(({ row }) => row),
      heads: new Set(bolts.map(({ head }) => head.x)).size,
      strum: timeline.cues.some(
        ({ sound, atMs }) => sound === "row-4" && atMs <= 170,
      ),
    }).toEqual({ rows: [12, 13, 14, 15], heads: 1, strum: true });
  });

  it("at 290 ms, all 32 have hopped off, the first gone, and the board shakes 5 px", () => {
    const sample = sampleAt(timeline, 290);
    const shakes = sample.effects.flatMap(({ effect }) =>
      effect.what === "shake" ? [effect.px * 2] : [],
    );

    expect({
      faces: new Set(facesOf(sample, cleared).map((face) => face ?? "gone")),
      count: cleared.length,
      shakes,
      shaken: sample.shake.x !== 0 || sample.shake.y !== 0,
    }).toEqual({
      faces: new Set(["gone", "happy"]),
      count: 32,
      shakes: [5],
      shaken: true,
    });
  });

  it("at 460 ms, the 4 rows are gone, and what they cut loose has yet to fall", () => {
    const sample = sampleAt(timeline, 460);

    expect({
      cleared: facesOf(sample, cleared).filter((face) => face !== undefined),
      cutLoose: cutLoose.map((stood) => whereIn(sample, stood)),
    }).toEqual({
      cleared: [],
      cutLoose: cutLoose.map(({ at }) => middleWritten(at.x, at.y)),
    });
  });

  it("at 790 ms, the rest has landed 4 rows down", () => {
    const sample = sampleAt(timeline, 790);

    expect(cutLoose.map(({ cell }) => squareIn(sample, cell.id))).toEqual(
      cutLoose.map(({ at }) => `${String(at.x)}, ${String(at.y + 4)}`),
    );
  });
});

/**
 * Holds what cut-loose and a-chain show alike, the same square cut loose
 * by the first row's clearing: the row frizzed up at 200 ms, and gone at
 * 580 ms, with the square on its way down.
 */
function holdsTheFirstRow({ record, timeline }: Played<RestRecord>): void {
  const wave = itemAt(record.waves, 0);
  const cleared = idsOf(wave.cleared);
  const square = cutLooseSquare(record);

  it("at 200 ms, the row under the square clears, every fuzzball of it frizzed up", () => {
    const sample = sampleAt(timeline, 200);

    expect(cleared.map((id) => sample.tracks.get(id)?.look.lift)).toEqual(
      cleared.map(() => 1),
    );
  });

  it("at 580 ms, the row has gone, and nothing holds the square, so it falls", () => {
    const sample = sampleAt(timeline, 580);

    expect({
      cleared: facesOf(sample, cleared).filter((face) => face !== undefined),
      square: square?.cells.map((stood) =>
        fallingFrom(sample, stood, square.by),
      ),
    }).toEqual({ cleared: [], square: [true, true, true, true] });
  });
}

describe("the storyboard cut-loose", () => {
  const cutLoose = played("cut-loose", drop);
  holdsTheFirstRow(cutLoose);

  it("at 690 ms, the square has landed 2 rows down, in the gap, not 1 row down over it", () => {
    const { record, timeline } = cutLoose;
    const square = cutLooseSquare(record);
    const sample = sampleAt(timeline, 690);

    expect(square?.cells.map(({ cell }) => squareIn(sample, cell.id))).toEqual(
      square?.cells.map(({ at }) => `${String(at.x)}, ${String(at.y + 2)}`),
    );
  });
});

describe("the storyboard a-chain", () => {
  const aChain = played("a-chain", drop);
  holdsTheFirstRow(aChain);
  const { record, timeline } = aChain;
  const second = record.waves[1];

  it("at 700 ms, the square has landed in the gap, filling that row, and its static has yet to run", () => {
    const square = cutLooseSquare(record);
    const sample = sampleAt(timeline, 700);

    expect({
      square: square?.cells.map((stood) => standsIn(sample, stood.cell.id)),
      bolts: partsOfKind(sample, "bolt"),
    }).toEqual({ square: [true, true, true, true], bolts: [] });
  });

  it("at 1,000 ms, static runs again, and the row scores ×2", () => {
    const sample = sampleAt(timeline, 1000);

    expect({
      chain: partsOfKind(sample, "chain").map(({ times }) => times),
      points: partsOfKind(sample, "score").map(({ points }) => points),
      hopping: facesOf(sample, idsOf(second?.cleared ?? [])).includes("happy"),
    }).toEqual({ chain: [2], points: [second?.score], hopping: true });
  });

  it("at 1,400 ms, the pile is at rest, what the chain cut loose in its squares", () => {
    const fallen = (second?.falls ?? []).flatMap(({ cells, by }) =>
      cells.map((stood) => ({ ...stood, by })),
    );
    const sample = sampleAt(timeline, 1400);

    expect({
      rested: timeline.endMs <= 1400,
      fallen: fallen.map(({ cell }) => squareIn(sample, cell.id)),
    }).toEqual({
      rested: true,
      fallen: fallen.map(
        ({ at, by }) => `${String(at.x)}, ${String(at.y + by)}`,
      ),
    });
  });
});

describe("the storyboard the-shake", () => {
  const { record, beats, timeline } = played("the-shake", shake);
  const tumblers = record.falls.flatMap(({ cells, by }) =>
    cells.map((stood) => ({ ...stood, by })),
  );

  /** Returns how far each tumbler has fallen in a sample, in squares from where it stood. */
  function fallenIn(sample: TimelineSample): readonly number[] {
    return tumblers.map(
      ({ cell, at }) => (sample.tracks.get(cell.id)?.look.y ?? 0) - at.y - 0.5,
    );
  }

  it("at 120 ms, every fuzzball stands on end and the board rattles", () => {
    const sample = sampleAt(timeline, 120);
    const looks = [...sample.tracks.values()];

    expect({
      lifts: new Set(looks.map(({ look }) => look.lift)),
      faces: new Set(looks.map(({ face }) => face)),
      shaken: sample.shake.x !== 0 || sample.shake.y !== 0,
    }).toEqual({ lifts: new Set([1]), faces: new Set(["eep"]), shaken: true });
  });

  it("at 320 ms, some have let go, each at a moment of its own, and tumble straight down", () => {
    const sample = sampleAt(timeline, 320);
    const fallen = fallenIn(sample);

    expect({
      letGo: fallen.some((by) => by > 0),
      holding: fallen.some((by) => by === 0),
      sideways: tumblers.filter(
        ({ cell, at }) => sample.tracks.get(cell.id)?.look.x !== at.x + 0.5,
      ),
    }).toEqual({ letGo: true, holding: true, sideways: [] });
  });

  it("at 520 ms, each has let go and drops toward the first gap under it, none past it", () => {
    const sample = sampleAt(timeline, 520);
    const fallen = fallenIn(sample);

    expect(
      tumblers.map(({ by }, index) => {
        const far = fallen[index] ?? 0;
        return far > 0 && far <= by + 0.1;
      }),
    ).toEqual(tumblers.map(() => true));
  });

  it("at 770 ms, every hole is filled, and static runs the 3 full rows", () => {
    const sample = sampleAt(timeline, 770);

    expect({
      landed: fallenIn(sample).map(Math.round),
      bolts: partsOfKind(sample, "bolt").map(({ row }) => row),
    }).toEqual({ landed: tumblers.map(({ by }) => by), bolts: record.rows });
  });

  it("at 1,170 ms, the 3 rows have gone and score", () => {
    const sample = sampleAt(timeline, 1170);

    expect({
      cleared: facesOf(sample, idsOf(record.cleared)).filter(
        (face) => face !== undefined,
      ),
      points: partsOfKind(sample, "score").map(({ points }) => points),
    }).toEqual({ cleared: [], points: [record.score] });
  });

  it("at 1,670 ms, the pile is flat and at rest, the next clump ready", () => {
    const sample = sampleAt(timeline, 1670);

    expect({
      ready: beats.readyAfterMs <= 1670,
      moving: sample.tracks.size,
      parts: sample.parts,
      shake: sample.shake,
    }).toEqual({ ready: true, moving: 0, parts: [], shake: { x: 0, y: 0 } });
  });
});

describe("the storyboard game-over", () => {
  const { record, beats, timeline, tray } = played("game-over", drop);
  const placed = idsOf(record.placed);

  /** Returns each fuzzball of the tray the drop left, by its id, and its distance in squares from where the clumps come in. */
  function distances(left: Tray): readonly (readonly [number, number])[] {
    const entry = { x: (COLUMNS - 1) / 2, y: SKY_ROWS };
    return left.flatMap((cell, index) => {
      if (cell === null) return [];
      const { x, y } = squareOf(index, COLUMNS);
      return [[cell.id, Math.hypot(x - entry.x, y - entry.y)] as const];
    });
  }

  it("at 80 ms, the square has landed above the rim, and the pile is awake", () => {
    const sample = sampleAt(timeline, 80);

    expect({
      squashed: placed.map(
        (id) => (sample.tracks.get(id)?.look.scaleY ?? 1) < 1,
      ),
      asleep: [...sample.tracks.values()].filter(
        ({ face }) => face === "sleepy",
      ),
    }).toEqual({ squashed: [true, true, true, true], asleep: [] });
  });

  it("at 410 ms, the pile nods off from where the clumps came in", () => {
    const sample = sampleAt(timeline, 410);
    const asleep = (id: number): boolean =>
      sample.tracks.get(id)?.face === "sleepy";
    const all = distances(tray);
    const nearestAwake = Math.min(
      ...all.filter(([id]) => !asleep(id)).map(([, far]) => far),
    );
    const farthestAsleep = Math.max(
      ...all.filter(([id]) => asleep(id)).map(([, far]) => far),
    );

    expect({
      asleep: Number.isFinite(farthestAsleep),
      awake: Number.isFinite(nearestAwake),
      nearerFirst: farthestAsleep <= nearestAwake,
    }).toEqual({ asleep: true, awake: true, nearerFirst: true });
  });

  it("at 1,010 ms, the whole pile is asleep, and nothing is drawn over the board", () => {
    const sample = sampleAt(timeline, 1010);

    expect({
      faces: new Set([...sample.tracks.values()].map(({ face }) => face)),
      parts: sample.parts,
    }).toEqual({ faces: new Set(["sleepy"]), parts: [] });
  });

  it("at 1,510 ms, the end has played out, for the card to come", () => {
    expect({
      endMs: timeline.endMs,
      done: timeline.endMs <= 1510,
    }).toEqual({
      endMs: beats.readyAfterMs + nodOffMs(PINNED_TIMING),
      done: true,
    });
  });
});

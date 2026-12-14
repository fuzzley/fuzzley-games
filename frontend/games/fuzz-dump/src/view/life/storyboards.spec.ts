import { beatsOf } from "../../rules/beats/beats";
import type { Game } from "../../rules/game/game";
import { fall, move, turn } from "../../rules/game/moves";
import { drop } from "../../rules/game/rest";
import { shownGame } from "../../rules/game/shown";
import { stepOf } from "../../rules/play/steps";
import { PINNED_TIMING } from "../../rules/timing";
import { COLUMNS, ROWS, cellAt } from "../../rules/tray/tray";
import { SCENES, type SceneName, gameOfScene } from "../../testing/scenes";
import { playMsOf } from "../timeline/play_ms";
import { PINNED_LIFE_FEEL } from "./life_feel";
import {
  type LifeMemory,
  type Mood,
  createMemory,
  moodsOf,
  remember,
} from "./moods";
import { UNBLINKING } from "./testing/spec_life";

/**
 * The sign of each look the design's storyboards show, by its face and where
 * it looks: at peace, dozing, worried, looking at its row's gap to the right
 * or the left, and looking up where the clump will land, smiling where it
 * will fit snug. Any other look is drawn `?`.
 */
const SIGNS: Readonly<Record<string, string>> = {
  "rest 0,0": "o",
  "sleepy 0,0": "z",
  "worry 0,-0.6": "w",
  "rest 1,0": ">",
  "rest -1,0": "<",
  "happy 0,-1": "^",
  "rest 0,-1": "n",
};

/** Describes one of the design's boards in play: the game and what the life has heard of it. */
interface Played {
  readonly game: Game;
  readonly memory: LifeMemory;
}

/** Returns one of the design's boards in play as a game is taken up, the life having heard nothing yet of its fuzzballs. */
function playScene(name: SceneName): Played {
  return { game: gameOfScene(name), memory: createMemory() };
}

/** Drops the clump in play at a time of play, the life hearing it rest. */
function dropAt({ game, memory }: Played, ms: number): void {
  const record = drop(game);
  if (record === null) {
    throw new Error("The clump came to no rest.");
  }
  const busyUntil = ms + beatsOf(record, PINNED_TIMING).readyAfterMs;
  remember(
    memory,
    {
      type: "rested",
      record,
      at: stepOf(ms),
      busyUntil: stepOf(busyUntil),
      timing: PINNED_TIMING,
    },
    playMsOf(ms),
  );
}

/** Returns a picture of one of the design's boards at a time of play, by the life's pinned feel with no blinks: its rows as the scene gives them, each fuzzball by the sign of its look. */
function pictureAt(
  name: SceneName,
  { game, memory }: Played,
  ms: number,
): string[] {
  const moods = moodsOf(
    shownGame(game),
    memory,
    playMsOf(ms),
    UNBLINKING,
    PINNED_LIFE_FEEL,
  );
  const top = ROWS - SCENES[name].rows.length;
  return Array.from({ length: ROWS - top }, (_, row) =>
    Array.from({ length: COLUMNS }, (_, x) => {
      const cell = cellAt(game.tray, { x, y: top + row });
      return cell === null ? "." : signOf(moods.get(cell.id));
    }).join(""),
  );
}

/** Returns the sign of a look, by `SIGNS`. */
function signOf(mood: Mood | undefined): string {
  return SIGNS[`${mood?.face} ${mood?.gaze.x},${mood?.gaze.y}`] ?? "?";
}

describe("the design's storyboards", () => {
  it("where-it-lands: has the fuzzballs the clump will land on look up from each place, smiling where it will fit snug", () => {
    const played = playScene("where-it-lands");
    const { game } = played;
    for (let row = 0; row < 9; row++) {
      fall(game);
    }
    const overAStep = pictureAt("where-it-lands", played, 1000);
    move(game, 1);
    const overARun = pictureAt("where-it-lands", played, 2000);
    move(game, 1);
    move(game, 1);
    const overABump = pictureAt("where-it-lands", played, 3000);
    move(game, -1);
    move(game, -1);
    move(game, -1);
    turn(game, 1);
    move(game, -1);
    const overTheWell = pictureAt("where-it-lands", played, 4000);

    expect([overAStep, overARun, overABump, overTheWell]).toEqual([
      ["........", "oo....o.", "oo.nnoo.", ">>>>>>>."],
      ["........", "oo....o.", "oo.^^^o.", ">>>>>>>."],
      ["........", "oo....n.", "oo.oooo.", ">>>>>>>."],
      ["........", "oo....o.", "oo.oooo.", ">>^>>>>."],
    ]);
  });

  it("looking: has the rows 1 short look at their gaps, and none doze, at 200 ms", () => {
    const played = playScene("looking");

    const picture = pictureAt("looking", played, 200);

    expect(picture).toEqual([
      "........",
      "....o...",
      "oo.oooo.",
      ">>^>.<<<",
      "oo.ooo.o",
      "o.oooo.o",
      ">>>>>>.<",
      "o.oo.ooo",
    ]);
  });

  it("looking: has those under 2 others doze once 18 s have gone by, at 19.2 s", () => {
    const played = playScene("looking");

    const picture = pictureAt("looking", played, 19200);

    expect(picture).toEqual([
      "........",
      "....o...",
      "oo.oooo.",
      ">>^>.<<<",
      "zz.zoz.o",
      "z.ozoz.z",
      ">>>>>>.<",
      "z.zz.zoz",
    ]);
  });

  it("looking: keeps them dozing as the clump dropped at 19.2 s lands away from them, at 19.5 s", () => {
    const played = playScene("looking");
    dropAt(played, 19200);

    const picture = pictureAt("looking", played, 19500);

    expect(picture).toEqual([
      "..n.....",
      "..o.o...",
      ">>>>>>>.",
      ">>>>.<<<",
      "zz.zoz.o",
      "z.ozoz.z",
      ">>>>>>.<",
      "z.zz.zoz",
    ]);
  });

  it("near-the-rim: has the top 2 rows worry, and the rest look at their gaps, at 300 ms", () => {
    const played = playScene("near-the-rim");

    const picture = pictureAt("near-the-rim", played, 300);

    expect(picture).toEqual([
      "..w.....",
      "..ww.w..",
      ".<<<<<<<",
      ".<<<<<<<",
      "^>>>>>>.",
      ">>>>.<<<",
      ">>>>>>.<",
      ">.<<<<<<",
      ">>>>>.<<",
      ">>>>.<<<",
      ">>>>.<<<",
      ">.<<<<<<",
      ">>>>>.<<",
    ]);
  });

  it("near-the-rim: tells nothing of the next clump while the 2 rows the stick dropped at 300 ms fills clear, at 500 ms", () => {
    const played = playScene("near-the-rim");
    dropAt(played, 300);

    const picture = pictureAt("near-the-rim", played, 500);

    expect(picture).toEqual([
      "........",
      "........",
      "o.o.....",
      "o.oo.o..",
      ">>>>>>>.",
      ">>>>.<<<",
      ">>>>>>.<",
      ">.<<<<<<",
      ">>>>>.<<",
      ">>>>.<<<",
      ">>>>.<<<",
      ">.<<<<<<",
      ">>>>>.<<",
    ]);
  });

  it("near-the-rim: has none worry once out of danger, and tells where the next clump lands, at 1.2 s", () => {
    const played = playScene("near-the-rim");
    dropAt(played, 300);

    const picture = pictureAt("near-the-rim", played, 1200);

    expect(picture).toEqual([
      "........",
      "........",
      "o.n.....",
      "o.oo.o..",
      ">>>>>>>.",
      ">>>>.<<<",
      ">>>>>>.<",
      ">.<<<<<<",
      ">>>>>.<<",
      ">>>>.<<<",
      ">>>>.<<<",
      ">.<<<<<<",
      ">>>>>.<<",
    ]);
  });
});

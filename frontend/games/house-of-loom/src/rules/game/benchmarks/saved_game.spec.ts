import { itemAt, recordOf } from "@fz/core/records";
import { SIM_TIMEOUT_MS, described } from "@fz/core/testing";
import { lookOf } from "../../../testing/looks";
import { decorOf } from "../../../testing/rooms";
import { ROOM_IDS } from "../../catalog/rooms";
import type { House } from "../../house/decor";
import { readProgress } from "../../visits/saved_progress";
import { keyOf } from "../../visits/visit";
import { VISITS } from "../../visits/visits";
import { gameBegun } from "../act";
import type { Game, Progress } from "../game";
import { readSavedGame, savedGameOf } from "../saved_game";

/** How many times a round the game is taken up. */
const READS = 50;

/** How many rounds are timed, after one that warms the code up. */
const ROUNDS = 5;

/** Every room of the house with a thing in every spot, each dyed and each lamp lit. */
const FULL_HOUSE: House = recordOf(ROOM_IDS, () =>
  decorOf({
    walls: { id: "dots", dye: "gold" },
    floor: { id: "carpet", dye: "teal" },
    window: { id: "moonWindow", dye: "pink" },
    hanging: { id: "clock", dye: "pink" },
    above: { id: "chandelier", dye: "lime", lit: true },
    rug: { id: "starRug", dye: "coral" },
    big: { id: "bed", dye: "teal" },
    corner: { id: "jackLantern", dye: "lime", lit: true },
  }),
);

/** The progress of a game with every star of every visit. */
const EVERY_STAR: Progress = {
  stars: Object.fromEntries(VISITS.map(({ data }) => [keyOf(data), 3])),
  woven: undefined,
};

/** The most a game keeps: a look in every slot, each dyed, with 8 clingers, in the full house, the last visit in play. */
const FULLEST: Game = {
  ...gameBegun(FULL_HOUSE),
  progress: EVERY_STAR,
  visit: {
    visit: keyOf(itemAt(VISITS, VISITS.length - 1).data),
    arrived: lookOf({ hat: "crown" }),
  },
  look: lookOf({
    cut: "curly",
    dye: "violet",
    pattern: "dipped",
    second: "gold",
    charge: 3,
    hat: { id: "crown", dye: "pink" },
    glasses: { id: "goggles", dye: "teal" },
    neck: { id: "scarf", dye: "lime" },
    face: { id: "cheeks", dye: "coral" },
    seat: { id: "cushion", dye: "gold" },
    clingers: [
      "daisy",
      "leaf",
      "star",
      "moon",
      "bow",
      "heart",
      "shell",
      "bolt",
    ],
    backdrop: "party",
  }),
};

/** Returns the times, in milliseconds, a game takes to be taken up from the text storage holds of it and of its progress, each round's after one that warms the code up. */
function timesOf(game: string, progress: string): readonly number[] {
  const times: number[] = [];
  for (let round = 0; round <= ROUNDS; round++) {
    for (let read = 0; read < READS; read++) {
      const before = performance.now();
      readSavedGame(
        JSON.parse(game) as Readonly<Record<string, unknown>>,
        readProgress(JSON.parse(progress)),
      );
      if (round > 0) times.push(performance.now() - before);
    }
  }
  return times;
}

// Printed, not held to a number, since a runner times nothing alike twice:
// the plan's budget for a reload to bring the look back is 50 ms at the
// 99th percentile.
describe("readSavedGame's time", { timeout: SIM_TIMEOUT_MS }, () => {
  it("is printed at its median and 99th percentile for the fullest game and its progress, taken up as the page loads again", () => {
    const times = timesOf(
      JSON.stringify(savedGameOf(FULLEST)),
      JSON.stringify(EVERY_STAR),
    );
    console.log(
      `readSavedGame(): ${described(times)} over ${String(times.length)} reads of the fullest game and its progress`,
    );

    expect(times).toHaveLength(READS * ROUNDS);
  });
});

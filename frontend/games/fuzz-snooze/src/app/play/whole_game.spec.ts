// Recorded games played through the service, a frame to each step: what
// stands between a frame and the rules, and what is said and kept of a game,
// is held to here from its first key to Try again.

import { isSignal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { AnnouncerService } from "@fz/ui/announcer";
import type { FieldEvent } from "../../rules/field/events";
import { SPEEDS, type Speed } from "../../rules/speed";
import { STEP_MS } from "../../rules/stepper";
import { STILL } from "../../rules/you/steer";
import {
  type RecordedGame,
  type RecordedMark,
  recordedGame,
  steersIn,
  wordOf,
} from "../../testing/replay";
import { PINNED_FEEL } from "../../view/feel";
import { SettingsService } from "../settings/settings.service";
import { RecordsService } from "../stats/records.service";
import { GameService } from "./game.service";

/** Hears an event, and does nothing with it. */
const unheard = (): void => undefined;

/** Returns the game a player new to the game played at a speed. */
function gameAt(speed: Speed): RecordedGame {
  return recordedGame("New", speed);
}

/** Returns how a recorded game stood at its end. */
function endOf({ marks }: RecordedGame): RecordedMark {
  const end = marks.at(-1);
  if (!end) throw new Error("The recorded game has no end.");
  return end;
}

/** Returns all that happened in a recorded game, in order, as its marks write it. */
function eventsOf({ marks }: RecordedGame): string {
  return marks
    .map(({ events }) => events)
    .filter((events) => events !== "")
    .join(" ");
}

/** Returns the service with a recorded game's field on the board, at its speed and from its seed, waiting for the first key. */
function boardOf({ speed, seed }: RecordedGame): GameService {
  TestBed.configureTestingModule({
    providers: [
      // Drawn in the middle of the seed's share of the numbers from 0 to 1.
      { provide: GAME_RANDOM, useValue: () => (seed + 0.5) / 2 ** 32 },
    ],
  });
  TestBed.inject(SettingsService).update({ speed });
  return TestBed.inject(GameService);
}

/** Plays a recorded game on the board by the keys held in each step, and returns, in order, the events the scene heard and all that a screen reader was told. */
function play(
  game: GameService,
  recorded: RecordedGame,
): { heard: string[]; told: string[] } {
  const announcer = TestBed.inject(AnnouncerService);
  const heard: string[] = [];
  const told: string[] = [];
  const hear = (event: Readonly<FieldEvent>): void => {
    heard.push(wordOf(event, game.frame().field.steps));
  };
  for (const steer of steersIn(recorded)) {
    game.tick(STEP_MS, steer, hear);
    const words = announcer.message();
    if (words !== told.at(-1) && words !== "") told.push(words);
  }
  return { heard, told };
}

describe("a whole game", () => {
  it.each(SPEEDS)(
    "plays at %s from its first key to its end as the rules alone play it",
    (speed) => {
      const recorded = gameAt(speed);
      const game = boardOf(recorded);

      const { heard } = play(game, recorded);

      const { wave, steps, score } = game.frame().field;
      const end = endOf(recorded);
      expect({
        outcome: game.outcome(),
        wave,
        steps,
        score,
        heard: heard.join(" "),
      }).toEqual({
        outcome: "over",
        wave: end.wave,
        steps: end.step,
        score: end.score,
        heard: eventsOf(recorded),
      });
    },
  );

  it.each(SPEEDS)(
    "has a screen reader told of each wave at %s, and of the end",
    (speed) => {
      const recorded = gameAt(speed);
      const game = boardOf(recorded);

      const { told } = play(game, recorded);

      const { wave, score } = endOf(recorded);
      const waves = told.join(" ").match(/Wave \d+,/g);
      expect(waves).toEqual(
        Array.from({ length: wave }, (_, before) => `Wave ${before + 1},`),
      );
      expect(told.at(-1)).toBe(
        `Game over. A sleepyhead landed on wave ${wave}. Score ${score.toLocaleString("en-US")}.`,
      );
    },
  );

  it.each(SPEEDS)(
    "is the best at %s once over, under its card until Try again starts another",
    async (speed) => {
      const recorded = gameAt(speed);
      const { wave, score } = endOf(recorded);
      const game = boardOf(recorded);
      play(game, recorded);
      game.tick(PINNED_FEEL.endCardMs, STILL, unheard);
      const ended = { card: game.resultOpen(), ...game.lastEnd() };

      await game.newGame();

      expect({
        ended,
        records: TestBed.inject(RecordsService).records()[speed],
        next: {
          outcome: game.outcome(),
          card: game.resultOpen(),
          best: game.best(),
          speed: game.frame().field.speed,
          score: game.frame().field.score,
        },
      }).toEqual({
        ended: { card: true, wave, score, newBest: true },
        records: { best: score, played: 1 },
        next: { outcome: "ready", card: false, best: score, speed, score: 0 },
      });
    },
  );

  it("changes no signal as the field alone moves on", () => {
    const game = TestBed.inject(GameService);
    const slidingAlong = { ...STILL, way: 1 } as const;
    game.tick(STEP_MS, slidingAlong, unheard);
    // Every signal the service holds, rather than a list of those it shows, so
    // that one added later is held to this too.
    const signals = Object.values(game).filter(isSignal);
    const before = signals.map((signal) => signal());

    for (let frame = 0; frame < 30; frame++) {
      game.tick(STEP_MS, slidingAlong, unheard);
    }

    const changed = signals.filter((signal, at) => signal() !== before[at]);
    expect(signals).toEqual(expect.arrayContaining([game.outcome, game.best]));
    expect({ steps: game.frame().field.steps, changed }).toEqual({
      steps: 31,
      changed: [],
    });
  });
});

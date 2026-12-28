import { TestBed } from "@angular/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import { AnnouncerService } from "@fz/ui/announcer";
import { ConfirmService } from "@fz/ui/confirm";
import { DialogComponent } from "@fz/ui/dialog";
import { itemAt } from "@fz/core/records";
import { render } from "@testing-library/angular";
import { nodOffMs } from "../../rules/beats/beats";
import type { Clump } from "../../rules/clumps/clump";
import { entryOf } from "../../rules/game/arrival";
import type { Game } from "../../rules/game/game";
import { SHAKE_COST } from "../../rules/game/scoring";
import { levelFor } from "../../rules/game/levels";
import { shownGame } from "../../rules/game/shown";
import type { PlayEvent } from "../../rules/play/events";
import { describeEvent, shapeWords } from "../../rules/run/describe";
import { PINNED_TIMING } from "../../rules/timing";
import { COLUMNS, ROWS } from "../../rules/tray/tray";
import { gameOn } from "../../testing/game_on";
import { goldenGamesOf } from "../../testing/golden";
import { goldenScript } from "../../testing/replay";
import { TuningService } from "../debug/tuning.service";
import { SettingsService } from "../settings/settings.service";
import type { Records } from "../stats/records";
import { RecordsService } from "../stats/records.service";
import { COUNT_STEP_MS } from "./countdown";
import { GameService } from "./game.service";
import { goldenSeed, playScripted } from "./testing/scripted";

/** A short golden game of the new player's, which shakes once and reaches level 3 in its 79 rests. */
const SHORT = itemAt(goldenGamesOf("new"), 5);

/** A square over the two rows' gap at the right of `fillingTwo()`'s tray. */
const FILLING: Clump = { shape: "square", turn: 0, at: { x: 6, y: 0 } };

/** Returns the game, its board drawn. */
function drawnGame(): GameService {
  const game = TestBed.inject(GameService);
  game.setDrawn(true);
  return game;
}

/** Returns the game in play, its board drawn. */
function playingGame(): GameService {
  const game = drawnGame();
  game.command("go");
  return game;
}

/** Moves a game on by a frame's time, hearing nothing of its events. */
function tickFor(game: GameService, deltaMs: number): void {
  game.tick(deltaMs, () => undefined);
}

/** Returns the game paused in play, its board drawn, the sounds it asked for so far taken. */
function pausedGame(): GameService {
  const game = playingGame();
  game.pause();
  game.takeSounds();
  return game;
}

/** Returns the game counting back into play from 3, the sounds it asked for so far taken. */
function countingGame(): GameService {
  const game = pausedGame();
  game.resume();
  game.takeSounds();
  return game;
}

/** How long a frame of the board takes, as a spec plays one. */
const FRAME_MS = 16;

/** Moves a game on, a frame of `FRAME_MS` at a time, for about so long, handing `hear` each event. */
function playFor(
  game: GameService,
  ms: number,
  hear: (event: PlayEvent) => void = () => undefined,
): void {
  for (let played = 0; played < ms; played += FRAME_MS) {
    game.tick(FRAME_MS, hear);
  }
}

/** Plays out the count back into play, a frame for each of its numbers' steps. */
function countOut(game: GameService): void {
  tickFor(game, COUNT_STEP_MS);
  tickFor(game, COUNT_STEP_MS);
  tickFor(game, COUNT_STEP_MS);
}

/** Returns a game well under way: a row of the floor all but full, a tee in play, and 1,200 points. */
function underWay(): Game {
  const game = gameOn(["11.11111"], entryOf("tee"));
  game.score = 1200;
  return game;
}

/**
 * Returns a game whose square, dropped, fills two rows: its floor's two
 * rows are full but for their last two squares, its meter a row's static
 * short of full, with so many rows cleared before.
 */
function fillingTwo(rows: number): Game {
  const game = gameOn(["111111..", "111111.."], FILLING);
  game.rows = rows;
  game.level = levelFor(rows);
  game.static = SHAKE_COST - 1;
  return game;
}

/** A square on the floor of an empty tray, its settle to count down. */
const ON_FLOOR: Clump = { shape: "square", turn: 0, at: { x: 3, y: 14 } };

/** A square two rows over the floor of an empty tray. */
const OVER_FLOOR: Clump = { shape: "square", turn: 0, at: { x: 3, y: 12 } };

/** A stick of 4 standing in column 4, from the sky's last row to the top of a column of 11 under it. */
const TOWER: Clump = { shape: "stick-4", turn: 1, at: { x: 1, y: 1 } };

/**
 * How long after its drop the last rest's beats end, and with them the
 * game, as the rules' spec of the game's end has it.
 */
const LAST_REST_ENDS_MS = 90;

/** Returns a game of so many points whose clump in play, dropped, leaves the next no room to come in. */
function lastRest(score: number): Game {
  const game = gameOn(
    Array.from({ length: 11 }, () => "...1...."),
    TOWER,
  );
  game.next = "square";
  game.score = score;
  return game;
}

/**
 * Returns a game whose clump in play, tucked into the empty pocket, brings
 * in the next shape with no room, as the sky's middle is full: a square
 * beside the pile in the sky's two rows.
 */
function pocketEnds(): Game {
  return gameOn(
    ["..1111..", "..1111..", ...Array.from({ length: 14 }, () => "........")],
    { shape: "square", turn: 0, at: { x: 0, y: 8 } },
  );
}

/** Returns the game in play on a game taken up, its count played out. */
function playingOn(left: Game): GameService {
  const game = drawnGame();
  game.takeUp(left);
  game.resume();
  countOut(game);
  return game;
}

/**
 * Returns the game in play on a game taken up, its last clump dropped and
 * played on for so long, the sounds it asked for before the drop taken.
 */
function droppedLast(left: Game, ms: number): GameService {
  const game = playingOn(left);
  game.takeSounds();
  game.command({ type: "drop" });
  playFor(game, ms);
  return game;
}

/** Returns the records as they stand. */
function records(): Records {
  return TestBed.inject(RecordsService).records();
}

/** Returns what the announcer says now. */
function said(): string {
  return TestBed.inject(AnnouncerService).message();
}

/** Moves a game on by a frame's time, and returns the events it heard. */
function heardIn(game: GameService, deltaMs: number): PlayEvent["type"][] {
  const heard: PlayEvent["type"][] = [];
  game.tick(deltaMs, (event) => heard.push(event.type));
  return heard;
}

/** Moves a game on, a frame of `FRAME_MS` at a time, for about so long, and returns the events it heard. */
function heardOver(game: GameService, ms: number): PlayEvent["type"][] {
  const heard: PlayEvent["type"][] = [];
  playFor(game, ms, (event) => heard.push(event.type));
  return heard;
}

/** Turns Relaxed on or off, as the setting is changed with no question, and lets the game hear of it. */
async function setRelaxed(on: boolean): Promise<void> {
  await TestBed.inject(SettingsService).setRelaxed(on, false);
  TestBed.tick();
}

/** Returns the column of the clump in play's box, as the rules show it. */
function clumpColumn(game: GameService): number | undefined {
  return game.shownNow().clump?.at.x;
}

describe("GameService", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_RANDOM, useValue: () => 0.5 }],
    });
  });

  describe("a new game", () => {
    it("waits for Play under the start card, its tray shown empty", () => {
      const game = TestBed.inject(GameService);

      expect({
        outcome: game.outcome(),
        card: game.card(),
        squares: game.shown().tray.length,
        filled: game.shown().tray.filter((cell) => cell !== null),
      }).toEqual({
        outcome: "ready",
        card: { what: "start" },
        squares: COLUMNS * ROWS,
        filled: [],
      });
    });

    it("says nothing on the line", () => {
      expect(TestBed.inject(GameService).line()).toBeNull();
    });

    it("lets neither Pocket nor Shake be used before play", () => {
      const game = TestBed.inject(GameService);

      expect([game.canPocket(), game.canShake()]).toEqual([false, false]);
    });

    it("asks first while a game is under way, and starts afresh once told to", async () => {
      const game = playingGame();

      const started = game.newGame();
      TestBed.inject(ConfirmService).accept();

      expect({ started: await started, outcome: game.outcome() }).toEqual({
        started: true,
        outcome: "ready",
      });
    });

    it("keeps the game under way when the question is cancelled", async () => {
      const game = playingGame();

      const started = game.newGame();
      TestBed.inject(ConfirmService).cancel();

      expect({ started: await started, outcome: game.outcome() }).toEqual({
        started: false,
        outcome: "playing",
      });
    });
  });

  describe("play", () => {
    it("starts at Play, the card gone, once the board is drawn", () => {
      const game = playingGame();

      expect({ outcome: game.outcome(), card: game.card() }).toEqual({
        outcome: "playing",
        card: null,
      });
    });

    it("waits for the board to be drawn before it starts", () => {
      const game = TestBed.inject(GameService);
      game.setDrawn(false);

      game.command("go");

      expect(game.outcome()).toBe("ready");
    });

    it("pauses under the paused card", () => {
      const game = playingGame();

      game.command("toggle");

      expect({ outcome: game.outcome(), card: game.card() }).toEqual({
        outcome: "paused",
        card: { what: "paused" },
      });
    });
  });

  describe("the game shown", () => {
    it("shows the shell the clump where it was as it moves, and the scene where it is", () => {
      const game = playingGame();
      tickFor(game, FRAME_MS);
      const column = clumpColumn(game) ?? 0;

      game.command({ type: "move", by: -1 });
      tickFor(game, FRAME_MS);

      expect({
        shell: game.shown().clump?.at.x,
        scene: clumpColumn(game),
      }).toEqual({ shell: column, scene: column - 1 });
    });

    it("shows the shell the shape tucked into the pocket", () => {
      const game = playingGame();
      tickFor(game, FRAME_MS);
      const shape = game.shownNow().clump?.shape;

      game.command({ type: "pocket" });
      tickFor(game, FRAME_MS);

      expect(game.shown().pocket).toBe(shape);
    });

    it("shows the shell the game anew as the clump comes to rest", () => {
      const game = playingGame();
      tickFor(game, FRAME_MS);

      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);

      expect(game.shown()).toBe(game.shownNow());
    });

    it("shows the scene the clump settling in a game taken up with it on the pile", () => {
      const game = drawnGame();

      game.takeUp(gameOn([], ON_FLOOR));

      expect(game.shownNow().settling).toBe(true);
    });

    it("shows the scene the clump settling once it comes down onto the pile", () => {
      const game = playingOn(gameOn([], OVER_FLOOR));

      game.command({ type: "hold", way: "down" });
      playFor(game, 10 * FRAME_MS);

      expect(game.shownNow().settling).toBe(true);
    });

    it("shows the scene the settle stopped as Relaxed holds the clump in a relaxed game, leaving the shell as it was, though no event tells of it", async () => {
      const left = gameOn([], ON_FLOOR);
      left.relaxed = true;
      const game = playingOn(left);
      tickFor(game, FRAME_MS);
      const shell = game.shown();

      await setRelaxed(true);
      tickFor(game, FRAME_MS);

      expect({ scene: game.shownNow().settling, shell: game.shown() }).toEqual({
        scene: false,
        shell,
      });
    });

    it("shows the shell Relaxed turned on as it holds the clump on the pile, though no event tells of it", async () => {
      const game = playingOn(gameOn([], ON_FLOOR));
      tickFor(game, FRAME_MS);

      await setRelaxed(true);
      const heard = heardIn(game, FRAME_MS);

      expect({ heard, relaxed: game.shown().relaxed }).toEqual({
        heard: [],
        relaxed: true,
      });
    });

    it("shows the relaxed best at once as Relaxed is turned on with the clump in the air, though no event tells of it", async () => {
      TestBed.inject(RecordsService).recordEnd(2000, false);
      const game = playingGame();
      tickFor(game, FRAME_MS);

      await setRelaxed(true);
      const heard = heardIn(game, FRAME_MS);

      expect({ heard, best: game.best() }).toEqual({ heard: [], best: 0 });
    });
  });

  describe("a pause", () => {
    it("says the game is paused, with the score", () => {
      const game = playingGame();

      game.pause();

      expect(TestBed.inject(AnnouncerService).message()).toBe(
        "Paused. Score 0. Press Enter to resume.",
      );
    });

    it("lets go of a way held, so the clump doesn't slide on once the game goes on", () => {
      const game = playingGame();
      game.command({ type: "hold", way: "left" });
      tickFor(game, 16);
      const held = clumpColumn(game);

      game.pause();
      game.resume();
      countOut(game);
      playFor(game, 500);

      expect(clumpColumn(game)).toBe(held);
    });
  });

  describe("the count back into play", () => {
    it("shows 3 at Resume, the run in play", () => {
      const game = pausedGame();

      game.resume();

      expect({ outcome: game.outcome(), card: game.card() }).toEqual({
        outcome: "playing",
        card: { what: "counting", count: 3 },
      });
    });

    it("counts 2, then 1, a number at each step", () => {
      const game = countingGame();

      tickFor(game, COUNT_STEP_MS);
      const two = game.card();
      tickFor(game, COUNT_STEP_MS);

      expect([two, game.card()]).toEqual([
        { what: "counting", count: 2 },
        { what: "counting", count: 1 },
      ]);
    });

    it("goes on with the game once it is done, saying so", () => {
      const game = countingGame();

      countOut(game);

      expect({
        card: game.card(),
        said: TestBed.inject(AnnouncerService).message(),
      }).toEqual({ card: null, said: "Resumed." });
    });

    it("stands the play still while it counts", () => {
      const game = countingGame();

      countOut(game);

      expect(game.playMs()).toBe(0);
    });

    it("takes no move while it counts", () => {
      const game = countingGame();
      const before = clumpColumn(game);

      game.command({ type: "move", by: 1 });
      countOut(game);
      tickFor(game, 16);

      expect(clumpColumn(game)).toBe(before);
    });

    it("keeps a hold made while it counts for when the game goes on", () => {
      const game = countingGame();
      const before = clumpColumn(game) ?? 0;

      game.command({ type: "hold", way: "left" });
      countOut(game);
      tickFor(game, 16);

      expect(clumpColumn(game)).toBe(before - 1);
    });

    it("lets the clump move only once it is done", () => {
      const game = countingGame();
      const moving = [game.moving()];

      countOut(game);

      expect([...moving, game.moving()]).toEqual([false, true]);
    });

    it("lets neither Pocket nor Shake be used while it counts", () => {
      const game = countingGame();

      expect([game.canPocket(), game.canShake()]).toEqual([false, false]);
    });

    it.each(["pause", "toggle"] as const)(
      "pauses again at %s while it counts",
      (command) => {
        const game = countingGame();
        tickFor(game, COUNT_STEP_MS);

        game.command(command);

        expect({ outcome: game.outcome(), card: game.card() }).toEqual({
          outcome: "paused",
          card: { what: "paused" },
        });
      },
    );

    it("doesn't start at Resume while the game is in play", () => {
      const game = playingGame();
      game.takeSounds();

      game.resume();

      expect({ card: game.card(), sounds: game.takeSounds() }).toEqual({
        card: null,
        sounds: [],
      });
    });

    it("counts from 3 again at Resume after it was paused", () => {
      const game = countingGame();
      tickFor(game, COUNT_STEP_MS);
      game.pause();

      game.resume();

      expect(game.card()).toEqual({ what: "counting", count: 3 });
    });
  });

  describe("the cards' sounds", () => {
    it("start a game at Play with the start sound", () => {
      const game = drawnGame();

      game.command("go");

      expect(game.takeSounds()).toEqual(["start"]);
    });

    it("pause with the pause sound", () => {
      const game = playingGame();
      game.takeSounds();

      game.pause();

      expect(game.takeSounds()).toEqual(["pause"]);
    });

    it("count each number with the count sound, and go on with the resume sound", () => {
      const game = pausedGame();

      game.resume();
      const three = game.takeSounds();
      tickFor(game, COUNT_STEP_MS);
      const two = game.takeSounds();
      tickFor(game, COUNT_STEP_MS);
      const one = game.takeSounds();
      tickFor(game, COUNT_STEP_MS);

      expect([three, two, one, game.takeSounds()]).toEqual([
        ["count"],
        ["count"],
        ["count"],
        ["resume"],
      ]);
    });

    it("are each taken once", () => {
      const game = drawnGame();
      game.command("go");
      game.takeSounds();

      expect(game.takeSounds()).toEqual([]);
    });

    it("come as the same empty list from frame to frame where none were asked for", () => {
      const game = playingGame();
      game.takeSounds();

      const first = game.takeSounds();
      tickFor(game, FRAME_MS);

      expect(game.takeSounds()).toBe(first);
    });
  });

  describe("the line under the board", () => {
    it("shows Shake ready as a rest fills the meter", () => {
      const game = playingOn(fillingTwo(0));

      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);

      expect(game.line()).toBe("Shake ready");
    });

    it("shows the level a rest reaches, after the meter it fills", () => {
      const game = playingOn(fillingTwo(8));

      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);

      expect(game.line()).toBe("Level 2, new shapes");
    });

    it("holds what a rest showed while the clump falls on", () => {
      const game = playingOn(fillingTwo(0));
      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);

      playFor(game, 3000);

      expect(game.line()).toBe("Shake ready");
    });

    it("shows nothing once the pile is shaken", () => {
      const game = playingOn(fillingTwo(0));
      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);

      game.command({ type: "shake" });
      playFor(game, 3000);

      expect(game.line()).toBeNull();
    });

    it("shows nothing once the next rest shows nothing", () => {
      const game = playingOn(fillingTwo(0));
      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);
      playFor(game, 3000);

      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);

      expect(game.line()).toBeNull();
    });

    it("shows nothing as a new game begins", async () => {
      const game = playingOn(fillingTwo(0));
      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);
      game.pause();

      const started = game.newGame();
      TestBed.inject(ConfirmService).accept();
      await started;

      expect(game.line()).toBeNull();
    });
  });

  describe("the announcer", () => {
    it("says the first clump, a tee from this seed, as the game starts", () => {
      const game = playingGame();

      tickFor(game, FRAME_MS);

      expect(said()).toBe("Tee.");
    });

    it("says what a frame's events did together, a sentence each", () => {
      const left = fillingTwo(8);
      const coming = shapeWords(left.next);
      const game = playingOn(left);

      game.command({ type: "drop" });
      tickFor(game, FRAME_MS);

      expect(said()).toBe(
        `2 rows, 300 points. Shake ready. Level 2, new shapes. ${coming}.`,
      );
    });

    it("says nothing of a frame whose events say nothing", () => {
      const game = playingOn(underWay());

      game.command({ type: "move", by: 1 });
      tickFor(game, FRAME_MS);

      expect(said()).toBe("Resumed.");
    });

    it("says every event's words once, over a whole game", () => {
      TestBed.overrideProvider(GAME_RANDOM, { useValue: goldenSeed(SHORT) });
      const game = playingGame();

      const frames = playScripted(
        game,
        TestBed.inject(AnnouncerService),
        goldenScript(SHORT),
      );

      const saidInFrames = frames.map(({ said: words }) =>
        words === null ? [] : words.split(/(?<=\.) /),
      );
      const words = frames.flatMap(({ events }) =>
        events.flatMap((event) => {
          const described = describeEvent(event);
          return described === null ? [] : [`${described}.`];
        }),
      );
      const heard = new Set(
        frames.flatMap(({ events }) => events.map(({ type }) => type)),
      );
      expect({
        ended: game.ended(),
        shook: heard.has("shook"),
        levelled: heard.has("level"),
        saidTogether: saidInFrames.some(({ length }) => length >= 2),
        sentences: saidInFrames.flat(),
      }).toEqual({
        ended: true,
        shook: true,
        levelled: true,
        saidTogether: true,
        sentences: words,
      });
    });
  });

  describe("Relaxed", () => {
    it("plays a game started with it on relaxed, the clump never falling on its own", async () => {
      await setRelaxed(true);
      const game = playingGame();

      const heard = heardOver(game, 3000);

      expect({
        relaxed: game.game().relaxed,
        fell: heard.includes("stepped"),
      }).toEqual({
        relaxed: true,
        fell: false,
      });
    });

    it("plays a game in play relaxed once it is turned on", async () => {
      const game = playingGame();
      tickFor(game, FRAME_MS);

      await setRelaxed(true);
      const heard = heardOver(game, 3000);

      expect({
        relaxed: game.game().relaxed,
        fell: heard.includes("stepped"),
      }).toEqual({
        relaxed: true,
        fell: false,
      });
    });

    it("lets the clump fall again once it is turned off, the game still a relaxed one", async () => {
      await setRelaxed(true);
      const game = playingGame();
      tickFor(game, FRAME_MS);

      await setRelaxed(false);
      const heard = heardOver(game, 3000);

      expect({
        relaxed: game.game().relaxed,
        fell: heard.includes("stepped"),
      }).toEqual({
        relaxed: true,
        fell: true,
      });
    });

    it("leaves a paused game relaxed for being turned on, though turned off before it goes on", async () => {
      const game = pausedGame();
      await setRelaxed(true);
      await setRelaxed(false);

      game.resume();
      countOut(game);
      tickFor(game, FRAME_MS);

      expect(game.game().relaxed).toBe(true);
    });

    it("leaves a game unrelaxed for being turned on and off before Play", async () => {
      const game = drawnGame();
      await setRelaxed(true);
      await setRelaxed(false);

      game.resume();
      tickFor(game, FRAME_MS);

      expect(game.game().relaxed).toBe(false);
    });

    it("plays a game taken up relaxed while it is on", async () => {
      await setRelaxed(true);

      const game = playingOn(underWay());
      tickFor(game, FRAME_MS);

      expect(game.game().relaxed).toBe(true);
    });

    it("plays each new game relaxed while it is on", async () => {
      await setRelaxed(true);
      const game = playingGame();
      tickFor(game, FRAME_MS);
      game.pause();
      const started = game.newGame();
      TestBed.inject(ConfirmService).accept();
      await started;

      game.resume();
      tickFor(game, FRAME_MS);

      expect(game.game().relaxed).toBe(true);
    });

    it("takes no relax command from the board", () => {
      const game = playingGame();

      game.command({ type: "relax", on: true });
      tickFor(game, FRAME_MS);

      expect(game.game().relaxed).toBe(false);
    });
  });

  describe("a game taken up", () => {
    it("waits under the paused card, showing the game as it was left", () => {
      const game = drawnGame();
      const left = underWay();

      game.takeUp(left);

      expect({
        outcome: game.outcome(),
        card: game.card(),
        shown: game.shown(),
      }).toEqual({
        outcome: "paused",
        card: { what: "paused" },
        shown: shownGame(left),
      });
    });

    it("says it is paused, with its score", () => {
      const game = drawnGame();

      game.takeUp(underWay());

      expect(TestBed.inject(AnnouncerService).message()).toBe(
        "Paused. Score 1,200. Press Enter to resume.",
      );
    });

    it("counts as a game begun", () => {
      const game = drawnGame();

      game.takeUp(underWay());

      expect(game.runs()).toBe(1);
    });

    it("plays on with no clump coming in, the one in play being in already", () => {
      const game = drawnGame();
      game.takeUp(underWay());
      game.resume();
      countOut(game);

      expect(heardIn(game, FRAME_MS)).not.toContain("arrived");
    });

    it("is the game in play", () => {
      const game = drawnGame();
      const left = underWay();

      game.takeUp(left);

      expect(game.game()).toBe(left);
    });
  });

  describe("a reported game", () => {
    it("is taken up at once while no game is under way", async () => {
      const game = drawnGame();
      const reported = underWay();

      const loaded = await game.load(reported, false);

      expect({
        loaded,
        game: game.game(),
        outcome: game.outcome(),
        asked: TestBed.inject(ConfirmService).isOpen(),
      }).toEqual({
        loaded: true,
        game: reported,
        outcome: "paused",
        asked: false,
      });
    });

    it("is loaded over, under its card, where it was over", async () => {
      const game = drawnGame();
      const reported = underWay();
      reported.over = true;

      await game.load(reported, false);

      expect({
        game: game.game(),
        outcome: game.outcome(),
        card: game.card(),
        resultOpen: game.resultOpen(),
      }).toEqual({
        game: reported,
        outcome: "over",
        card: null,
        resultOpen: true,
      });
    });

    it("shows its own score as the best, where it was over and beat the player's", async () => {
      TestBed.inject(RecordsService).recordEnd(1000, false);
      const game = drawnGame();
      const reported = underWay();
      reported.over = true;

      await game.load(reported, false);

      expect({ best: game.best(), newBest: game.newBest() }).toEqual({
        best: 1200,
        newBest: false,
      });
    });

    it("leaves the records as they were, where it was over", async () => {
      const game = drawnGame();
      const reported = underWay();
      reported.over = true;

      await game.load(reported, false);

      expect(records()).toEqual({ best: 0, relaxedBest: 0, played: 0 });
    });

    it("leaves the records as they were, where it was played on to its end", async () => {
      const game = drawnGame();
      await game.load(lastRest(500), false);
      game.resume();
      countOut(game);

      game.command({ type: "drop" });
      playFor(game, LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING));

      expect({
        outcome: game.outcome(),
        newBest: game.newBest(),
        records: records(),
      }).toEqual({
        outcome: "over",
        newBest: false,
        records: { best: 0, relaxedBest: 0, played: 0 },
      });
    });

    it("plays a game under way unrelaxed where the report had Relaxed off, the setting on", async () => {
      await setRelaxed(true);
      const game = drawnGame();
      await game.load(underWay(), false);

      game.resume();
      countOut(game);
      tickFor(game, FRAME_MS);

      expect(game.game().relaxed).toBe(false);
    });

    it("plays a game under way relaxed where the report had Relaxed on, the setting off", async () => {
      const game = drawnGame();
      await game.load(underWay(), true);

      game.resume();
      countOut(game);
      tickFor(game, FRAME_MS);

      expect(game.game().relaxed).toBe(true);
    });

    it("is marked as a bug report's", async () => {
      const game = drawnGame();

      await game.load(underWay(), false);

      expect(game.reported()).toBe(true);
    });

    it("is marked no more once a new game begins", async () => {
      const game = drawnGame();
      await game.load(underWay(), false);

      const begun = game.newGame();
      TestBed.inject(ConfirmService).accept();
      await begun;

      expect(game.reported()).toBe(false);
    });

    it("lets a game taken up after it go into the records as it ends", async () => {
      await drawnGame().load(underWay(), false);

      droppedLast(lastRest(500), LAST_REST_ENDS_MS);

      expect(records()).toEqual({ best: 500, relaxedBest: 0, played: 1 });
    });

    it("asks first while a game is under way", () => {
      const game = playingGame();

      void game.load(underWay(), false);

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Load this game?",
        message: "You'll lose the game in progress.",
        confirmLabel: "Load",
        tone: "danger",
      });
    });

    it("is taken up once the player says yes", async () => {
      const game = playingGame();
      const reported = underWay();

      const loaded = game.load(reported, false);
      TestBed.inject(ConfirmService).accept();

      expect({ loaded: await loaded, game: game.game() }).toEqual({
        loaded: true,
        game: reported,
      });
    });

    it("leaves the game under way once the player says no", async () => {
      const game = playingGame();
      const before = game.game();

      const loaded = game.load(underWay(), false);
      TestBed.inject(ConfirmService).cancel();

      expect({
        loaded: await loaded,
        game: game.game(),
        outcome: game.outcome(),
      }).toEqual({ loaded: false, game: before, outcome: "playing" });
    });
  });

  describe("the end", () => {
    it("comes as the last rest's beats end, the score kept as the best", () => {
      const game = droppedLast(lastRest(500), LAST_REST_ENDS_MS);

      expect({ outcome: game.outcome(), records: records() }).toEqual({
        outcome: "over",
        records: { best: 500, relaxedBest: 0, played: 1 },
      });
    });

    it("keeps a relaxed game's score as the relaxed best", () => {
      const left = lastRest(500);
      left.relaxed = true;

      droppedLast(left, LAST_REST_ENDS_MS);

      expect(records()).toEqual({ best: 0, relaxedBest: 500, played: 1 });
    });

    it("keeps the card shut while the pile nods off", () => {
      const game = droppedLast(
        lastRest(500),
        LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING) - FRAME_MS,
      );

      expect({
        outcome: game.outcome(),
        resultOpen: game.resultOpen(),
      }).toEqual({ outcome: "over", resultOpen: false });
    });

    it("opens the card once the pile has nodded off, on a new best with the best sound", () => {
      const game = droppedLast(
        lastRest(500),
        LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING),
      );

      expect({
        resultOpen: game.resultOpen(),
        best: game.best(),
        newBest: game.newBest(),
        sounds: game.takeSounds(),
      }).toEqual({
        resultOpen: true,
        best: 500,
        newBest: true,
        sounds: ["best"],
      });
    });

    it("holds the card's wait, and the best sound, while a dialog is open, and waits out the rest once it closes", async () => {
      const { rerender } = await render(DialogComponent, {
        inputs: { open: false },
      });
      const nodOff = nodOffMs(PINNED_TIMING);
      const game = droppedLast(lastRest(500), LAST_REST_ENDS_MS + nodOff / 2);
      await rerender({ inputs: { open: true } });
      playFor(game, 2 * nodOff);
      const behindDialog = [game.resultOpen(), game.takeSounds()];
      await rerender({ inputs: { open: false } });
      playFor(game, nodOff / 2 - 2 * FRAME_MS);
      const before = game.resultOpen();

      playFor(game, FRAME_MS);

      expect({
        behindDialog,
        before,
        after: [game.resultOpen(), game.takeSounds()],
      }).toEqual({
        behindDialog: [false, []],
        before: false,
        after: [true, ["best"]],
      });
    });

    it("plays on behind a dialog, where the pile nods off, while the card waits", async () => {
      await render(DialogComponent, { inputs: { open: true } });
      const game = droppedLast(
        lastRest(500),
        LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING) / 2,
      );
      const from = game.playMs();

      playFor(game, 10 * FRAME_MS);

      expect(game.playMs() - from).toBe(10 * FRAME_MS);
    });

    it("shows the best a game fell short of, with no best sound", () => {
      TestBed.inject(RecordsService).recordEnd(2000, false);

      const game = droppedLast(
        lastRest(500),
        LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING),
      );

      expect({
        best: game.best(),
        newBest: game.newBest(),
        sounds: game.takeSounds(),
      }).toEqual({ best: 2000, newBest: false, sounds: [] });
    });

    it("shows a relaxed game the relaxed best", () => {
      TestBed.inject(RecordsService).recordEnd(2000, false);
      const left = lastRest(500);
      left.relaxed = true;

      const game = droppedLast(
        left,
        LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING),
      );

      expect({ best: game.best(), newBest: game.newBest() }).toEqual({
        best: 500,
        newBest: true,
      });
    });

    it("shuts the card as a new game begins", async () => {
      const game = droppedLast(
        lastRest(500),
        LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING),
      );

      await game.newGame();

      expect({
        resultOpen: game.resultOpen(),
        newBest: game.newBest(),
      }).toEqual({ resultOpen: false, newBest: false });
    });
  });

  describe("the debug menu's timing", () => {
    it("lets the clump fall by a fall time tuned in the menu from the next frame's first step", () => {
      const game = playingGame();
      playFor(game, 48);

      TestBed.inject(TuningService).tuning.tune("fallFirstMs", 40);
      const heard = heardIn(game, FRAME_MS);

      // It has waited 48 ms toward a fall the pinned timing has at 1,000.
      expect(heard).toContain("stepped");
    });

    it("keeps the card shut while the pile nods off as the menu tuned it", () => {
      const tuning = TestBed.inject(TuningService);
      tuning.tuning.tune("nodOffTailMs", 2000);

      const game = droppedLast(
        lastRest(500),
        LAST_REST_ENDS_MS + nodOffMs(tuning.timing()) - FRAME_MS,
      );

      expect({
        outcome: game.outcome(),
        resultOpen: game.resultOpen(),
      }).toEqual({ outcome: "over", resultOpen: false });
    });

    it("opens the card once the pile has nodded off as the menu tuned it", () => {
      const tuning = TestBed.inject(TuningService);
      tuning.tuning.tune("nodOffTailMs", 100);

      const game = droppedLast(
        lastRest(500),
        LAST_REST_ENDS_MS + nodOffMs(tuning.timing()),
      );

      expect(game.resultOpen()).toBe(true);
    });

    it("keeps the card shut while the pile nods off after a pocket's end, as the menu tuned it", () => {
      const tuning = TestBed.inject(TuningService);
      tuning.tuning.tune("nodOffTailMs", 2000);
      const game = playingOn(pocketEnds());

      game.command({ type: "pocket" });
      playFor(game, nodOffMs(tuning.timing()) - FRAME_MS);

      expect({
        outcome: game.outcome(),
        resultOpen: game.resultOpen(),
      }).toEqual({ outcome: "over", resultOpen: false });
    });

    it("opens the card once the pile has nodded off after a pocket's end, as the menu tuned it", () => {
      const tuning = TestBed.inject(TuningService);
      tuning.tuning.tune("nodOffTailMs", 100);
      const game = playingOn(pocketEnds());

      game.command({ type: "pocket" });
      playFor(game, nodOffMs(tuning.timing()) + FRAME_MS);

      expect(game.resultOpen()).toBe(true);
    });

    it("waits on the nod off by the timing the last rest was reckoned with, though the menu tunes it after", () => {
      const game = droppedLast(lastRest(500), 48);

      TestBed.inject(TuningService).tuning.tune("nodOffTailMs", 2000);
      playFor(game, LAST_REST_ENDS_MS + nodOffMs(PINNED_TIMING) - 48);

      expect(game.resultOpen()).toBe(true);
    });
  });

  describe("time", () => {
    it("moves the play on by each frame's time while in play", () => {
      const game = playingGame();

      tickFor(game, 16);
      tickFor(game, 16);

      expect(game.playMs()).toBe(32);
    });

    it("stands still while the game waits for Play or is paused", () => {
      const game = drawnGame();

      tickFor(game, 16);
      game.command("go");
      game.command("pause");
      tickFor(game, 16);

      expect(game.playMs()).toBe(0);
    });

    it("hands each event on with the step it came at, though a frame holds several", () => {
      const game = playingGame();
      tickFor(game, 32);
      const heard: { readonly type: PlayEvent["type"]; readonly at: number }[] =
        [];

      game.command({ type: "hold", way: "down" });
      game.tick(96, (event, at) => heard.push({ type: event.type, at }));

      // Move down held steps the clump down at once, then every 45 ms.
      expect(heard).toEqual([
        { type: "stepped", at: 32 },
        { type: "stepped", at: 77 },
        { type: "stepped", at: 122 },
      ]);
    });
  });
});

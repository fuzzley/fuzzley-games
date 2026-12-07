import { TestBed } from "@angular/core/testing";
import { FRAME_MS } from "@fz/core/testing";
import type { Viewport } from "@fz/phaser/layout";
import { ConfirmService } from "@fz/ui/confirm";
import { STILL } from "../../rules/ship/ship";
import { SPEC_WAVE, knockOneLoose, provideSpecWaves } from "../../testing/play";
import { type Feel, TUNED } from "../../view/debug_tuning";
import { startOf } from "../bug_report/reported_game";
import { SettingsService } from "../settings/settings.service";
import { TUNING } from "../tokens";
import {
  GameService,
  type ReportedRun,
  type ReportedRunStart,
} from "./game.service";
import {
  BOARD,
  SQUARE,
  WIDE,
  anotherGame,
  flush,
  resetTuning,
  takenUp,
  tune,
} from "./testing/game_harness";

beforeEach(() => {
  TestBed.configureTestingModule({ providers: provideSpecWaves() });
});

describe("GameService, taking up a reported run", () => {
  /** The numbers the specs' reported run was flown on: the game's, but its thrust and its rocks' speed. */
  const REPORTED_FEEL: Feel = { ...TUNED, thrust: 31, rockSpeed: 1.5 };

  /** A room with no area, as a hidden page's is. */
  const HIDDEN: Viewport = { ...WIDE, width: 0, height: 0 };

  /** Describes a run a bug report carried, and what its game showed as it was reported. */
  interface Reported {
    readonly reported: ReportedRun;
    readonly shown: Record<string, unknown>;
  }

  /** Returns a value as JSON carries it, as a report's link does. */
  function viaJson<T>(value: T): T {
    return JSON.parse(JSON.stringify(value)) as T;
  }

  /**
   * Returns the run in play on a wide board's field as a bug report carries
   * it, and what the game showed: paused, one of its crew knocked loose,
   * flown on numbers of its own, the debug menu then put back, as another
   * page's is.
   */
  async function reportedRun(game: GameService): Promise<Reported> {
    tune("thrust", REPORTED_FEEL.thrust);
    tune("rockSpeed", REPORTED_FEEL.rockSpeed);
    game.setRoom(WIDE, BOARD);
    await game.startAt(SPEC_WAVE.pebble);
    knockOneLoose(game);
    game.pause();
    const reported = viaJson({
      takenUp: takenUp(game, game.saved()),
      moment: game.moment(),
      torus: game.shape(),
      tuning: TestBed.inject(TUNING).tuning(),
    });
    const shown = shownBy(game);
    resetTuning();
    return { reported, shown };
  }

  /** Returns what the game shows of its run and its field. */
  function shownBy(game: GameService): Record<string, unknown> {
    const { field } = game.frame();
    return {
      outcome: game.outcome(),
      score: game.score(),
      crew: game.crew(),
      loose: game.loose(),
      moment: viaJson(game.moment()),
      rocks: field.rocks
        .filter((rock) => rock.live)
        .map(({ vx, vy }) => ({ vx, vy })),
      torus: field.torus,
    };
  }

  it("shows the run as it was reported, paused, its field's moment laid on and its rocks at their speeds", async () => {
    const { reported, shown } = await reportedRun(TestBed.inject(GameService));
    const game = anotherGame();
    game.setRoom(SQUARE, BOARD);

    await game.takeUpReported(reported);
    game.tick(FRAME_MS, STILL);

    expect(shownBy(game)).toEqual(shown);
  });

  it("tunes the debug menu to the numbers the run was flown on", async () => {
    const { reported } = await reportedRun(TestBed.inject(GameService));
    const game = anotherGame();

    await game.takeUpReported(reported);

    expect(TestBed.inject(TUNING).tuning()).toEqual(REPORTED_FEEL);
  });

  it("keeps the reported field's shape through the board's room", async () => {
    const { reported } = await reportedRun(TestBed.inject(GameService));
    const game = anotherGame();
    await game.takeUpReported(reported);

    game.setRoom(SQUARE, BOARD);

    expect(game.frame().field.torus).toEqual(reported.torus);
  });

  it("lets the reported field's shape go as a new run begins, for the board's room", async () => {
    const { reported } = await reportedRun(TestBed.inject(GameService));
    const game = anotherGame();
    await game.takeUpReported(reported);
    game.setRoom(SQUARE, BOARD);
    const square = anotherGame();
    square.setRoom(SQUARE, BOARD);

    const starting = game.newGame();
    TestBed.inject(ConfirmService).accept();
    await starting;

    expect(game.frame().field.torus).toEqual(square.shape());
  });

  it("lets a new run take the board's last room with area, though a hidden page's came while the reported shape held", async () => {
    const { reported } = await reportedRun(TestBed.inject(GameService));
    const game = anotherGame();
    game.setRoom(SQUARE, BOARD);
    await game.takeUpReported(reported);
    game.setRoom(HIDDEN, BOARD);
    const square = anotherGame();
    square.setRoom(SQUARE, BOARD);

    const starting = game.newGame();
    TestBed.inject(ConfirmService).accept();
    await starting;

    expect(game.frame().field.torus).toEqual(square.shape());
  });

  it("takes up a run reported with no moment as its saved game keeps it", async () => {
    const { reported } = await reportedRun(TestBed.inject(GameService));
    const game = anotherGame();

    await game.takeUpReported({ ...reported, moment: null });

    expect(game.crew()).toEqual(reported.takenUp.run.crew);
  });

  it("asks Solitaire's question before it throws away a run in progress", async () => {
    const game = TestBed.inject(GameService);
    const { reported } = await reportedRun(game);

    void game.takeUpReported(reported);
    await flush();

    expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
      title: "Load this game?",
      message: "You'll lose the game in progress.",
      confirmLabel: "Load",
    });
  });

  it("leaves the run in progress, the debug menu and the field's shape as they are if the player cancels", async () => {
    const game = TestBed.inject(GameService);
    const { reported } = await reportedRun(game);
    game.setRoom(SQUARE, BOARD);
    const before = {
      run: game.run(),
      tuning: TestBed.inject(TUNING).tuning(),
      shape: game.shape(),
    };

    const loading = game.takeUpReported(reported);
    TestBed.inject(ConfirmService).cancel();

    expect({
      loaded: await loading,
      run: game.run(),
      tuning: TestBed.inject(TUNING).tuning(),
      shape: game.shape(),
    }).toEqual({ loaded: false, ...before });
  });

  describe("one reported before its first wave was flown", () => {
    /** Describes a run's start a bug report carried, and what its game showed as it was reported. */
    interface ReportedAtStart {
      readonly reported: ReportedRunStart;
      readonly shown: Record<string, unknown>;
    }

    /**
     * Returns the run waiting at the specs' second wave on a wide board's
     * field, Fast, as a bug report carries it, and what the game showed:
     * flown on numbers of its own, the debug menu and the speed then put
     * back, as another page's are.
     */
    async function reportedStart(game: GameService): Promise<ReportedAtStart> {
      tune("thrust", REPORTED_FEEL.thrust);
      tune("rockSpeed", REPORTED_FEEL.rockSpeed);
      game.setRoom(WIDE, BOARD);
      await game.changeSpeed("fast");
      await game.startAt(SPEC_WAVE.gift);
      const start = startOf(game.run(), game.saved(), game.wave());
      if (!start) throw new Error("The run waiting has no start.");
      const reported = viaJson({
        start,
        torus: game.shape(),
        tuning: TestBed.inject(TUNING).tuning(),
      });
      const shown = {
        ...shownBy(game),
        wave: game.wave().number,
        speed: game.speed(),
      };
      resetTuning();
      TestBed.inject(SettingsService).update({ speed: "normal" });
      return { reported, shown };
    }

    it("shows the run's start as it was reported, its field laid out on its shape", async () => {
      const { reported, shown } = await reportedStart(
        TestBed.inject(GameService),
      );
      const game = anotherGame();
      game.setRoom(SQUARE, BOARD);

      await game.startReported(reported);

      expect({
        ...shownBy(game),
        wave: game.wave().number,
        speed: game.speed(),
      }).toEqual(shown);
    });

    it("starts the run from the seed it was reported with", async () => {
      const { reported } = await reportedStart(TestBed.inject(GameService));
      const seed = reported.start.seed + 1;
      const game = anotherGame();

      await game.startReported({
        ...reported,
        start: { ...reported.start, seed },
      });

      expect(game.run().seed).toBe(seed);
    });

    it("starts it as a run of its own, past the one it ends", async () => {
      const { reported } = await reportedStart(TestBed.inject(GameService));
      const game = anotherGame();
      const before = game.run().id;

      await game.startReported(reported);

      expect(game.run().id).toBeGreaterThan(before);
    });

    it("tunes the debug menu to the numbers the run was to be flown on", async () => {
      const { reported } = await reportedStart(TestBed.inject(GameService));
      const game = anotherGame();

      await game.startReported(reported);

      expect(TestBed.inject(TUNING).tuning()).toEqual(REPORTED_FEEL);
    });

    it("keeps the reported field's shape through the board's room", async () => {
      const { reported } = await reportedStart(TestBed.inject(GameService));
      const game = anotherGame();
      await game.startReported(reported);

      game.setRoom(SQUARE, BOARD);

      expect(game.frame().field.torus).toEqual(reported.torus);
    });

    it("asks Solitaire's question before it throws away a run in progress", async () => {
      const game = TestBed.inject(GameService);
      const { reported } = await reportedStart(game);
      knockOneLoose(game);

      void game.startReported(reported);
      await flush();

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject({
        title: "Load this game?",
        message: "You'll lose the game in progress.",
        confirmLabel: "Load",
      });
    });

    it("leaves the run in progress, the debug menu and the field's shape as they are if the player cancels", async () => {
      const game = TestBed.inject(GameService);
      const { reported } = await reportedStart(game);
      knockOneLoose(game);
      game.setRoom(SQUARE, BOARD);
      const before = {
        run: game.run(),
        tuning: TestBed.inject(TUNING).tuning(),
        shape: game.shape(),
      };

      const loading = game.startReported(reported);
      TestBed.inject(ConfirmService).cancel();

      expect({
        loaded: await loading,
        run: game.run(),
        tuning: TestBed.inject(TUNING).tuning(),
        shape: game.shape(),
      }).toEqual({ loaded: false, ...before });
    });
  });
});

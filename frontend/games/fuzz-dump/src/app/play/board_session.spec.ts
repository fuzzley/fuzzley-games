import { TestBed } from "@angular/core/testing";
import { GAME_RANDOM } from "@fz/game-ui/random";
import type { CssRect } from "@fz/phaser/layout";
import type { FuzzDumpSceneOptions } from "../../scene/fuzz_dump_scene";
import { LIGHT_ART } from "../../testing/art_roles";
import { type ArtPalette, artPalette } from "../../view/colors/art_palette";
import { HeldWays } from "../../view/input/held_ways";
import { TuningService } from "../debug/tuning.service";
import { SettingsService } from "../settings/settings.service";
import { boardSession } from "./board_session";
import { GameService } from "./game.service";

/** The colors a board hands its session. */
const PALETTE: ArtPalette = artPalette(LIGHT_ART, "light");

/** Where a scene laid a board out. */
const LAID_OUT: CssRect = { x: 10, y: 20, width: 300, height: 500 };

/** Describes a session, the game it plays and where it last told the board it was laid out. */
interface Session {
  readonly session: FuzzDumpSceneOptions;
  readonly game: GameService;
  readonly laidOut: () => CssRect | null;
}

/** Returns a session over the game, its board drawn, in `PALETTE`. */
function startSession(): Session {
  let laidOut: CssRect | null = null;
  const game = TestBed.inject(GameService);
  const session = boardSession(
    game,
    TestBed.inject(SettingsService),
    TestBed.inject(TuningService),
    {
      palette: () => PALETTE,
      onLayout: (board) => {
        laidOut = board;
      },
      held: new HeldWays(),
    },
  );
  return { session, game, laidOut: () => laidOut };
}

describe("boardSession()", () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: GAME_RANDOM, useValue: () => 0.5 }],
    });
  });

  it("moves the game on by each frame's time, handing on each event", () => {
    const { session, game } = startSession();
    const heard: string[] = [];
    game.command("go");

    session.tick(16, (event) => heard.push(event.type));

    expect({ playMs: session.playMs(), heard }).toEqual({
      playMs: 16,
      heard: ["arrived"],
    });
  });

  it("counts the games begun", async () => {
    const { session, game } = startSession();
    const before = session.run();

    await game.newGame();

    expect([before, session.run()]).toEqual([0, 1]);
  });

  it("shows the game as the rules show it", () => {
    const { session, game } = startSession();
    game.command("go");

    session.tick(16, () => undefined);

    expect(session.shown()).toBe(game.shownNow());
  });

  it("hands the game a key's command", () => {
    const { session, game } = startSession();

    session.command("go");

    expect(game.outcome()).toBe("playing");
  });

  it("hands the scene the cards' sounds, each once", () => {
    const { session } = startSession();
    session.command("go");

    expect([session.sounds(), session.sounds()]).toEqual([["start"], []]);
  });

  it.each([
    [false, true],
    [true, false],
  ])(
    "welcomes motion only without Less motion: with it %s, %s",
    (lessMotion, motion) => {
      const { session } = startSession();

      TestBed.inject(SettingsService).update({ lessMotion });

      expect(session.motion()).toBe(motion);
    },
  );

  it.each([true, false])("plays sound as the settings say: %s", (sound) => {
    const { session } = startSession();

    TestBed.inject(SettingsService).update({ sound });

    expect(session.sound()).toBe(sound);
  });

  it("plays by the feel the debug menu tunes", () => {
    const { session } = startSession();

    TestBed.inject(TuningService).tuning.tune("glideMs", 77);

    expect(session.feel().glideMs).toBe(77);
  });

  it.each(["tap", "buttons"] as const)(
    "reads a finger in the way the settings say: %s",
    (touch) => {
      const { session } = startSession();

      TestBed.inject(SettingsService).update({ touch });

      expect(session.touchWay()).toBe(touch);
    },
  );

  it.each([true, false])(
    "drops the clump at a flick as the settings say: %s",
    (flickToDrop) => {
      const { session } = startSession();

      TestBed.inject(SettingsService).update({ flickToDrop });

      expect(session.flickToDrop()).toBe(flickToDrop);
    },
  );

  it("reads a finger by the numbers the debug menu tunes", () => {
    const { session } = startSession();

    TestBed.inject(TuningService).tuning.tune("flickMs", 77);

    expect(session.touch().flickMs).toBe(77);
  });

  it("plays the fuzzballs' life by the numbers the debug menu tunes", () => {
    const { session } = startSession();

    TestBed.inject(TuningService).tuning.tune("glanceMs", 77);

    expect(session.life().glanceMs).toBe(77);
  });

  it("draws in the board's colors", () => {
    expect(startSession().session.palette()).toBe(PALETTE);
  });

  it("tells the board where the scene laid it out", () => {
    const { session, laidOut } = startSession();

    session.onLayout(LAID_OUT);

    expect(laidOut()).toBe(LAID_OUT);
  });
});

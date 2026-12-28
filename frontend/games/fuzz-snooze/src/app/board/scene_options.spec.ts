import { TestBed } from "@angular/core/testing";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { FakePhaserCanvas, provideFakePhaserCanvas } from "@fz/phaser/testing";
import { AnnouncerService } from "@fz/ui/announcer";
import { ConfirmService } from "@fz/ui/confirm";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { STEP_MS } from "../../rules/stepper";
import { STILL, type Steer } from "../../rules/you/steer";
import type { FuzzSnoozeSceneOptions } from "../../scene/fuzz_snooze_scene";
import { PINNED_FEEL } from "../../view/feel";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { TuningService } from "../debug/tuning.service";
import { GameService } from "../play/game.service";
import { SettingsService } from "../settings/settings.service";
import { BoardComponent } from "./board.component";

// The fake canvas runs no scene, so a spec plays the scene's part with the
// options the board hands it, noted here.

/** The options the board last made its scene with. */
const handed = vi.hoisted(() => ({
  options: null as FuzzSnoozeSceneOptions | null,
}));

vi.mock(import("../../scene/fuzz_snooze_scene"), async (importOriginal) => {
  const scene = await importOriginal();
  return {
    ...scene,
    makeFuzzSnoozeScene: (options: FuzzSnoozeSceneOptions) => {
      handed.options = options;
      return scene.makeFuzzSnoozeScene(options);
    },
  };
});

/** What a player holding sparks asks for in a frame, which starts a game that waits. */
const SPARKING: Steer = { ...STILL, sparks: true };

/** Renders the board on a fake canvas, waits for it to settle, and returns it. */
async function renderBoard(): Promise<BoardComponent> {
  const { fixture } = await render(BoardComponent, {
    inputs: { helpLoading: false },
    providers: [provideFakePhaserCanvas()],
  });
  await fixture.whenStable();
  return fixture.componentInstance;
}

/** Renders the board, has it make the scene it hands its canvas, and returns it with the options it made the scene with. */
async function renderScene(): Promise<{
  board: BoardComponent;
  options: FuzzSnoozeSceneOptions;
}> {
  const board = await renderBoard();
  await TestBed.inject(FakePhaserCanvas).host.latest.source();
  if (!handed.options) throw new Error("The board made no scene.");
  return { board, options: handed.options };
}

/** Plays a frame of a step, steered. */
function playFrame(options: FuzzSnoozeSceneOptions, steer: Steer): void {
  options.tick(STEP_MS, steer, () => undefined);
  TestBed.tick();
}

/** Asks for the game to go on, as Enter on the board does. */
function pressEnter(options: FuzzSnoozeSceneOptions): void {
  options.command("go");
  TestBed.tick();
}

/** Renders the board, and has its game started and then paused. */
async function renderPaused(): ReturnType<typeof renderScene> {
  const scene = await renderScene();
  pressEnter(scene.options);
  playFrame(scene.options, SPARKING);
  scene.options.command("pause");
  TestBed.tick();
  return scene;
}

/** Returns what a screen reader was last told. */
function announced(): string {
  return TestBed.inject(AnnouncerService).message();
}

/** Returns the text of the card over the sky, or null for none. */
function shownCard(): string | null {
  return document.querySelector("app-board-card")?.textContent.trim() ?? null;
}

describe("the board's scene", () => {
  renderOnceFirst(renderBoard, shellSpecProviders());

  // The scene brings Phaser with it, which on a busy machine outlasts a
  // test's 5 s; loaded here, it is no test's cost.
  beforeAll(async () => {
    await import("../../scene/fuzz_snooze_scene");
  }, 30_000);

  beforeEach(() => {
    handed.options = null;
  });

  it("starts no game behind the card it starts from, whatever steers", async () => {
    const { options } = await renderScene();

    playFrame(options, SPARKING);

    expect(TestBed.inject(GameService).outcome()).toBe("ready");
  });

  it("starts the game at the first move after Play", async () => {
    const { options } = await renderScene();
    await userEvent.click(screen.getByRole("button", { name: "Play" }));

    playFrame(options, SPARKING);

    expect(TestBed.inject(GameService).outcome()).toBe("playing");
  });

  it("shows the game as each frame leaves it", async () => {
    const { board, options } = await renderScene();
    pressEnter(options);

    playFrame(options, SPARKING);

    expect(board.shown().waitsTo).toBeNull();
  });

  it("shows it anew only where something shown changed", async () => {
    const { board, options } = await renderScene();
    pressEnter(options);
    playFrame(options, SPARKING);
    const before = board.shown();

    playFrame(options, SPARKING);

    expect(board.shown()).toBe(before);
  });

  it("has a screen reader told what resumes a paused game", async () => {
    const { options } = await renderPaused();

    pressEnter(options);
    playFrame(options, STILL);

    expect(announced()).toBe("Press Left or Right to resume.");
  });

  it("asks for what starts a new game, before its first frame too, though the last one waited to be resumed", async () => {
    const { board, options } = await renderPaused();
    pressEnter(options);
    playFrame(options, STILL);
    vi.spyOn(TestBed.inject(ConfirmService), "ask").mockResolvedValue(true);

    await TestBed.inject(GameService).newGame();
    TestBed.tick();

    expect([board.prompt()?.said, announced()]).toEqual([
      "Press Left or Right to start.",
      "Press Left or Right to start.",
    ]);
  });

  describe("takes steering", () => {
    it("no sooner than the card it starts from is away", async () => {
      const { board, options } = await renderScene();
      const behindCard = board.inPlay();

      pressEnter(options);

      expect({ behindCard, after: board.inPlay() }).toEqual({
        behindCard: false,
        after: true,
      });
    });

    it("no longer once the game is paused", async () => {
      const { board, options } = await renderScene();
      pressEnter(options);
      playFrame(options, SPARKING);

      options.command("pause");

      expect(board.inPlay()).toBe(false);
    });

    it("no longer once the game is over", async () => {
      const { board, options } = await renderScene();
      vi.spyOn(TestBed.inject(GameService), "ended").mockReturnValue(true);

      pressEnter(options);

      expect(board.inPlay()).toBe(false);
    });
  });

  it("puts that card away at Enter on the board, as Play does", async () => {
    const { options } = await renderScene();

    pressEnter(options);

    expect(shownCard()).toBeNull();
  });

  it("keeps that card at P, which has nothing to pause", async () => {
    const { options } = await renderScene();

    options.command("toggle");
    TestBed.tick();

    expect(shownCard()).toMatch(/^Fuzz Snooze/);
  });

  it("goes on with the paused game at Enter on the board", async () => {
    const { options } = await renderScene();
    pressEnter(options);
    playFrame(options, SPARKING);
    options.command("pause");

    pressEnter(options);

    expect(TestBed.inject(GameService).outcome()).toBe("playing");
  });

  it.each([
    { lessMotion: false, motion: true },
    { lessMotion: true, motion: false },
  ])(
    "hands the scene motion $motion with Less motion $lessMotion",
    async ({ lessMotion, motion }) => {
      const { options } = await renderScene();

      TestBed.inject(SettingsService).update({ lessMotion });

      expect(options.motion()).toBe(motion);
    },
  );

  it("hands the scene the feel as the debug menu tunes it", async () => {
    const { options } = await renderScene();

    TestBed.inject(TuningService).numbers.tune("shake", 0.2);

    expect(options.feel()).toEqual({ ...PINNED_FEEL, shake: 0.2 });
  });

  it("names a new flock for as long as the feel has it, as tuned", async () => {
    const { board, options } = await renderScene();
    const before = board.shown().newFlock;
    TestBed.inject(TuningService).numbers.tune("flockNamedMs", 0);

    playFrame(options, STILL);

    expect({ before, after: board.shown().newFlock }).toEqual({
      before: "Two pillows",
      after: null,
    });
  });

  it("has the player steer as the settings say, from when they say it", async () => {
    const { options } = await renderScene();

    TestBed.inject(SettingsService).update({
      way: "tap",
      dragSpeed: "slow",
      alwaysSpark: true,
    });

    expect(options.touch()).toMatchObject({
      way: "tap",
      dragSpeed: "slow",
      alwaysSpark: true,
    });
  });

  it("hands the scene the ways held that the shell's buttons share", async () => {
    const { options } = await renderScene();

    expect(options.held).toBe(TestBed.inject(SHARED_HELD_WAYS));
  });
});

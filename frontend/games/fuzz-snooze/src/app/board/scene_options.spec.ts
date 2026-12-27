import { TestBed } from "@angular/core/testing";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { FakePhaserCanvas, provideFakePhaserCanvas } from "@fz/phaser/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render, screen } from "@testing-library/angular";
import { userEvent } from "@testing-library/user-event";
import { STEP_MS } from "../../rules/stepper";
import { STILL, type Steer } from "../../rules/you/steer";
import type { FuzzSnoozeSceneOptions } from "../../scene/fuzz_snooze_scene";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { GameService } from "../play/game.service";
import { BoardComponent } from "./board.component";

// The scene stands in for the one to come, and hands on no key and no finger,
// so a spec plays its part with the options the board hands it, noted here.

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

/** Renders the board on a fake canvas, and waits for it to settle. */
async function renderBoard(): Promise<void> {
  const { fixture } = await render(BoardComponent, {
    providers: [provideFakePhaserCanvas()],
  });
  await fixture.whenStable();
}

/** Renders the board, has it make the scene it hands its canvas, and returns the options it made the scene with. */
async function sceneOptions(): Promise<FuzzSnoozeSceneOptions> {
  await renderBoard();
  await TestBed.inject(FakePhaserCanvas).host.latest.source();
  if (!handed.options) throw new Error("The board made no scene.");
  return handed.options;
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
    const options = await sceneOptions();

    playFrame(options, SPARKING);

    expect(TestBed.inject(GameService).outcome()).toBe("ready");
  });

  it("starts the game at the first move after Play", async () => {
    const options = await sceneOptions();
    await userEvent.click(screen.getByRole("button", { name: "Play" }));

    playFrame(options, SPARKING);

    expect(TestBed.inject(GameService).outcome()).toBe("playing");
  });

  it("puts that card away at Enter on the board, as Play does", async () => {
    const options = await sceneOptions();

    pressEnter(options);

    expect(shownCard()).toBeNull();
  });

  it("keeps that card at P, which has nothing to pause", async () => {
    const options = await sceneOptions();

    options.command("toggle");
    TestBed.tick();

    expect(shownCard()).toMatch(/^Fuzz Snooze/);
  });

  it("goes on with the paused game at Enter on the board", async () => {
    const options = await sceneOptions();
    pressEnter(options);
    playFrame(options, SPARKING);
    options.command("pause");

    pressEnter(options);

    expect(TestBed.inject(GameService).outcome()).toBe("playing");
  });

  it("hands the scene the ways held that the shell's buttons share", async () => {
    const options = await sceneOptions();

    expect(options.held).toBe(TestBed.inject(SHARED_HELD_WAYS));
  });
});

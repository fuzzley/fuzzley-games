import { TestBed } from "@angular/core/testing";
import { shellSpecProviders } from "@fz/game-ui/testing";
import { FakePhaserCanvas, provideFakePhaserCanvas } from "@fz/phaser/testing";
import { renderOnceFirst } from "@fz/ui/testing";
import { render } from "@testing-library/angular";
import type { FuzzDumpSceneOptions } from "../../scene/fuzz_dump_scene";
import { SHARED_HELD_WAYS } from "../controls/held_ways";
import { SettingsService } from "../settings/settings.service";
import { BoardComponent } from "./board.component";

// The scene stands in for the one to come and reads no option a spec can
// see it act on, so the real scene is made from options this file notes.

/** The options the board last made its scene with. */
const handed = vi.hoisted(() => ({
  options: null as FuzzDumpSceneOptions | null,
}));

vi.mock(import("../../scene/fuzz_dump_scene"), async (importOriginal) => {
  const scene = await importOriginal();
  return {
    ...scene,
    makeFuzzDumpScene: (options: FuzzDumpSceneOptions) => {
      handed.options = options;
      return scene.makeFuzzDumpScene(options);
    },
  };
});

/** Renders the board on a fake canvas, and waits for it to settle. */
async function renderBoard(): Promise<void> {
  const { fixture } = await render(BoardComponent, {
    providers: [provideFakePhaserCanvas()],
  });
  await fixture.whenStable();
}

/** Renders the board, has it make the scene it hands its canvas, and returns the options it made the scene with. */
async function sceneOptions(): Promise<FuzzDumpSceneOptions | null> {
  await renderBoard();
  await TestBed.inject(FakePhaserCanvas).host.latest.source();
  return handed.options;
}

beforeEach(() => {
  handed.options = null;
});

describe("the board's scene", () => {
  renderOnceFirst(renderBoard, shellSpecProviders());

  it.each([
    ["off", false, true],
    ["on", true, false],
  ])(
    "welcomes motion only without Less motion: with it %s, %s",
    async (_, lessMotion, motion) => {
      const options = await sceneOptions();

      TestBed.inject(SettingsService).update({ lessMotion });

      expect(options?.motion()).toBe(motion);
    },
  );

  it("hands the scene the ways held that the shell's buttons share", async () => {
    const options = await sceneOptions();

    expect(options?.held).toBe(TestBed.inject(SHARED_HELD_WAYS));
  });
});

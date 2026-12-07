import type { GameObjects } from "phaser";
import { FLIGHT_RULES } from "../../rules/tuning";
import { FRAMES } from "../../view/art/frames";
import { bandSprings } from "../../view/field/springs";
import {
  metricsAt,
  resizeTo,
  shownOf,
  startBoard,
} from "../testing/scene_harness";

/** Returns the square each spring of a set fills, its foot's middle on the square's, on the canvas. */
function squaresOf(
  springs: readonly GameObjects.Image[],
): { left: number; top: number; size: number }[] {
  return springs.map((spring) => ({
    left: spring.x - spring.displayWidth / 2,
    top: spring.y - spring.displayHeight,
    size: spring.displayWidth,
  }));
}

describe("SpringsPainter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("stands a spring for each floor bounce a fuzzball holds, where the view lays them out in the floor's band", async () => {
    const { scene, shell } = await startBoard();
    const { size, corners } = bandSprings(
      metricsAt(),
      shell.fieldShape,
      FLIGHT_RULES,
    );

    expect(squaresOf(scene.springs.springs)).toEqual(
      corners.map(({ x, y }) => ({ left: x, top: y, size })),
    );
  });

  it("leaves every spring unlit while the fuzzball holds no floor bounce", async () => {
    const { scene } = await startBoard();

    expect(shownOf(scene.springs.springs).map((one) => one.frame)).toEqual([
      FRAMES.bounceOff,
      FRAMES.bounceOff,
      FRAMES.bounceOff,
    ]);
  });

  it("lights as many springs from the left as the fuzzball holds floor bounces", async () => {
    const { scene, shell, run } = await startBoard();

    shell.show({ held: 2 });
    run.advance(16);

    expect(shownOf(scene.springs.springs).map((one) => one.frame)).toEqual([
      FRAMES.bounceOn,
      FRAMES.bounceOn,
      FRAMES.bounceOff,
    ]);
  });

  it("puts a spring out as its floor bounce is spent", async () => {
    const { scene, shell, run } = await startBoard((each) => {
      each.show({ held: 2 });
    });

    shell.show({ held: 1 });
    run.advance(16);

    expect(shownOf(scene.springs.springs).map((one) => one.frame)).toEqual([
      FRAMES.bounceOn,
      FRAMES.bounceOff,
      FRAMES.bounceOff,
    ]);
  });

  it("stands as many springs as rules retuned say a fuzzball holds, made as they are retuned, and hides those past fewer", async () => {
    const { scene, shell, run } = await startBoard();
    shell.flightRules = { ...FLIGHT_RULES, mostBounces: 5 };
    run.advance(16);
    const five = shownOf(scene.springs.springs).length;

    shell.flightRules = { ...FLIGHT_RULES, mostBounces: 2 };
    run.advance(16);

    expect({
      made: scene.springs.springs.length,
      five,
      two: shownOf(scene.springs.springs).length,
    }).toEqual({ made: 5, five: 5, two: 2 });
  });

  it("follows the band as the canvas changes size, to its new places and size", async () => {
    const board = await startBoard();

    resizeTo(board, 600, 500);

    const { size, corners } = bandSprings(
      metricsAt(600, 500),
      board.shell.fieldShape,
      FLIGHT_RULES,
    );
    expect(squaresOf(board.scene.springs.springs)).toEqual(
      corners.map(({ x, y }) => ({ left: x, top: y, size })),
    );
  });

  it("hides every spring where the floor's band is too thin to hold one", async () => {
    const { scene } = await startBoard(undefined, {
      width: 100,
      height: 100,
    });

    expect(shownOf(scene.springs.springs)).toEqual([]);
  });
});

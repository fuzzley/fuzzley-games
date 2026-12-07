import {
  MIDDLE,
  metricsOf,
  onCanvas,
  shownAt,
  startBoard,
  stepping,
} from "../../../testing/belt_board";
import { KEEPER, fieldFrom } from "../../../testing/field_picture";
import { falling } from "../../../testing/numbers";
import {
  trailAlpha,
  trailLaidAfter,
  trailReach,
} from "../../../view/effects/flourishes/flourish";
import { TRAIL_MS } from "../../../view/effects/flourishes/timing";
import { overTime } from "../../testing/flourish_helpers";

describe("a dash", () => {
  it("lays its first outline where it started, as it starts, turned the way the ship heads", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, Math.PI / 2);

    run.advance(16);

    const outlines = scene.kit.trail.outlines.map(({ images }) => images[0]);
    expect(
      outlines.map(
        (image) =>
          image?.visible && {
            ...shownAt(image),
            rotation: image.rotation,
            alpha: image.alpha,
          },
      ),
    ).toEqual([
      {
        ...onCanvas(metricsOf(shell), MIDDLE.x, MIDDLE.y),
        rotation: Math.PI / 2,
        alpha: trailAlpha(0),
      },
      false,
      false,
    ]);
  });

  it("lays each after it as the field steps the ship past where it lies, along the way it went", async () => {
    const { shell, run, scene } = await startBoard(stepping);
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, Math.PI / 2);

    run.advance(trailLaidAfter(2) + 16);

    const last = scene.kit.trail.outlines.at(-1)?.images[0];
    const at = last && shownAt(last);
    const metrics = metricsOf(shell);
    expect(at && { x: at.x, y: Math.round(at.y) }).toEqual({
      x: onCanvas(metrics, MIDDLE.x, 0).x,
      y: Math.round(onCanvas(metrics, 0, MIDDLE.y + trailReach(2)).y),
    });
  });

  it("lays none ahead of a field that stands still", async () => {
    const { shell, run, scene } = await startBoard();
    // A field that stepped a while, then stopped as its dash began.
    shell.field.steps = 100;
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, 0);

    run.advance(trailLaidAfter(2) + 16);

    expect(
      scene.kit.trail.outlines.map(({ images }) => images[0]?.visible),
    ).toEqual([true, false, false]);
  });

  it("lays a dash on a new field's first frame from that field's step, not the last field's", async () => {
    const { shell, run, scene } = await startBoard((shell) => {
      shell.field.steps = 100;
    });
    shell.field = fieldFrom(KEEPER);
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, 0);

    run.advance(16);

    expect(
      scene.kit.trail.outlines.map(({ images }) => images[0]?.visible),
    ).toEqual([true, false, false]);
  });

  it("fades each outline from as it is laid, the nearest the ship the most opaque", async () => {
    const { shell, run, scene } = await startBoard(stepping);
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, 0);
    run.advance(trailLaidAfter(2) + 16);
    const last = scene.kit.trail.outlines.at(-1)?.images[0];
    const laid = last?.alpha ?? 0;

    const alphas = overTime(run, TRAIL_MS - 100, 25, () => last?.alpha ?? 0);

    expect({
      laid: laid > 0.9 * trailAlpha(2),
      fades: falling([laid, ...alphas]),
    }).toEqual({ laid: true, fades: true });
  });

  it("lays a new dash's trail afresh, from where it started", async () => {
    const { shell, run, scene } = await startBoard(stepping);
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, 0);
    run.advance(trailLaidAfter(2) + 16);
    shell.field.events.addDash(10, 10, 0);

    run.advance(16);

    expect(
      scene.kit.trail.outlines.map(
        ({ images }) => images[0] && shownAt(images[0]),
      ),
    ).toEqual([onCanvas(metricsOf(shell), 10, 10), null, null]);
  });

  it("puts the trail away once its last outline has faded", async () => {
    const { shell, run, scene } = await startBoard(stepping);
    shell.field.events.addDash(MIDDLE.x, MIDDLE.y, 0);

    run.advance(trailLaidAfter(2) + 300);

    expect(
      scene.kit.trail.outlines
        .flatMap(({ images }) => images)
        .some((image) => image.visible),
    ).toBe(false);
  });
});

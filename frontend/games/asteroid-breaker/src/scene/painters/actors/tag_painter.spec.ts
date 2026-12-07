import { lineWidth } from "@fz/phaser/shapes";
import { strokesOf } from "@fz/phaser/testing";
import type { EffectKind, PickupId } from "../../../rules/catalog/pickups";
import type { Field } from "../../../rules/field/field";
import { stepsIn } from "../../../rules/stepper";
import { ART_PALETTE } from "../../../testing/art_frames";
import {
  metricsOf,
  onCanvas,
  shownAt,
  startBoard,
} from "../../../testing/belt_board";
import { tagFrame } from "../../../view/art/art";
import { TAG_RADIUS, tagX, tagY } from "../../../view/field/tags";

describe("the tags", () => {
  /** Puts an effect in play on a field from a pickup, with so much of its time left. */
  function inPlay(
    field: Field,
    kind: EffectKind,
    id: PickupId,
    ms: number,
  ): void {
    const effect = field.effects[kind];
    effect.pickup = id;
    effect.endsAt = field.steps + stepsIn(ms);
  }

  it("show each lasting effect in play in a row at the field's bottom left, in its pickup's frame", async () => {
    const { shell, run, scene } = await startBoard();
    inPlay(shell.field, "weapon", "spread", 12_000);
    inPlay(shell.field, "pace", "slow", 8000);

    run.advance(16);

    const metrics = metricsOf(shell);
    const y = tagY(shell.field.torus.height);
    const { weapon, pace } = scene.kit.tags.images;
    expect([
      [shownAt(weapon), weapon.frame.name],
      [shownAt(pace), pace.frame.name],
    ]).toEqual([
      [onCanvas(metrics, tagX(0), y), tagFrame("spread")],
      [onCanvas(metrics, tagX(1), y), tagFrame("slow")],
    ]);
  });

  it("ring each tag in the field's line, emptying in the accent as its time runs out", async () => {
    const { shell, run, scene } = await startBoard();
    // Half of Slow's eight seconds left.
    inPlay(shell.field, "pace", "slow", 4000);

    run.advance(16);

    const metrics = metricsOf(shell);
    const ring = {
      ...onCanvas(metrics, tagX(0), tagY(shell.field.torus.height)),
      radius: TAG_RADIUS * metrics.unit,
      anticlockwise: false,
      width: lineWidth(metrics),
    };
    expect(strokesOf(scene.kit.tags.rings)).toEqual([
      { ...ring, start: 0, end: 2 * Math.PI, color: ART_PALETTE.line },
      // Half the ring, from its top round to its foot.
      {
        ...ring,
        start: -Math.PI / 2,
        end: Math.PI / 2,
        color: ART_PALETTE.accent,
      },
    ]);
  });

  it("show none, and no rings, while no lasting effect is in play", async () => {
    const { scene } = await startBoard();

    expect({
      tags: Object.values(scene.kit.tags.images).filter(
        (image) => image.visible,
      ),
      rings: strokesOf(scene.kit.tags.rings),
    }).toEqual({ tags: [], rings: [] });
  });
});

import { itemAt } from "@fz/core/records";
import { ROCK_RADIUS } from "../../../../rules/tuning";
import { ART_SCALE } from "../../../../testing/art_frames";
import { fourPlaces } from "../../../../testing/numbers";
import { DARK_PALETTE } from "../../../../testing/roles";
import { HELD_MS } from "../../../effects/flourishes/timing";
import { rockShape } from "../../rocks/rock_art";
import { reachAt } from "../../rocks/space";
import { energyOf } from "../energy";
import {
  HELD_REACH,
  IMPACT_POINTS,
  impactFlashAt,
  impactOf,
  impactTickAt,
  makeImpact,
  rimToward,
  towardShip,
} from "./impact";
import { type Tick, sparkPoints } from "./shapes";
import { UNPADDED, placed, streak } from "./testing/broken";

/** Returns how far from where it struck anything of a held hit's spark is drawn at any time, in field units, a few milliseconds apart. */
function farthestHeld(ticks: readonly Tick[]): number {
  const energy = energyOf(DARK_PALETTE.flame, DARK_PALETTE);
  const body = streak();
  const flash = placed();
  return Math.max(
    ...Array.from({ length: HELD_MS / 2 }, (_, i) =>
      Math.max(
        0,
        ...ticks.map((tick) =>
          impactTickAt(tick, 0.7, i * 2, energy, UNPADDED, body, streak())
            ? Math.hypot(body.toX, body.toY) + body.width / 2
            : 0,
        ),
        impactFlashAt(0.7, i * 2, energy, UNPADDED, flash) ? flash.scale : 0,
      ),
    ),
  );
}

describe("a held hit's spark", () => {
  const energy = energyOf(DARK_PALETTE.flame, DARK_PALETTE);

  it("throws five sparks off a rock, seven off iron, which rings", () => {
    expect([impactOf("stone", 1).length, impactOf("iron", 1).length]).toEqual([
      5, 7,
    ]);
  });

  it("throws the shape its serial picks, so hits in a row throw theirs apart", () => {
    expect({
      apart: impactOf("stone", 1) !== impactOf("stone", 2),
      again: impactOf("stone", 1) === impactOf("stone", 9),
      made: impactOf("stone", 1),
    }).toEqual({ apart: true, again: true, made: makeImpact(5, 2) });
  });

  it("fans its sparks back about the way the shot came", () => {
    const toward = 2;
    const fan = 2 * Math.PI * 0.42;

    const ways = impactOf("stone", 3).map((tick) => {
      const body = streak();
      impactTickAt(
        tick,
        toward,
        0.6 * HELD_MS,
        energy,
        ART_SCALE,
        body,
        streak(),
      );
      return Math.atan2(body.toY, body.toX) - toward;
    });

    expect(ways.every((way) => Math.abs(way) <= fan / 2)).toBe(true);
  });

  it("flashes a four-point spark in the bright middle, turned to the way the shot came, shrinking and fading", () => {
    const into = placed();

    impactFlashAt(1.5, 50, energy, ART_SCALE, into);

    // The kit's impact's 160 ms stretched over the held hit's time.
    const done = (50 * (160 / HELD_MS)) / 80;
    expect(into).toEqual({
      x: 0,
      y: 0,
      turn: 1.5,
      scale: 0.42 * ART_SCALE.unit * (1 - done * 0.6),
      color: energy.hot,
      alpha: 1 - done,
    });
  });

  it("draws a four-point star for its flash, its waist under a third of its reach", () => {
    expect(
      IMPACT_POINTS.map(({ x, y }) => fourPlaces(Math.hypot(x, y))),
    ).toEqual([1, 0.3, 1, 0.3, 1, 0.3, 1, 0.3]);
  });

  it("draws it no farther from where it struck than its reach, off iron or any other kind, and most of the way there", () => {
    const farthest = Math.max(
      ...(["stone", "iron"] as const).flatMap((kind) =>
        Array.from({ length: 8 }, (_, serial) =>
          farthestHeld(impactOf(kind, serial)),
        ),
      ),
    );

    expect({
      within: farthest <= HELD_REACH + 1e-9,
      most: farthest > HELD_REACH * 0.8,
    }).toEqual({ within: true, most: true });
  });

  it("leaves nothing of it by its time", () => {
    const shown = [5, 7].flatMap((count) =>
      Array.from({ length: 8 }, (_, seed) => makeImpact(count, seed + 1))
        .flat()
        .map((tick) =>
          impactTickAt(tick, 0, HELD_MS, energy, ART_SCALE, streak(), streak()),
        ),
    );

    expect({
      ticks: shown.some(Boolean),
      flash: impactFlashAt(0, HELD_MS, energy, ART_SCALE, placed()),
    }).toEqual({ ticks: false, flash: false });
  });

  it("throws it from the rim of the rock toward a way, as the rock has turned", () => {
    const rock = {
      kind: "stone",
      size: "large",
      outline: 2,
      angle: 1,
    } as const;

    const rim = rimToward(rock, 0.3);

    expect(rim).toBe(
      reachAt(rockShape(rock).outline, 0.3 - 1) * ROCK_RADIUS.large,
    );
  });

  it("throws it back toward the ship, the short way across the wrap", () => {
    const field = { ship: { x: 1, y: 20 }, torus: { width: 72, height: 40 } };

    expect(towardShip(field, 71, 20, DARK_PALETTE)).toBeCloseTo(0, 12);
  });

  it("throws it toward the field's light while no ship flies", () => {
    const field = { ship: null, torus: { width: 72, height: 40 } };
    const { way } = DARK_PALETTE.rockLight;

    expect(towardShip(field, 10, 10, DARK_PALETTE)).toBe(
      Math.atan2(way.y, way.x),
    );
  });

  it("draws its sparks as four-point stars of a radius, pinched and turned", () => {
    const points = sparkPoints(2, 0.5, Math.PI / 2);
    const first = itemAt(points, 0);
    const waist = itemAt(points, 1);

    expect([first.x, first.y, Math.hypot(waist.x, waist.y)]).toEqual([
      expect.closeTo(0, 12),
      2,
      expect.closeTo(1, 12),
    ]);
  });
});

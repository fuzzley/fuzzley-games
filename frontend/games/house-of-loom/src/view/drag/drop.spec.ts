import { viewport } from "@fz/phaser/testing/pure";
import type { Look } from "../../rules/look/look";
import { lookOf } from "../../testing/looks";
import { ON_STAGE, stageLayout } from "../stage/stage_layout";
import { furReach, takesDrop } from "./drop";

/** A stage 400 CSS pixels a side, a unit to a pixel, the dressing room's. */
const STAGE = stageLayout(viewport(400, 400), "dressingRoom");

/** How far the fuzzball's button reaches from its middle across, in the doll's units: 96 of the stage's, at 80%. */
const BUTTON_HALF = 96 / ON_STAGE.scale;

/** Returns the point of the stage, in CSS pixels, a way from the fuzzball's middle, in the doll's units, standing or seated. */
function fromMiddle(
  x: number,
  y: number,
  seated = false,
): readonly [number, number] {
  const { scale, y: below } = seated
    ? STAGE.fuzzball.seated
    : STAGE.fuzzball.standing;
  return [200 + x * scale, 200 + below + y * scale];
}

/** Returns whether a drop a way from the fuzzball's middle lands on a look. */
function lands(look: Look, x: number, y: number, seated = false): boolean {
  return takesDrop(STAGE, ...fromMiddle(x, y, seated), look);
}

describe("furReach", () => {
  it("reaches about a quarter past the fuzzball's button at Frizzy, round fur standing on end", () => {
    const share = furReach("round", 3, 90) / BUTTON_HALF;

    expect(share).toBeGreaterThan(1.2);
    expect(share).toBeLessThan(1.3);
  });

  it("stays inside the fuzzball's button at Sleek, round fur brushed flat", () => {
    expect(furReach("round", 0, 90)).toBeLessThan(BUTTON_HALF);
  });

  it("reaches as far as a mohawk stands, straight up, but inside the button beside it", () => {
    expect([
      furReach("mohawk", 1, 0) > BUTTON_HALF,
      furReach("mohawk", 1, 90) < BUTTON_HALF,
    ]).toEqual([true, true]);
  });

  it("reaches the same either way round the circle", () => {
    expect(furReach("mohawk", 1, 360)).toBe(furReach("mohawk", 1, 0));
  });
});

describe("takesDrop", () => {
  it("takes a drop on the fuzzball's button", () => {
    expect(lands(lookOf({ charge: 0 }), 0, 0)).toBe(true);
  });

  it("takes a drop on fur standing past the button at Frizzy", () => {
    expect(lands(lookOf({ charge: 3 }), 140, 0)).toBe(true);
  });

  it("misses there at Sleek, where the fur lies inside the button", () => {
    expect(lands(lookOf({ charge: 0 }), 140, 0)).toBe(false);
  });

  it("misses past the fur", () => {
    expect(lands(lookOf({ charge: 3 }), 170, 0)).toBe(false);
  });

  it("takes a drop on the fur over a fuzzball on its seat, which stands higher, where it misses one standing", () => {
    const { standing, seated } = STAGE.fuzzball;
    const higher = (standing.y - seated.y) / ON_STAGE.scale;

    expect([
      lands(lookOf({ charge: 3, seat: "cushion" }), 0, -138, true),
      lands(lookOf({ charge: 3 }), 0, -138 - higher),
    ]).toEqual([true, false]);
  });
});

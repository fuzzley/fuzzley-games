import type { Area } from "@fz/phaser/shapes";
import { viewport } from "@fz/phaser/testing/pure";
import type { CutId } from "../../rules/catalog/cuts";
import type { Look } from "../../rules/look/look";
import { lookOf } from "../../testing/looks";
import { furOf } from "../art/doll_cuts";
import { ON_STAGE, stageLayout } from "../stage/stage_layout";
import { furReach, fuzzballDrop } from "./drop";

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
  return fuzzballDrop(STAGE, look).takes(...fromMiddle(x, y, seated));
}

/** Returns how far the fur of a cut at a charge reaches toward an angle, in the doll's units. */
function reach(cut: CutId, charge: number, angle: number): number {
  return furReach(furOf(cut, charge))(angle);
}

/** Returns the box the fuzzball's button covers for a look. */
function tapBox(look: Look): Area {
  return fuzzballDrop(STAGE, look).box;
}

describe("furReach", () => {
  it("reaches about a quarter past the fuzzball's button at Frizzy, round fur standing on end", () => {
    const share = reach("round", 3, 90) / BUTTON_HALF;

    expect(share).toBeGreaterThan(1.2);
    expect(share).toBeLessThan(1.3);
  });

  it("stays inside the fuzzball's button at Sleek, round fur brushed flat", () => {
    expect(reach("round", 0, 90)).toBeLessThan(BUTTON_HALF);
  });

  it("reaches as far as a mohawk stands, straight up, but inside the button beside it", () => {
    expect([
      reach("mohawk", 1, 0) > BUTTON_HALF,
      reach("mohawk", 1, 90) < BUTTON_HALF,
    ]).toEqual([true, true]);
  });

  it("reaches the same either way round the circle", () => {
    expect(reach("mohawk", 1, 360)).toBe(reach("mohawk", 1, 0));
  });
});

describe("fuzzballDrop().takes", () => {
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

describe("fuzzballDrop().box", () => {
  it("keeps the layout's box where the fur lies inside it, smooth fur at Sleek", () => {
    expect(tapBox(lookOf({ cut: "smooth", charge: 0 }))).toEqual(
      STAGE.fuzzballBox,
    );
  });

  it("grows the box about a quarter across at Frizzy, round fur standing on end, either side", () => {
    const box = tapBox(lookOf({ charge: 3 }));
    const { x, width } = STAGE.fuzzballBox;

    expect(box.width / width).toBeGreaterThan(1.2);
    expect(box.width / width).toBeLessThan(1.3);
    expect([box.x < x, box.x + box.width > x + width]).toEqual([true, true]);
  });

  it("takes in the fur at its tips, as far as a drop on it lands", () => {
    const look = lookOf({ charge: 3 });
    const box = tapBox(look);
    const [, middle] = fromMiddle(0, 0);
    const right = box.x + box.width;

    expect([
      fuzzballDrop(STAGE, look).takes(right - 1, middle),
      fuzzballDrop(STAGE, look).takes(right + 4, middle),
    ]).toEqual([true, false]);
  });

  it("takes a drop on the button's corner at Frizzy, past the fur's reach that way, as a tap there lands", () => {
    const look = lookOf({ charge: 3 });
    const box = tapBox(look);

    expect(fuzzballDrop(STAGE, look).takes(box.x + 1, box.y + 1)).toBe(true);
  });

  it("grows it up for a mohawk standing straight up, and not across", () => {
    const box = tapBox(lookOf({ cut: "mohawk", charge: 1 }));

    expect([
      box.y < STAGE.fuzzballBox.y,
      box.x === STAGE.fuzzballBox.x,
    ]).toEqual([true, true]);
  });

  it("leaves out the fur a hat presses flat, under the hat, which the layout's box takes in", () => {
    const bare = tapBox(lookOf({ charge: 3 }));
    const hatted = tapBox(lookOf({ charge: 3, hat: "beanie" }));

    expect([hatted.y, hatted.width]).toEqual([STAGE.fuzzballBox.y, bare.width]);
  });

  it("grows it about a fuzzball on its seat, which stands higher", () => {
    const standing = tapBox(lookOf({ charge: 3 }));
    const seated = tapBox(lookOf({ charge: 3, seat: "cushion" }));

    expect(seated.y).toBeLessThan(standing.y);
  });
});

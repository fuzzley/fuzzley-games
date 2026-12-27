import { RUG_HEIGHT, SKY_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";
import { SPECKS, SPECK_RADIUS } from "./specks";

describe("SPECKS", () => {
  it("lie whole in the sky, over the rug", () => {
    const outside = SPECKS.filter(
      ({ x, y }) =>
        x < SPECK_RADIUS ||
        x > SKY_WIDTH - SPECK_RADIUS ||
        y < RUG_HEIGHT + SPECK_RADIUS ||
        y > SKY_HEIGHT - SPECK_RADIUS,
    );

    expect(outside).toEqual([]);
  });

  it("lie in every quarter of the sky over the rug", () => {
    const middle = (RUG_HEIGHT + SKY_HEIGHT) / 2;
    const quarters = SPECKS.map(
      ({ x, y }) =>
        `${y > middle ? "top" : "bottom"} ${x < SKY_WIDTH / 2 ? "left" : "right"}`,
    );

    expect(new Set(quarters)).toEqual(
      new Set(["top left", "top right", "bottom left", "bottom right"]),
    );
  });

  it("lie well apart, no two within a width and a half", () => {
    const gaps = SPECKS.flatMap((one, i) =>
      SPECKS.slice(i + 1).map((other) =>
        Math.hypot(one.x - other.x, one.y - other.y),
      ),
    );

    expect(Math.min(...gaps)).toBeGreaterThan(1.5);
  });
});

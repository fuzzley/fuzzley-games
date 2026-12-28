import { RUG_HEIGHT, SKY_HEIGHT, SKY_WIDTH } from "../../rules/field/sky";
import type { FrameName } from "./frame_names";
import { SPECKS, SPECK_RADIUS, speckFrame } from "./specks";
import { SPEC_PALETTE, SPEC_SCALE } from "./testing/art_frames";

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

describe("speckFrame", () => {
  it("draws one disc in the specks' ink, 0.09 widths across, about the middle of its frame", () => {
    const { name, width, height, commands } = speckFrame(
      SPEC_PALETTE,
      SPEC_SCALE,
    );

    expect({ name, commands }).toEqual({
      name: "speck" satisfies FrameName,
      commands: [
        {
          kind: "circle",
          x: width / 2,
          y: height / 2,
          radius: 4.5,
          color: SPEC_PALETTE.speck,
        },
      ],
    });
  });
});

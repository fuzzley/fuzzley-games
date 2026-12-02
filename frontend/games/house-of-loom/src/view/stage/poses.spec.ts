import { viewport } from "@fz/phaser/testing/pure";
import { AT_REST, type PartFrame } from "../moment/moment";
import {
  type PartPose,
  bodyPose,
  clungPose,
  dollPose,
  furPose,
  pivotOf,
  poseRecord,
  shadowPose,
  shiftedPose,
  soakClip,
  sparkPose,
  stagePose,
} from "./poses";
import { SPARK_PLACES } from "../art/sparks";
import { stageLayout } from "./stage_layout";

/** A stage 800 device pixels square, 2 a unit, its left edge 200 pixels in, on the dressing room's floor. */
const LAYOUT = stageLayout(viewport(600, 400, 2), "dressingRoom");

/** The same stage, a room being decorated on it. */
const IN_A_ROOM = stageLayout(viewport(600, 400, 2), "room");

/** Returns a part's numbers, moved from rest as given. */
function moved(by: Partial<PartFrame>): PartFrame {
  return { ...AT_REST, ...by };
}

/** Returns where a point in a part's own units lands as a pose lays the part. */
function landing(
  pose: Readonly<PartPose>,
  x: number,
  y: number,
): readonly [number, number] {
  const turn = (pose.turn * Math.PI) / 180;
  const across = x * pose.scaleX;
  const down = y * pose.scaleY;
  return [
    pose.x + across * Math.cos(turn) - down * Math.sin(turn),
    pose.y + across * Math.sin(turn) + down * Math.cos(turn),
  ];
}

describe("poses", () => {
  it("are made laid as drawn", () => {
    expect(poseRecord()).toEqual({
      x: 0,
      y: 0,
      turn: 0,
      scaleX: 1,
      scaleY: 1,
      alpha: 1,
    });
  });

  it("are written into the record given", () => {
    const into = poseRecord();

    expect(stagePose(LAYOUT, into)).toBe(into);
  });

  describe("stagePose", () => {
    it("lays the stage about its middle, at its unit", () => {
      expect(stagePose(LAYOUT, poseRecord())).toEqual({
        x: 600,
        y: 400,
        turn: 0,
        scaleX: 2,
        scaleY: 2,
        alpha: 1,
      });
    });
  });

  describe("dollPose", () => {
    it.each([
      ["standing", false, LAYOUT, 456, 1.6],
      ["seated", true, LAYOUT, 436.8, 1.6],
      ["standing small in a room", false, IN_A_ROOM, 623.2, 0.84],
    ])(
      "lays the fuzzball about its middle %s",
      (_, seated, layout, y, scale) => {
        const pose = dollPose(layout, seated, poseRecord());

        expect([pose.x, pose.y, pose.scaleX, pose.scaleY]).toEqual([
          600,
          expect.closeTo(y),
          expect.closeTo(scale),
          expect.closeTo(scale),
        ]);
      },
    );
  });

  describe("bodyPose", () => {
    it("lays the body where the fuzzball stands at rest", () => {
      expect(bodyPose(LAYOUT, false, AT_REST, poseRecord())).toEqual(
        dollPose(LAYOUT, false, poseRecord()),
      );
    });

    it("moves the body across and down as the frame moves it", () => {
      const pose = bodyPose(
        LAYOUT,
        false,
        moved({ x: 10, y: -20 }),
        poseRecord(),
      );

      expect([pose.x, pose.y]).toEqual([600 + 16, 456 - 32]);
    });

    it.each([
      ["leans", { turn: 30 }],
      ["squashes", { squash: 0.8 }],
      ["grows", { scale: 1.2 }],
      ["widens", { widen: 1.3, turn: -12 }],
    ])("keeps the body's foot where it stands as it %s", (_, by) => {
      const pose = bodyPose(LAYOUT, false, moved(by), poseRecord());

      const [x, y] = landing(pose, 0, 100);
      expect([x, y]).toEqual([expect.closeTo(600), expect.closeTo(456 + 160)]);
    });

    it("keeps the body's size as it squashes, widening it as much as it flattens", () => {
      const pose = bodyPose(
        LAYOUT,
        false,
        moved({ squash: 0.64 }),
        poseRecord(),
      );

      expect([pose.scaleX / 1.6, pose.scaleY / 1.6]).toEqual([
        expect.closeTo(1.25),
        expect.closeTo(0.64),
      ]);
    });

    it("fades the body as the frame fades it", () => {
      expect(
        bodyPose(LAYOUT, false, moved({ fade: 0.25 }), poseRecord()).alpha,
      ).toBe(0.75);
    });
  });

  describe("shiftedPose", () => {
    it("lays a part about a point of it, as a frame shifts it", () => {
      expect(
        shiftedPose(
          4,
          6,
          moved({
            x: 1,
            y: -2,
            turn: 15,
            scale: 2,
            squash: 0.5,
            widen: 1.5,
            fade: 0.5,
          }),
          poseRecord(),
        ),
      ).toEqual({ x: 5, y: 4, turn: 15, scaleX: 3, scaleY: 1, alpha: 0.5 });
    });
  });

  describe("furPose", () => {
    it("lays the fur as a frame shifts it, never turned, its sway painted", () => {
      expect(
        furPose(moved({ x: 3, turn: 5, scale: 1.1, fade: 0.5 }), poseRecord()),
      ).toEqual({
        x: 3,
        y: 0,
        turn: 0,
        scaleX: 1.1,
        scaleY: 1.1,
        alpha: 0.5,
      });
    });
  });

  describe("clungPose", () => {
    it("lays a clinger at its place in the fur, turned as it sticks, at the size clingers are drawn", () => {
      const pose = clungPose(
        { at: 90, out: 0.5, turn: 10 },
        AT_REST,
        1.5,
        poseRecord(),
      );

      expect([pose.x, pose.y, pose.turn, pose.scaleX, pose.scaleY]).toEqual([
        expect.closeTo(50),
        expect.closeTo(0),
        10,
        1.5,
        1.5,
      ]);
    });

    it("shifts a clinger as a frame shifts it", () => {
      const pose = clungPose(
        { at: 0, out: 1, turn: 0 },
        moved({ y: -5, turn: 20, scale: 2 }),
        1.5,
        poseRecord(),
      );

      expect([pose.x, pose.y, pose.turn, pose.scaleX]).toEqual([
        expect.closeTo(0),
        -105,
        20,
        3,
      ]);
    });
  });

  describe("sparkPose", () => {
    it("lays a spark at its place unturned, as strong as given", () => {
      const [x, y] = SPARK_PLACES[1] ?? [0, 0];

      expect(sparkPose(1, 0, 0.5, poseRecord())).toEqual({
        x,
        y,
        turn: 0,
        scaleX: 1,
        scaleY: 1,
        alpha: 0.5,
      });
    });

    it("moves a spark round the fuzzball's middle as far as it is turned, never turning it", () => {
      const [x, y] = SPARK_PLACES[0] ?? [0, 0];

      const pose = sparkPose(0, 90, 1, poseRecord());

      expect([pose.x, pose.y, pose.turn]).toEqual([
        expect.closeTo(-y),
        expect.closeTo(x),
        0,
      ]);
    });
  });

  describe("pivotOf", () => {
    it.each([
      ["middle", -110],
      ["top", -158],
      ["bottom", -54],
    ] as const)("finds a hung thing's %s", (about, y) => {
      expect(pivotOf("hanging", about, [110, -110, 52])).toBe(y);
    });
  });

  describe("shadowPose", () => {
    it.each([
      ["standing", false, 106],
      ["seated", true, 180],
    ])(
      "lays the shadow on the ground below the fuzzball %s",
      (_, seated, y) => {
        expect(shadowPose(AT_REST, seated, poseRecord())).toEqual({
          x: 0,
          y,
          turn: 0,
          scaleX: 1,
          scaleY: 1,
          alpha: 1,
        });
      },
    );

    it("follows the body across, and shrinks as it rises", () => {
      const pose = shadowPose(moved({ x: 12, y: -75 }), false, poseRecord());

      expect([pose.x, pose.y, pose.scaleX, pose.scaleY]).toEqual([
        12, 106, 0.5, 0.5,
      ]);
    });
  });

  describe("soakClip", () => {
    /** Returns the corners of a soak's clip, each rounded to a thousandth of a unit, no zero negative. */
    const corners = (d: string): number[][] =>
      [...d.matchAll(/(-?[\d.e-]+) (-?[\d.e-]+)/g)].map((match) =>
        [match[1], match[2]].map(
          (value) => Math.round(Number(value) * 1000) / 1000 + 0,
        ),
      );

    it("is all of the fur below the line, the body and the fur at rest", () => {
      expect(corners(soakClip(20, AT_REST, AT_REST))).toEqual([
        [-1000, 20],
        [1000, 20],
        [1000, 1020],
        [-1000, 1020],
      ]);
    });

    it("stays level across the stage as the body squashes about its foot", () => {
      const [left, right] = corners(
        soakClip(20, moved({ squash: 0.5 }), AT_REST),
      );

      expect([left?.[1], right?.[1]]).toEqual([-60, -60]);
    });

    it("stays level across the stage as the body rises", () => {
      const [left] = corners(soakClip(20, moved({ y: -50 }), AT_REST));

      expect(left?.[1]).toBe(70);
    });

    it("lies across the body, upright, as the body leans a quarter turn", () => {
      const [left, right] = corners(
        soakClip(100, moved({ turn: 90 }), AT_REST),
      );

      expect([left?.[0], right?.[0]]).toEqual([0, 0]);
    });

    it("moves with the fur as a frame shifts it in the body", () => {
      const [left] = corners(soakClip(20, AT_REST, moved({ y: 10, scale: 2 })));

      expect(left?.[1]).toBe(5);
    });
  });
});

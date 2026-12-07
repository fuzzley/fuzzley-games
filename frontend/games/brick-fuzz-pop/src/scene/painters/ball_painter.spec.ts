import { AIMS } from "@fz/brick-wall/rules/aims";
import { RADIUS } from "@fz/brick-wall/rules/field";
import { bakedScaleOf } from "@fz/brick-wall/scene/atlas";
import { STRAIGHT_UP } from "@fz/brick-wall/view/aim_settings";
import { toCanvas } from "@fz/brick-wall/view/field_metrics";
import { fuzzballGrid } from "@fz/brick-wall/view/fuzzball_art";
import { FLARE_MS } from "@fz/brick-wall/view/timing";
import { FLARE_FROM } from "@fz/core/motion";
import { FUZZBALL_LOOK } from "@fz/phaser/fuzzball";
import type { FlightEvent } from "../../rules/flight/events";
import { MOST_FUZZBALLS } from "../../rules/tuning";
import {
  FLIGHT_FIXTURES,
  type FlightFixture,
} from "../../testing/flight_fixtures";
import { FRAMES } from "../../view/art/frames";
import type { BallView } from "../../view/round_play";
import {
  PLAIN,
  metricsAt,
  placesInLayer,
  rounded,
  showing,
  startBoard,
} from "../testing/wall_scene_harness";

/** The punch round, whose fuzzball flies charged. */
const PUNCH = FLIGHT_FIXTURES.punch;

/** The round a friend flies in, in ink 2. */
const FRIEND = FLIGHT_FIXTURES.friend;

/** The hot shot's round. */
const HOT_SHOT = FLIGHT_FIXTURES.hotShot;

/** How many device pixels a unit of the fuzzball's grid is shown at, on the specs' canvas, whose unit the atlas is baked at. */
const GRID = fuzzballGrid(bakedScaleOf(metricsAt()));

/** The player's fuzzball turning off something, to fly straight left. */
const TURN_LEFT: FlightEvent = {
  kind: "turn",
  at: 1,
  ball: 0,
  x: 4,
  y: 4,
  dx: -1,
  dy: 0,
  off: "side",
};

/** The player's fuzzball yawning, which drops it to the floor. */
const YAWN: FlightEvent = { kind: "yawn", at: 2, ball: 0, x: 4, y: 4 };

/** The player's fuzzball brought down by a drop. */
const DROP: FlightEvent = { kind: "drop", at: 2, ball: 0, x: 4, y: 4 };

/** Returns a fuzzball in the air, by its number, at a place, plain. */
function ballAt(ball: number, x: number, y: number): BallView {
  return { ball, role: "player", x, y, charge: 0, hot: false };
}

/** Returns the launch of a round's player's fuzzball. */
function launchOf(fixture: FlightFixture): { dx: number; dy: number } {
  const [launch] = fixture.round.flight.events;
  if (launch?.kind !== "launch") throw new Error("No launch first.");
  return launch;
}

describe("BallPainter", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("the fuzzballs", () => {
    it("draw the fuzzball waiting on the floor, its fur uncombed, its eyes looking along the aim", async () => {
      const { scene } = await startBoard((shell) => {
        shell.waiting = 3;
      });
      const [body] = scene.balls.bodies;
      const [eyes] = scene.balls.eyes;
      const place = toCanvas(metricsAt(), 3, RADIUS);
      const [dx, dy] = AIMS[STRAIGHT_UP] ?? [0, 0];

      expect({
        frame: body?.frame.name,
        place: { x: body?.x, y: body?.y },
        eyes: { x: eyes?.x, y: eyes?.y, frame: eyes?.frame.name },
      }).toEqual({
        frame: FRAMES.fuzzball(0),
        place,
        eyes: {
          x: place.x + FUZZBALL_LOOK.across * GRID * dx,
          y: place.y - FUZZBALL_LOOK.down * GRID * dy,
          frame: FRAMES.eyes,
        },
      });
    });

    it("comb the waiting fuzzball's fur as the charge rises", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.waiting = 3;
      });

      run.key("keydown", "ArrowUp", "ArrowUp");
      run.key("keydown", "ArrowUp", "ArrowUp");
      run.advance(16);

      expect(scene.balls.bodies[0]?.frame.name).toBe(FRAMES.fuzzball(2));
    });

    it("turn the waiting fuzzball's eyes as the aim turns", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.waiting = 3;
      });

      run.key("keydown", "ArrowRight", "ArrowRight", { shiftKey: true });
      run.advance(16);

      const [dx] = AIMS[STRAIGHT_UP - 1] ?? [0, 0];
      expect(scene.balls.eyes[0]?.x).toBe(
        toCanvas(metricsAt(), 3, RADIUS).x + FUZZBALL_LOOK.across * GRID * dx,
      );
    });

    it("show the waiting fuzzball as a hot shot while it carries that boon", async () => {
      const { scene } = await startBoard((shell) => {
        shell.waiting = 3;
        shell.carried = "hot";
      });

      expect(scene.balls.bodies[0]?.frame.name).toBe(FRAMES.hotShot);
    });

    it.each([
      [2, [3.4, 2.7, 2]],
      [7, [5.6, 6.3, 7]],
    ])(
      "wait at %s with a triple shot's two mates beside it, toward the floor's middle",
      async (waiting, places) => {
        const { scene } = await startBoard((shell) => {
          shell.waiting = waiting;
          shell.carried = "triple";
        });

        expect(
          scene.balls.bodies
            .filter((body) => body.visible)
            .map((body) => ({ x: body.x, frame: body.frame.name })),
        ).toEqual(
          places.map((x) => ({
            x: toCanvas(metricsAt(), x, RADIUS).x,
            frame: FRAMES.fuzzball(0),
          })),
        );
      },
    );

    it("flare the boon in as the wall jumps, from small, past its size, to its size", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.waiting = 3;
        each.carried = "hot";
      });

      shell.beat("jump");
      run.advance(16);
      const first = scene.balls.bodies[0]?.scale ?? 0;
      run.advance(FLARE_MS / 2);
      const halfway = scene.balls.bodies[0]?.scale ?? 0;
      run.advance(FLARE_MS);

      expect({
        first: rounded(first),
        past: halfway > 1,
        last: scene.balls.bodies[0]?.scale,
      }).toEqual({ first: FLARE_FROM, past: true, last: 1 });
    });

    it("flare a triple shot's mates in beside the fuzzball as the wall jumps", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.waiting = 3;
        each.carried = "triple";
      });

      shell.beat("jump");
      run.advance(16);

      // Each one's eyes as far over its middle as its size.
      const [, dy] = AIMS[STRAIGHT_UP] ?? [0, 0];
      const look = FUZZBALL_LOOK.down * GRID * dy;
      expect(
        scene.balls.bodies
          .filter((body) => body.visible)
          .map((body, at) => ({
            scale: rounded(body.scale),
            look: rounded(body.y - (scene.balls.eyes[at]?.y ?? 0)),
          })),
      ).toEqual([
        { scale: FLARE_FROM, look: rounded(look * FLARE_FROM) },
        { scale: FLARE_FROM, look: rounded(look * FLARE_FROM) },
        { scale: 1, look: rounded(look) },
      ]);
    });

    it("flare the eyes in with the boon, as far from its middle as its size", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.waiting = 3;
        each.carried = "hot";
      });

      shell.beat("jump");
      run.advance(16);

      const place = toCanvas(metricsAt(), 3, RADIUS);
      const [, dy] = AIMS[STRAIGHT_UP] ?? [0, 0];
      expect(rounded(scene.balls.eyes[0]?.y ?? 0)).toBe(
        rounded(place.y - FUZZBALL_LOOK.down * GRID * FLARE_FROM * dy),
      );
    });

    it("draw each fuzzball in the air at its middle, at its charge, its eyes the way it flew off", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.fly(PUNCH);
      });
      run.advance(48);

      const [ball] = shell.play?.view.balls ?? [];
      const [body] = scene.balls.bodies;
      const [eyes] = scene.balls.eyes;
      const place = toCanvas(metricsAt(), ball?.x ?? 0, ball?.y ?? 0);
      const { dx, dy } = launchOf(PUNCH);
      expect({
        frame: body?.frame.name,
        place: { x: body?.x, y: body?.y },
        eyes: { x: eyes?.x, y: eyes?.y },
      }).toEqual({
        frame: FRAMES.fuzzball(PUNCH.shot.charge),
        place,
        eyes: {
          x: place.x + FUZZBALL_LOOK.across * GRID * dx,
          y: place.y - FUZZBALL_LOOK.down * GRID * dy,
        },
      });
    });

    it("draw no fuzzball waiting while the player's is in the air", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.fly(PLAIN);
      });

      run.advance(48);

      expect(showing(scene.balls.bodies)).toBe(1);
    });

    it("draw a friend in its ink", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.fly(FRIEND);
      });

      run.advance(200);

      expect(
        scene.balls.bodies
          .filter((body) => body.visible)
          .map((body) => body.frame.name),
      ).toEqual([FRAMES.fuzzball(FRIEND.shot.charge), FRAMES.friend(2)]);
    });

    it("draw a friend in its ink round after round", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.fly(FRIEND);
      });
      run.advance(10000);

      shell.play?.aim(FRIEND.start);
      shell.play?.release(FRIEND.round);
      run.advance(200);

      expect(
        scene.balls.bodies
          .filter((body) => body.visible)
          .map((body) => body.frame.name),
      ).toEqual([FRAMES.fuzzball(FRIEND.shot.charge), FRAMES.friend(2)]);
    });

    it("draw a hot shot in the air as one", async () => {
      const { run, scene } = await startBoard((shell) => {
        shell.fly(HOT_SHOT);
      });

      run.advance(48);

      expect(scene.balls.bodies[0]?.frame.name).toBe(FRAMES.hotShot);
    });

    it("turn a fuzzball's eyes as it turns, and down as it yawns", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.round = { ...each.round, balls: [ballAt(0, 4, 4)] };
      });
      const place = toCanvas(metricsAt(), 4, 4);
      shell.reach([TURN_LEFT, []]);
      run.advance(16);
      const turned = scene.balls.eyes[0]?.x;

      shell.reach([YAWN, []]);
      run.advance(16);

      const eyes = scene.balls.eyes[0];
      expect({ turned, yawned: { x: eyes?.x, y: eyes?.y } }).toEqual({
        turned: place.x - FUZZBALL_LOOK.across * GRID,
        yawned: { x: place.x, y: place.y + FUZZBALL_LOOK.down * GRID },
      });
    });

    it("turn a fuzzball's eyes down as a drop brings it down", async () => {
      const { shell, run, scene } = await startBoard((each) => {
        each.round = { ...each.round, balls: [ballAt(0, 4, 4)] };
      });
      const place = toCanvas(metricsAt(), 4, 4);
      shell.reach([TURN_LEFT, []]);
      run.advance(16);

      shell.reach([DROP, []]);
      run.advance(16);

      const eyes = scene.balls.eyes[0];
      expect({ x: eyes?.x, y: eyes?.y }).toEqual({
        x: place.x,
        y: place.y + FUZZBALL_LOOK.down * GRID,
      });
    });

    it("look up, as one that has not flown off yet", async () => {
      const { scene } = await startBoard((shell) => {
        shell.round = { ...shell.round, balls: [ballAt(3, 4, 4)] };
      });

      expect(scene.balls.eyes[0]?.y).toBe(
        toCanvas(metricsAt(), 4, 4).y - FUZZBALL_LOOK.down * GRID,
      );
    });

    it("hold a body and its eyes for the most fuzzballs in the air, made once", async () => {
      const { scene } = await startBoard();

      expect([scene.balls.bodies.length, scene.balls.eyes.length]).toEqual([
        MOST_FUZZBALLS,
        MOST_FUZZBALLS,
      ]);
    });

    it("show no more fuzzballs than the pool holds", async () => {
      const { scene } = await startBoard((shell) => {
        shell.waiting = 3;
        shell.round = {
          ...shell.round,
          balls: Array.from({ length: MOST_FUZZBALLS + 2 }, (_, ball) =>
            ballAt(ball, 4, 4),
          ),
        };
      });

      expect(showing(scene.balls.bodies)).toBe(MOST_FUZZBALLS);
    });

    it("draw each eye over its own body, and a later body over an earlier's eyes", async () => {
      const { scene } = await startBoard();
      const [body0, body1] = scene.balls.bodies;
      const [eyes0] = scene.balls.eyes;

      if (!body0 || !eyes0 || !body1) throw new Error("No fuzzball.");

      const [first, eyes, second] = placesInLayer([body0, eyes0, body1]);

      expect([eyes, second]).toEqual([(first ?? 0) + 1, (first ?? 0) + 2]);
    });
  });
});

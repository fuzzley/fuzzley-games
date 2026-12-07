import { type Rock, hitRock } from "../../../rules/rocks/rocks";
import { ROCK_RADIUS } from "../../../rules/tuning";
import { ART_PALETTE } from "../../../testing/art_frames";
import {
  type FakeShell,
  MIDDLE,
  metricsOf,
  onCanvas,
  shown,
  slotOf,
  startBoard,
  stillness,
  withShip,
} from "../../../testing/belt_board";
import {
  KEEPER,
  fieldFrom,
  placeRock,
  shipOf,
} from "../../../testing/field_picture";
import { rockFrame } from "../../../view/art/rocks/rock_art";
import { STRUCK_LIGHT } from "../../../view/colors/rock_light";
import { FLASH_MOST } from "../../../view/effects/flourishes/flourish";
import { FLASH_MS } from "../../../view/effects/flourishes/timing";
import { ROCK_ATLAS } from "../../atlas";
import type { BeltScene } from "../../belt_scene";
import {
  NOTHING_PLAYING,
  flashOf,
  keeperOf,
  playingIn,
  rounded,
  shownCount,
} from "../../testing/flourish_helpers";

describe("the rocks", () => {
  it("draw a rock where it is, in its frame, turned as it has turned", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "large", 30, 20);
    rock.angle = 1;

    run.advance(16);

    const body = scene.kit.rocks.bodies[slotOf(shell.field, rock)];
    expect(shown(body)).toEqual([
      onCanvas(metricsOf(shell), 30, 20),
      null,
      null,
      null,
    ]);
    expect([body?.images[0]?.frame.name, body?.images[0]?.rotation]).toEqual([
      rockFrame(rock),
      1,
    ]);
  });

  it("draw a rock between its last place and its next", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      each.alpha = 0.5;
    });
    const rock = placeRock(shell.field, "large", 30, 20);
    rock.lastX = 28;

    run.advance(16);

    expect(shown(scene.kit.rocks.bodies[slotOf(shell.field, rock)])[0]).toEqual(
      onCanvas(metricsOf(shell), 29, 20),
    );
  });

  it("draw a rock reaching past an edge on both sides of it", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "large", 1, 20);
    const { width } = shell.field.torus;

    run.advance(16);

    const metrics = metricsOf(shell);
    expect(shown(scene.kit.rocks.bodies[slotOf(shell.field, rock)])).toEqual([
      onCanvas(metrics, 1, 20),
      onCanvas(metrics, 1 + width, 20),
      null,
      null,
    ]);
  });

  it("draw a rock reaching past the bottom edge at the top too", async () => {
    const { shell, run, scene } = await startBoard();
    const { height } = shell.field.torus;
    const rock = placeRock(shell.field, "large", 30, height - 1);

    run.advance(16);

    const metrics = metricsOf(shell);
    expect(shown(scene.kit.rocks.bodies[slotOf(shell.field, rock)])).toEqual([
      onCanvas(metrics, 30, height - 1),
      null,
      onCanvas(metrics, 30, -1),
      null,
    ]);
  });

  it("draw a rock at a corner four times", async () => {
    const { shell, run, scene } = await startBoard();
    const { width, height } = shell.field.torus;
    const rock = placeRock(shell.field, "large", width - 1, 1);

    run.advance(16);

    const metrics = metricsOf(shell);
    expect(shown(scene.kit.rocks.bodies[slotOf(shell.field, rock)])).toEqual([
      onCanvas(metrics, width - 1, 1),
      onCanvas(metrics, -1, 1),
      onCanvas(metrics, width - 1, 1 + height),
      onCanvas(metrics, -1, 1 + height),
    ]);
  });

  it("draw nothing for a slot that holds no rock", async () => {
    const { scene } = await startBoard();

    const drawn = scene.kit.rocks.bodies.filter((body) =>
      shown(body).some((place) => place !== null),
    );

    // The keeper alone.
    expect(drawn).toHaveLength(1);
  });

  it("hide a rock once it breaks", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "small", 30, 20);
    run.advance(16);
    hitRock(shell.field, rock, 0, 0);

    run.advance(16);

    expect(shown(scene.kit.rocks.bodies[slotOf(shell.field, rock)])).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it("draw a rock that has taken hits and held in its cracked frame", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "large", 30, 20, "iron");
    rock.hits -= 1;

    run.advance(16);

    const body = scene.kit.rocks.bodies[slotOf(shell.field, rock)];
    expect(body?.images[0]?.frame.name).toBe(rockFrame(rock));
  });

  it("draw a piece that takes the slot of the rock it broke from whole", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "large", 30, 20, "iron");
    const slot = slotOf(shell.field, rock);
    rock.hits -= 1;
    run.advance(16);
    hitRock(shell.field, rock, 0, 0, "smashes");

    run.advance(16);

    const piece = shell.field.rocks[slot];
    expect(scene.kit.rocks.bodies[slot]?.images[0]?.frame.name).toBe(
      piece && rockFrame(piece),
    );
  });

  it("draw every rock from the rocks' atlas, lit through its normal map", async () => {
    const { scene } = await startBoard();

    const images = scene.kit.rocks.bodies.flatMap(({ images }) => images);

    expect({
      textures: new Set(images.map((image) => image.texture.key)),
      lit: images.every((image) => image.lighting),
    }).toEqual({ textures: new Set([ROCK_ATLAS]), lit: true });
  });
});

/** Returns where each of a scene's held hit's flashes shows, rounded, those that do. */
function flashesShown(
  scene: BeltScene,
): readonly { readonly x: number; readonly y: number }[] {
  return scene.kit.rocks.flashes
    .filter((flash) => flash.visible)
    .map((flash) => rounded(flash));
}

/**
 * Returns where on the canvas a rock's edge is toward a way, its radius from
 * its middle, rounded.
 */
function edgeToward(
  shell: FakeShell,
  rock: Rock,
  way: { readonly x: number; readonly y: number },
): { readonly x: number; readonly y: number } {
  const reach = ROCK_RADIUS[rock.size] / Math.hypot(way.x, way.y);
  return rounded(
    onCanvas(metricsOf(shell), rock.x + way.x * reach, rock.y + way.y * reach),
  );
}

describe("a held hit's flash", () => {
  it("keeps its rock's crack where motion isn't welcome, flashing and sparking nothing", async () => {
    const { shell, run, scene } = await startBoard(stillness);
    const rock = placeRock(shell.field, "large", MIDDLE.x, MIDDLE.y, "iron");
    hitRock(shell.field, rock, 0, 0);

    run.advance(16);

    const body = scene.kit.rocks.bodies[slotOf(shell.field, rock)];
    expect({
      crack: body?.images[0]?.frame.name,
      ...playingIn(scene, shell),
    }).toEqual({ crack: rockFrame(rock), ...NOTHING_PLAYING });
  });

  it("lights its flash among the lights the rocks are lit by", async () => {
    const { scene } = await startBoard();
    const { lights } = scene.lights;

    expect(
      scene.kit.rocks.flashes.every((flash) => lights.includes(flash)),
    ).toBe(true);
  });

  it("lights its rock's struck faces from its edge toward the field's light while no ship flies, in the glint, at the flash's height", async () => {
    const { shell, run, scene } = await startBoard();
    const rock = placeRock(shell.field, "medium", MIDDLE.x, MIDDLE.y);
    placeRock(shell.field, "small", 50, 30);
    shell.field.events.addRock("hit", rock);

    run.advance(16);

    const pixels = ROCK_RADIUS.medium * metricsOf(shell).unit;
    expect(flashOf(scene)).toEqual({
      at: edgeToward(shell, rock, ART_PALETTE.rockLight.way),
      z: STRUCK_LIGHT.height * pixels,
      radius: STRUCK_LIGHT.reach * pixels,
      intensity: STRUCK_LIGHT.strength * FLASH_MOST,
      color: [1, 1, 1],
    });
  });

  it("lights its rock's struck faces from its edge toward the ship", async () => {
    const { shell, run, scene } = await startBoard(withShip);
    const rock = placeRock(shell.field, "medium", MIDDLE.x, MIDDLE.y);
    const ship = shipOf(shell.field);
    shell.field.events.addRock("hit", rock);

    run.advance(16);

    expect(flashOf(scene)?.at).toEqual(
      edgeToward(shell, rock, { x: ship.x - rock.x, y: ship.y - rock.y }),
    );
  });

  it.each([
    ["past the field's edge, on both copies of the rock", 0.5, [true, true]],
    ["on the field, with one light", ROCK_RADIUS.medium + 0.5, [true, false]],
  ] as const)(
    "lights the struck faces of a rock whose edge toward the ship lies %s",
    async (_, inFromEdge, lit) => {
      const { shell, run, scene } = await startBoard(withShip);
      const ship = shipOf(shell.field);
      const { width } = shell.field.torus;
      const rock = placeRock(shell.field, "medium", width - inFromEdge, ship.y);
      // The ship lies across the field's right edge from the rock.
      Object.assign(ship, { x: 1.5, lastX: 1.5 });
      shell.field.events.addRock("hit", rock);

      run.advance(16);

      const edge = width - inFromEdge + ROCK_RADIUS.medium;
      const metrics = metricsOf(shell);
      expect(flashesShown(scene)).toEqual(
        [
          rounded(onCanvas(metrics, edge, ship.y)),
          rounded(onCanvas(metrics, edge - width, ship.y)),
        ].filter((_place, i) => lit[i]),
      );
    },
  );

  it("puts the flash away once it is over", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addRock("hit", keeperOf(shell.field));

    run.advance(FLASH_MS + 32);

    expect(shownCount(scene.kit.rocks.flashes)).toBe(0);
  });

  it("flashes no sooner after the last flash than is safe, but sparks each time", async () => {
    const { shell, run, scene } = await startBoard();
    const second = placeRock(shell.field, "medium", MIDDLE.x, MIDDLE.y);
    shell.field.events.addRock("hit", keeperOf(shell.field));
    run.advance(FLASH_MS + 32);
    shell.field.events.addRock("hit", second);

    run.advance(16);

    expect({
      flash: shownCount(scene.kit.rocks.flashes),
      sparks: scene.kit.debris.heldHits.all.filter(({ at }) => at > -Infinity)
        .length,
    }).toEqual({ flash: 0, sparks: 2 });
  });

  it("flashes a new field's first held hit, however lately the last field flashed", async () => {
    const { shell, run, scene } = await startBoard();
    shell.field.events.addRock("hit", keeperOf(shell.field));
    run.advance(FLASH_MS + 32);
    shell.field = fieldFrom(KEEPER);
    shell.field.events.addRock("hit", keeperOf(shell.field));

    run.advance(16);

    expect(scene.kit.rocks.flashes[0].visible).toBe(true);
  });
});

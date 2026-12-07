import { strokesOf } from "@fz/phaser/testing";
import { GameObjects } from "phaser";
import { stepsIn } from "../../../rules/stepper";
import { DASH_RECHARGE_MS } from "../../../rules/tuning";
import { ART_PALETTE } from "../../../testing/art_frames";
import {
  BOARD,
  deckFor,
  layersOf,
  shownAt,
  startBoard,
  withDeck,
  withShip,
} from "../../../testing/belt_board";
import { shipOf } from "../../../testing/field_picture";
import { rechargeRing } from "../../../view/steering/deck";
import { REST_ALPHA, REST_KNOB_ALPHA } from "./deck_painter";

describe("the deck", () => {
  /**
   * Returns how an image of the deck shows: where, in what color, how opaque;
   * or null where it doesn't.
   */
  function look(
    image: GameObjects.Image,
  ): { x: number; y: number; tint: number; alpha: number } | null {
    return image.visible
      ? { x: image.x, y: image.y, tint: image.tintTopLeft, alpha: image.alpha }
      : null;
  }

  it("draws nothing on a board with no deck", async () => {
    const { scene } = await startBoard();

    const drawn = layersOf(scene)
      .get("deck")
      ?.getChildren()
      .filter(
        (object) => object instanceof GameObjects.Image && object.visible,
      );

    expect(drawn).toEqual([]);
  });

  it("shows the stick faintly where it waits, and the buttons at rest", async () => {
    const { shell, scene } = await startBoard(withDeck);
    const deck = deckFor(shell);
    const { stick, fire, dash } = deck;
    if (!fire) throw new Error("The deck has no Fire.");
    const waits = { x: stick.x, y: stick.y };

    const { rest, knob, base } = scene.kit.deck;

    expect({
      rest: look(rest),
      knob: look(knob),
      base: look(base),
      fire: look(scene.kit.deck.fire.disc),
      symbol: look(scene.kit.deck.dash.symbol),
    }).toEqual({
      rest: { ...waits, tint: ART_PALETTE.muted, alpha: REST_ALPHA },
      knob: { ...waits, tint: ART_PALETTE.muted, alpha: REST_KNOB_ALPHA },
      base: null,
      fire: { x: fire.x, y: fire.y, tint: ART_PALETTE.deck, alpha: 1 },
      symbol: {
        x: dash.x,
        y: dash.y,
        tint: ART_PALETTE.muted,
        alpha: 1,
      },
    });
  });

  it("draws the stick where a finger holds it, its knob in the accent", async () => {
    const { shell, run, scene } = await startBoard(withDeck);
    const { x, y } = deckFor(shell).stick;

    run.touch("start", x, y);
    run.advance(16);

    const { base, knob, rest } = scene.kit.deck;
    expect({
      base: look(base),
      knob: look(knob),
      rest: look(rest),
    }).toEqual({
      base: { x, y, tint: ART_PALETTE.deck, alpha: 1 },
      knob: { x, y, tint: ART_PALETTE.accent, alpha: 1 },
      rest: null,
    });
  });

  it.each([
    ["turns", 0.3, [ART_PALETTE.muted, REST_ALPHA], ART_PALETTE.line],
    ["thrusts", 0.75, [ART_PALETTE.accent, 1], ART_PALETTE.line],
    ["pushes to its edge", 1, [ART_PALETTE.accent, 1], ART_PALETTE.accent],
  ])(
    "follows the knob over its base, lighting the stick's rings, as it %s",
    async (_, out, thrust, edge) => {
      const { shell, run, scene } = await startBoard(withDeck);
      const { x, y, radius } = deckFor(shell).stick;
      run.touch("start", x, y);

      run.touch("move", x + out * radius, y);
      run.advance(16);

      const { deck } = scene.kit;
      expect({
        base: deck.base.x,
        knob: deck.knob.x,
        thrust: [deck.thrust.tintTopLeft, deck.thrust.alpha],
        edge: deck.edge.tintTopLeft,
      }).toEqual({ base: x, knob: x + out * radius, thrust, edge });
    },
  );

  it("fills a button in the accent while a finger presses it", async () => {
    const { shell, run, scene } = await startBoard(withDeck);
    const { x, y } = deckFor(shell).dash;

    run.touch("start", x, y);
    run.advance(16);

    const { disc, ring, symbol } = scene.kit.deck.dash;
    expect([disc, ring, symbol].map((image) => image.tintTopLeft)).toEqual([
      ART_PALETTE.accent,
      ART_PALETTE.accent,
      ART_PALETTE.onAccent,
    ]);
  });

  it("draws no Fire where fire is held by itself", async () => {
    const { scene } = await startBoard((shell) => {
      shell.setting = { ...BOARD, deck: true, fireByItself: true };
    });

    const { disc, ring, symbol } = scene.kit.deck.fire;

    expect([disc, ring, symbol].map(shownAt)).toEqual([null, null, null]);
  });

  it("rings Dash as it recharges", async () => {
    const { shell, run, scene } = await startBoard((each) => {
      withShip(each);
      withDeck(each);
    });
    shipOf(shell.field).rechargeSteps = stepsIn(DASH_RECHARGE_MS) / 2;

    run.advance(16);

    // Half the ring, from its top round to its foot.
    expect(strokesOf(scene.kit.deck.recharge)).toEqual([
      {
        ...rechargeRing(deckFor(shell).dash, 1, {
          x: 0,
          y: 0,
          radius: 0,
          width: 0,
        }),
        start: -Math.PI / 2,
        end: Math.PI / 2,
        anticlockwise: false,
        color: ART_PALETTE.accent,
      },
    ]);
  });

  it("draws no ring round Dash once it is charged", async () => {
    const { scene } = await startBoard(withDeck);

    expect(strokesOf(scene.kit.deck.recharge)).toEqual([]);
  });

  it("shows the deck as the board comes to show it", async () => {
    const { shell, run, scene } = await startBoard();

    withDeck(shell);
    run.advance(16);

    expect(shownAt(scene.kit.deck.rest)).toEqual({
      x: deckFor(shell).stick.x,
      y: deckFor(shell).stick.y,
    });
  });

  it("hides the deck as the board stops showing it", async () => {
    const { shell, run, scene } = await startBoard(withDeck);

    shell.setting = BOARD;
    run.advance(16);

    expect(
      [scene.kit.deck.rest, scene.kit.deck.dash.disc].map(shownAt),
    ).toEqual([null, null]);
  });
});

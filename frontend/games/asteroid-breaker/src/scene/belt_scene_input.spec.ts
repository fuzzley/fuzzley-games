import { NO_INSETS } from "@fz/phaser/insets";
import { Core } from "phaser";
import {
  deckFor,
  metricsOf,
  onCanvas,
  startBoard,
  withDeck,
} from "../testing/belt_board";
import type { Deck } from "../view/steering/deck";
import { MOST_FINGERS } from "../view/steering/steering";
import { makeBeltScene } from "./belt_scene";

describe("the steering", () => {
  it("follows as many fingers at once as it reads", async () => {
    const { run } = await startBoard();

    expect(run.game.input.pointersTotal).toBe(MOST_FINGERS);
  });

  it("adds no fingers for a scene built after another in the same game", async () => {
    const { shell, run } = await startBoard();
    const next = makeBeltScene(shell)({
      insets: () => NO_INSETS,
      ready: () => undefined,
    });

    run.game.scene.add(next.key, next, true);
    run.advance(16);

    expect(run.game.input.pointersTotal).toBe(MOST_FINGERS);
  });

  it("is handed to the shell each frame, a held key's push in it", async () => {
    const { shell, run } = await startBoard();

    run.key("keydown", "ArrowUp");
    run.advance(16);

    expect(shell.lastSteer().thrust).toBe(1);
  });

  it("is let go of as the key is", async () => {
    const { shell, run } = await startBoard();
    run.key("keydown", "ArrowUp");
    run.advance(16);

    run.key("keyup", "ArrowUp");
    run.advance(16);

    expect(shell.lastSteer().thrust).toBe(0);
  });

  it("takes the mouse's main button as fire", async () => {
    const { shell, run } = await startBoard();

    run.pointer("down", 300, 200);
    run.advance(16);

    expect(shell.lastSteer().fire).toBe(true);
  });

  it("lets go of fire as the mouse's button is", async () => {
    const { shell, run } = await startBoard();
    run.pointer("down", 300, 200);
    run.advance(16);

    run.pointer("up", 300, 200);
    run.advance(16);

    expect(shell.lastSteer().fire).toBe(false);
  });

  it("aims the ship where the mouse moves on the field", async () => {
    const { shell, run } = await startBoard();
    const metrics = metricsOf(shell);

    run.pointer("move", 300, 200);
    run.advance(16);

    const aim = shell.lastSteer().aim;
    expect(aim?.x).toBeCloseTo((300 - metrics.x) / metrics.unit, 9);
    expect(aim?.y).toBeCloseTo((200 - metrics.y) / metrics.unit, 9);
  });

  it("lets go of every key held as the focus leaves the board", async () => {
    const { shell, run, keys } = await startBoard();
    run.key("keydown", "ArrowUp");
    run.advance(16);

    keys.dispatchEvent(new FocusEvent("focusout", { relatedTarget: null }));
    run.advance(16);

    expect(shell.lastSteer().thrust).toBe(0);
  });

  it("keeps a key held as the focus moves to a button on the board", async () => {
    const { shell, run, keys } = await startBoard();
    const resume = document.createElement("button");
    keys.append(resume);
    run.key("keydown", "ArrowUp");
    run.advance(16);

    keys.dispatchEvent(new FocusEvent("focusout", { relatedTarget: resume }));
    run.advance(16);

    expect(shell.lastSteer().thrust).toBe(1);
  });

  it("lets go of every key held as the window loses the player", async () => {
    const { shell, run } = await startBoard();
    run.key("keydown", "ArrowUp");

    run.game.events.emit(Core.Events.BLUR);
    run.advance(16);

    expect(shell.lastSteer().thrust).toBe(0);
  });

  it("lets go of every key held as the page hides", async () => {
    const { shell, run } = await startBoard();
    run.key("keydown", "ArrowUp");

    run.game.events.emit(Core.Events.HIDDEN);
    run.advance(16);

    expect(shell.lastSteer().thrust).toBe(0);
  });

  it("goes on with a paused game at a key that flies the ship, once a press", async () => {
    const { shell, run } = await startBoard();

    run.key("keydown", "Space", " ");
    run.key("keydown", "Space", " ", { repeat: true });

    expect(shell.commands).toEqual(["go"]);
  });

  it("passes on what a key asks, once a press", async () => {
    const { shell, run } = await startBoard();

    run.key("keydown", "Escape", "Escape");
    run.key("keydown", "Escape", "Escape", { repeat: true });

    expect(shell.commands).toEqual(["pause"]);
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Alt", { altKey: true }],
    ["Meta", { metaKey: true }],
  ] as const)(
    "leaves the browser its shortcuts with %s",
    async (_, modifiers) => {
      const { shell, run } = await startBoard();

      run.key("keydown", "KeyP", "p", modifiers);
      run.key("keydown", "ArrowUp", "ArrowUp", modifiers);
      run.advance(16);

      expect({
        commands: shell.commands,
        thrust: shell.lastSteer().thrust,
      }).toEqual({ commands: [], thrust: 0 });
    },
  );

  it("ignores a key the game doesn't use", async () => {
    const { shell, run } = await startBoard();

    run.key("keydown", "KeyQ", "q");
    run.advance(16);

    expect(shell.commands).toEqual([]);
  });

  it.each([
    ["the stick", (deck: Deck) => deck.stick],
    ["Dash", (deck: Deck) => deck.dash],
  ])("asks to go on at a finger on %s", async (_, part) => {
    const { shell, run } = await startBoard(withDeck);
    const { x, y } = part(deckFor(shell));

    run.touch("start", x, y);

    expect(shell.commands).toEqual(["go"]);
  });

  it("asks nothing at a finger on the field", async () => {
    const { shell, run } = await startBoard(withDeck);
    const { x, y } = onCanvas(metricsOf(shell), 10, 10);

    run.touch("start", x, y);

    expect(shell.commands).toEqual([]);
  });
});

import { RADIUS } from "@fz/brick-wall/rules/field";
import { STRAIGHT_UP } from "@fz/brick-wall/view/aim_settings";
import { aimToward } from "@fz/brick-wall/view/aiming";
import { toCanvas } from "@fz/brick-wall/view/field_metrics";
import { Core } from "phaser";
import type { FieldCommand } from "../view/steering/controls";
import {
  ballAt,
  metricsAt,
  resizeTo,
  startBoard,
} from "./testing/scene_harness";

describe("RickashayScene input", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("the keys", () => {
    it.each<[string, string, FieldCommand]>([
      ["KeyF", "f", "fast"],
      ["KeyX", "x", "skip"],
      ["KeyG", "g", "readGuide"],
      ["KeyR", "r", "readRows"],
      ["Escape", "Escape", "pause"],
    ])("ask what %s asks of the game", async (code, key, command) => {
      const { shell, run } = await startBoard();

      run.key("keydown", code, key);
      run.advance(16);

      expect(shell.commands).toEqual([command]);
    });

    it("ask nothing again as a key held repeats", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "KeyF", "f");
      run.key("keydown", "KeyF", "f", { repeat: true });
      run.advance(16);

      expect(shell.commands).toEqual(["fast"]);
    });

    it("leave the browser its shortcuts", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "KeyF", "f", { ctrlKey: true });
      run.advance(16);

      expect(shell.commands).toEqual([]);
    });

    it("turn the aim as an arrow key is pressed, and ask nothing of the game", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "ArrowLeft", "ArrowLeft");
      run.advance(16);

      expect({
        turned: shell.lastAim()?.aim !== STRAIGHT_UP,
        keyed: shell.aims.some((aim) => aim.keyed),
        commands: shell.commands,
      }).toEqual({ turned: true, keyed: true, commands: [] });
    });

    it("let the shot fly at Space", async () => {
      const { shell, run } = await startBoard();

      run.key("keydown", "Space", " ");
      run.advance(16);

      expect(shell.aims.some((aim) => aim.release)).toBe(true);
    });
  });

  describe("the pointer", () => {
    it("aims a pointing mouse from where the fuzzball waits", async () => {
      const { shell, run } = await startBoard((each) => {
        each.show({ ball: ballAt(2) });
      });
      const at = toCanvas(metricsAt(), 6, 6);

      run.pointer("move", at.x, at.y);
      run.advance(16);

      expect(shell.lastAim()?.aim).toBe(aimToward(4, 6 - RADIUS));
    });

    it("keeps aiming from where the fuzzball last waited while it flies", async () => {
      const { shell, run } = await startBoard((each) => {
        each.show({ ball: ballAt(2) });
      });
      shell.show({ ball: ballAt(7, { y: 3, dx: 1, dy: 1 }) });
      run.advance(16);

      const at = toCanvas(metricsAt(), 6, 6);
      run.pointer("move", at.x, at.y);
      run.advance(16);

      expect(shell.lastAim()?.aim).toBe(aimToward(4, 6 - RADIUS));
    });

    it("keeps aiming from where the fuzzball last waited while it drops home", async () => {
      const { shell, run } = await startBoard((each) => {
        each.show({ ball: ballAt(2) });
      });
      shell.show({ ball: ballAt(7, { y: 3, home: true }) });
      run.advance(16);

      const at = toCanvas(metricsAt(), 6, 6);
      run.pointer("move", at.x, at.y);
      run.advance(16);

      expect(shell.lastAim()?.aim).toBe(aimToward(4, 6 - RADIUS));
    });

    it("aims a pointer on the field as a new layout lays it out", async () => {
      const board = await startBoard((each) => {
        each.show({ ball: ballAt(2) });
      });
      resizeTo(board, 600, 500);

      const at = toCanvas(metricsAt(600, 500), 6, 6);
      board.run.pointer("move", at.x, at.y);
      board.run.advance(16);

      expect(board.shell.lastAim()?.aim).toBe(aimToward(4, 6 - RADIUS));
    });

    it("lets the shot fly as a mouse's press is let go", async () => {
      const { shell, run } = await startBoard();
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(16);

      run.pointer("up", at.x, at.y);
      run.advance(16);

      expect(shell.lastAim()?.release).toBe(true);
    });

    it("lets the shot fly as a mouse's press is let go past the canvas", async () => {
      const { shell, run } = await startBoard();
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(16);

      run.pointer("up", at.x, at.y, { on: document.body });
      run.advance(16);

      expect(shell.lastAim()?.release).toBe(true);
    });

    it("leaves the aim where it is as a press is let go, where the settings let the shot fly only by the bar's Release", async () => {
      const { shell, run } = await startBoard();
      shell.releaseSet = "byButton";
      run.advance(16);
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(16);

      run.pointer("up", at.x, at.y);
      run.advance(16);

      expect(shell.aims.some((aim) => aim.release)).toBe(false);
    });

    it("hands the steering how the mouse and fingers aim as the settings change", async () => {
      const { shell, run } = await startBoard((each) => {
        each.show({ ball: ballAt(2) });
      });
      shell.aimingSet = "pullBack";
      run.advance(16);

      const at = toCanvas(metricsAt(), 6, 6);
      run.pointer("move", at.x, at.y);
      run.advance(16);

      expect(shell.lastAim()?.aim).toBe(STRAIGHT_UP);
    });

    it("turns the aim an aim each turn of the wheel", async () => {
      const { shell, run } = await startBoard();
      const at = toCanvas(metricsAt(), 4.5, 6);

      run.wheel(100, at.x, at.y);
      run.advance(16);

      expect(shell.lastAim()?.aim).toBe(STRAIGHT_UP - 1);
    });

    it("calls the press off as the player looks away", async () => {
      const { shell, run } = await startBoard();
      const at = toCanvas(metricsAt(), 4.5, 6);
      run.pointer("down", at.x, at.y);
      run.advance(16);

      run.game.events.emit(Core.Events.BLUR);
      run.advance(16);
      run.pointer("up", at.x, at.y);
      run.advance(16);

      expect(shell.aims.some((aim) => aim.release)).toBe(false);
    });
  });
});

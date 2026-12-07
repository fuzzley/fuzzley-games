import { SpritePlayer } from "@fz/phaser/sound";
import { hitBrick } from "../rules/bricks/bricks";
import { cellIndex, cellMiddleX } from "../rules/grid";
import { BRICKS_TOP } from "../rules/tuning";
import {
  brickAt,
  eventsOf,
  playWithoutBall,
  stepTimes,
  throwBall,
} from "../testing/field_picture";
import { SOUNDS } from "../view/effects/effects";
import { HOLD_MS } from "../view/effects/timing";
import spritemap from "./sounds/sounds.json";
import { ROWS_DRAWN, startBoard, stillness } from "./testing/board";
import {
  clearLevel,
  shardsOf,
  stepSlider,
  turnOffBumper,
} from "./testing/scene_helpers";

describe("BricksScene sounds", () => {
  describe("the sounds", () => {
    /**
     * Returns each sound the scenes play from now on, with how far it rose,
     * as they play it. The sprite can't load headless, so playing leaves
     * nothing else to look at.
     */
    function soundsPlayed(): [string, number][] {
      const played: [string, number][] = [];
      vi.spyOn(SpritePlayer.prototype, "play").mockImplementation(
        (name: string, config) => {
          played.push([name, config?.detune ?? 0]);
        },
      );
      return played;
    }

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it("are the view's, in the sprite's order", () => {
      expect(Object.keys(spritemap.spritemap)).toEqual(SOUNDS);
    });

    it("can be heard while the player wants them", async () => {
      const { scene } = await startBoard();

      expect(scene.sound.mute).toBe(false);
    });

    it("are muted while the player wants none", async () => {
      const { shell, run, scene } = await startBoard();

      shell.wantsSound = false;
      run.advance(16);

      expect(scene.sound.mute).toBe(true);
    });

    it("play a broken brick's, risen along its streak's scale", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();
      shell.field.streak = 4;

      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, 3);
      run.advance(16);

      expect(played).toEqual([["broken", 900]]);
    });

    it("play a key's chime, risen along its streak's scale, and the gates' sweep as the last key opens them", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["ok="]);
      });
      const played = soundsPlayed();
      shell.field.streak = 2;

      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([
        ["key", 400],
        ["gates", 0],
      ]);
    });

    it("rattle a cage's bars as a hit bends one", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["oc"]);
      });
      const played = soundsPlayed();

      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([["cage", 0]]);
    });

    it("play a broken brick's bloop and a cage's rattle as it frees its friend", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["oc"]);
        playWithoutBall(each.field);
      });
      const cage = brickAt(shell.field, 1, 0);
      hitBrick(shell.field, cage, 3, BRICKS_TOP + 1);
      run.advance(16);
      const played = soundsPlayed();

      hitBrick(shell.field, cage, 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([
        ["broken", 0],
        ["cage", 0],
      ]);
    });

    it("boing a bumper as a ball turns off it", async () => {
      const played = soundsPlayed();

      await turnOffBumper();

      expect(played).toEqual([["bumper", 0]]);
    });

    it("boing a bumper as a bolt strikes it", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["oO"]);
      });
      const played = soundsPlayed();

      hitBrick(shell.field, brickAt(shell.field, 1, 0), 3, BRICKS_TOP + 1);
      run.advance(16);

      expect(played).toEqual([["bumper", 0]]);
    });

    it("whoosh as a ball comes out of a portal's twin", async () => {
      const { shell, run } = await startBoard((each) => {
        each.showField(["o", "......@", "", "", "", "", "", "", "......@"]);
      });
      throwBall(shell.field, cellMiddleX(cellIndex(6, 8)), 12, 0);
      stepTimes(shell.field, 4);
      const played = soundsPlayed();

      run.advance(16);

      expect({ events: eventsOf(shell.field), played }).toEqual({
        events: ["portalled"],
        played: [["portal", 0]],
      });
    });

    it("play nothing as a slider steps on the field's beat", async () => {
      const { shell, run } = await stepSlider();
      const played = soundsPlayed();

      run.advance(16);

      expect({ events: eventsOf(shell.field), played }).toEqual({
        events: ["slid"],
        played: [],
      });
    });

    it("play the clear's chord once the last brick's hit has held", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();
      clearLevel(shell);
      run.advance(16);

      run.advance(HOLD_MS - 16);
      const holding = [...played];
      run.advance(16);

      expect({ holding, held: played }).toEqual({
        holding: [["broken", 200]],
        held: [
          ["broken", 200],
          ["cleared", 0],
        ],
      });
    });

    it("play the clear's chord after the hold where the player prefers less motion too", async () => {
      const { shell, run } = await startBoard(stillness);
      const played = soundsPlayed();
      clearLevel(shell);
      run.advance(16);

      run.advance(HOLD_MS - 16);
      const holding = [...played];
      run.advance(16);

      expect({ holding, held: played }).toEqual({
        holding: [["broken", 200]],
        held: [
          ["broken", 200],
          ["cleared", 0],
        ],
      });
    });

    it("play the chime once, after the hold, as the points bring a life with the clear", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();
      clearLevel(shell);
      shell.chimesCalled += 1;
      run.advance(16);

      run.advance(HOLD_MS - 16);
      const holding = [...played];
      run.advance(16);

      expect({ holding, held: played }).toEqual({
        holding: [["broken", 200]],
        held: [
          ["broken", 200],
          ["cleared", 0],
        ],
      });
    });

    it("play the last level's chord at once as a new level starts during its wait", async () => {
      const { shell, run } = await startBoard(stillness);
      const played = soundsPlayed();
      clearLevel(shell);
      run.advance(16);

      shell.showField(ROWS_DRAWN);
      run.advance(16);

      expect(played).toEqual([
        ["broken", 200],
        ["cleared", 0],
      ]);
    });

    it("play the chime each time the shell calls for it", async () => {
      const { shell, run } = await startBoard();
      const played = soundsPlayed();

      shell.chimesCalled += 1;
      run.advance(16);
      run.advance(16);
      shell.chimesCalled += 1;
      run.advance(16);

      expect(played).toEqual([
        ["cleared", 0],
        ["cleared", 0],
      ]);
    });

    it("play no chime the shell called for before the scene began", async () => {
      const played = soundsPlayed();

      await startBoard((shell) => {
        shell.chimesCalled = 3;
      });

      expect(played).toEqual([]);
    });

    it("leave the field playing where they can't be loaded", async () => {
      const { shell, run, scene } = await startBoard();

      hitBrick(shell.field, brickAt(shell.field, 0, 0), 1, 3);
      run.advance(16);

      expect(scene.sounds.loaded).toBe(false);
      expect(shardsOf(scene)).not.toHaveLength(0);
    });
  });
});

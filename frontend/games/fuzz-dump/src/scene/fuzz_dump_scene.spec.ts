import { type Insets, NO_INSETS } from "@fz/phaser/insets";
import type { PixelRect } from "@fz/phaser/layout";
import { pixelRatioOf } from "@fz/phaser/scene";
import type { Clump } from "../rules/clumps/clump";
import { SHAKE_COST } from "../rules/game/scoring";
import { nodOffMs } from "../rules/beats/beats";
import type { PlayEvent } from "../rules/play/events";
import { playOf } from "../rules/play/play";
import { PINNED_TIMING } from "../rules/timing";
import { cellAt } from "../rules/tray/tray";
import { gameOn } from "../testing/game_on";
import {
  type Board,
  DARK,
  LIGHT,
  SceneShell,
  startBoard,
} from "../testing/scene_shell";
import { clumpFuzzballId } from "../view/board/clump_ids";
import { eyesFrame } from "../view/art/frame_names";
import { FrameBook, type FuzzballDraw } from "../view/board/frame";
import { type BoardLayout, layoutOf } from "../view/board/layout";
import { PINNED_LIFE_FEEL } from "../view/life/life_feel";
import {
  type ClumpLook,
  clumpLookAt,
  createClumpMemory,
  rememberClump,
} from "../view/timeline/clump_motion";
import { type Feel, PINNED_FEEL, feelFor } from "../view/timeline/feel";
import { playMsAtStep, playMsOf } from "../view/timeline/play_ms";
import type { FuzzDumpScene } from "./fuzz_dump_scene";

/** Says the canvas a board is laid out on: 400 × 400 and no chrome, unless given. */
interface Canvas {
  readonly width?: number;
  readonly insets?: Insets;
}

/** Where the tray and its wall lie on the canvas, in device pixels. */
interface TrayRects {
  readonly tray: PixelRect;
  readonly wall: PixelRect;
}

/** Returns where the board lies on a canvas, at the pixel ratio the scene renders at. */
function layoutFor(
  scene: FuzzDumpScene,
  { width = 400, insets = NO_INSETS }: Canvas = {},
): BoardLayout {
  return layoutOf({
    width,
    height: 400,
    pixelRatio: pixelRatioOf(scene),
    insets,
  });
}

/** Returns where the scene drew the tray and its wall. */
function drawn(scene: FuzzDumpScene): TrayRects {
  const { tray, wall } = scene.tray;
  return {
    tray: { x: tray.x, y: tray.y, width: tray.width, height: tray.height },
    wall: { x: wall.x, y: wall.y, width: wall.width, height: wall.height },
  };
}

/** Returns where the layout puts the tray and its wall: over the whole board, and around it. */
function expected({ board, wall }: BoardLayout): TrayRects {
  const { x, y, width, height } = board;
  return {
    tray: { x, y, width, height },
    wall: {
      x: x - wall,
      y: y - wall,
      width: width + 2 * wall,
      height: height + 2 * wall,
    },
  };
}

/** Returns the last rest the play handed the scene. */
function lastRest(
  shell: SceneShell,
): Extract<PlayEvent, { type: "rested" }> | undefined {
  return shell.heard
    .filter(
      (event): event is Extract<PlayEvent, { type: "rested" }> =>
        event.type === "rested",
    )
    .at(-1);
}

/** A game with one green fuzzball on the floor 2 from the left wall, its id 1, and no clump in play. */
function gameWithOne(): SceneShell {
  return new SceneShell(gameOn(["..4....."], null));
}

/** Presses Space a frame at a time, dropping each clump as it comes in, till the game ends or so many frames pass. */
function dropTillOver({ shell, run }: Board, mostFrames: number): void {
  for (let frame = 0; shell.playing && frame < mostFrames; frame++) {
    run.key("keydown", "Space", " ");
    run.key("keyup", "Space", " ");
    run.advance(16);
  }
}

/** Returns a board whose game has just dropped its first clump, Relaxed on so the next doesn't fall. */
async function justDropped(): ReturnType<typeof startBoard> {
  const board = await startBoard();
  board.shell.command({ type: "relax", on: true });
  board.shell.command({ type: "drop" });
  board.run.advance(16);
  return board;
}

/** A square clump, its top left fuzzball on a row of the tray, 2 from the left wall. */
function squareOn(row: number): Clump {
  return { shape: "square", turn: 0, at: { x: 2, y: row } };
}

/** A game of three fuzzballs on the floor, ids 1 to 3, a square clump in the air, and the meter full, so the pile may be shaken. */
function fullMeter(): SceneShell {
  const game = gameOn(["123....."], squareOn(4));
  game.static = SHAKE_COST;
  return new SceneShell(game);
}

/**
 * Returns how the clump's own motions draw a clump so long after an event
 * came, as the view works it out, in a feel, the pinned one unless given.
 */
function lookAfter(
  event: PlayEvent,
  ms: number,
  feel: Feel = PINNED_FEEL,
): ClumpLook {
  const memory = createClumpMemory();
  rememberClump(memory, event, playMsOf(0), feel);
  return clumpLookAt(memory, false, playMsOf(ms), feel, {
    x: 0,
    y: 0,
    scaleX: 1,
    scaleY: 1,
  });
}

/** A clump coming in from the crowd, as a new game's first does. */
const ARRIVED: PlayEvent = { type: "arrived", shape: "tee", fromPocket: false };

/** A move a column right. */
const MOVED: PlayEvent = { type: "moved", by: 1 };

/** Returns how the scene drew a fuzzball, by its id. */
function drawOf(scene: FuzzDumpScene, id: number): FuzzballDraw {
  return scene.frame.fuzzballs.find((fuzzball) => fuzzball.id === id)!;
}

/** A row 1 short of full on the floor, its gap at the right wall, ids 1 to 7 from the left. */
const ROW_1_SHORT = ["1234123."];

/** A game of `ROW_1_SHORT` and a square clump in the air over ids 3 and 4, Relaxed on so it doesn't fall. */
async function clumpOverARow(): ReturnType<typeof startBoard> {
  const shell = new SceneShell(gameOn(ROW_1_SHORT, squareOn(4)));
  shell.command({ type: "relax", on: true });
  return startBoard(shell);
}

/** A game whose square clump is in the air, Relaxed on so it doesn't fall. */
async function clumpInAir(): ReturnType<typeof startBoard> {
  const shell = new SceneShell(gameOn(["........"], squareOn(4)));
  shell.command({ type: "relax", on: true });
  return startBoard(shell);
}

/**
 * Returns a count of the frames the scene works out from now on, till the
 * test finishes: the frame is written over in place, so only the writes
 * tell one worked out anew.
 */
function watchFrameWrites(): () => number {
  const write = vi.spyOn(FrameBook.prototype, "write");
  onTestFinished(() => {
    write.mockRestore();
  });
  return () => write.mock.calls.length;
}

describe("FuzzDumpScene", () => {
  it("says it is ready once it has drawn its first frame", async () => {
    const { run } = await startBoard();

    expect(run.ready).toBe(true);
  });

  describe("the play", () => {
    it("moves the game on by each frame's time", async () => {
      const { shell, run } = await startBoard();

      run.advance(32, 16);

      expect(shell.ticks.slice(-2)).toEqual([16, 16]);
    });

    it("works out the frame of the game the shell shows", async () => {
      const { scene } = await startBoard(gameWithOne());

      expect(scene.frame.fuzzballs.map(({ id }) => id)).toEqual([1]);
    });

    it("plays a rest the play hands it as a moment from its step", async () => {
      const { shell, run, scene } = await startBoard();

      shell.command({ type: "drop" });
      run.advance(16);

      expect(scene.moment?.startMs).toBe(playMsAtStep(lastRest(shell)!.at));
    });

    it("plays a moment in Less motion's feel once the player doesn't welcome motion", async () => {
      const { shell, run, scene } = await startBoard();
      shell.welcomesMotion = false;

      shell.command({ type: "drop" });
      run.advance(16);

      expect(scene.moment?.timeline.feel).toEqual(feelFor(PINNED_FEEL, false));
    });

    it("plays a moment in the feel the shell hands it", async () => {
      const { shell, run, scene } = await startBoard();
      shell.tunedFeel = { ...PINNED_FEEL, squash: 0.5 };

      shell.command({ type: "drop" });
      run.advance(16);

      expect(scene.moment?.timeline.feel).toEqual(shell.tunedFeel);
    });

    it("keeps the numbers of the feel the shell hands it in Less motion", async () => {
      const { shell, run, scene } = await startBoard();
      shell.tunedFeel = { ...PINNED_FEEL, squash: 0.5 };
      shell.welcomesMotion = false;

      shell.command({ type: "drop" });
      run.advance(16);

      expect(scene.moment?.timeline.feel).toEqual(
        feelFor(shell.tunedFeel, false),
      );
    });

    it("shakes the board 3 frames into a shake while the player welcomes motion", async () => {
      const { shell, run, scene } = await startBoard(fullMeter());
      shell.command({ type: "shake" });

      run.advance(48, 16);

      const { scrollX, scrollY } = scene.cameras.main;
      expect([scrollX, scrollY]).not.toEqual([0, 0]);
    });

    it("plays the moment under way in Less motion's feel at once, as the player turns it on, from the same start", async () => {
      const { shell, run, scene } = await startBoard(fullMeter());
      shell.command({ type: "shake" });
      run.advance(32, 16);
      const startMs = scene.moment?.startMs;

      shell.welcomesMotion = false;
      run.advance(16);

      const { scrollX, scrollY } = scene.cameras.main;
      expect({
        feel: scene.moment?.timeline.feel,
        startMs: scene.moment?.startMs,
        scroll: [scrollX, scrollY],
      }).toEqual({
        feel: feelFor(PINNED_FEEL, false),
        startMs,
        scroll: [0, 0],
      });
    });

    it("plays a shake on the tray as it found it, so the fuzzballs it doesn't move stand on end too", async () => {
      const { shell, run, scene } = await startBoard(fullMeter());

      shell.command({ type: "shake" });
      run.advance(16);

      expect([...(scene.moment?.timeline.tracks.keys() ?? [])]).toEqual([
        1, 2, 3,
      ]);
    });

    it("keeps a moment past its end while a fuzzball of it still moves", async () => {
      const { shell, scene } = await justDropped();

      const { moment } = scene;
      expect({
        kept: moment !== null,
        pastItsEnd:
          moment !== null &&
          shell.playMs() >= moment.startMs + moment.timeline.endMs,
      }).toEqual({ kept: true, pastItsEnd: true });
    });

    it("lets a moment go once it is over", async () => {
      const { run, scene } = await justDropped();

      run.advance(4000, 16);

      expect(scene.moment).toBeNull();
    });

    it("shakes the board by the frame's shift, in whole pixels", async () => {
      const { shell, run, scene } = await startBoard(fullMeter());

      shell.command({ type: "shake" });
      run.advance(32, 16);

      const { scrollX, scrollY } = scene.cameras.main;
      const { x, y } = scene.frame.shift;
      expect({ scrollX, scrollY, shaken: Math.hypot(x, y) > 1 }).toEqual({
        scrollX: -Math.round(x),
        scrollY: -Math.round(y),
        shaken: true,
      });
    });

    it("forgets the last game's moment as a new game begins", async () => {
      const { shell, run, scene } = await startBoard();
      shell.command({ type: "drop" });
      run.advance(16);

      shell.begin();
      run.advance(16);

      expect(scene.moment).toBeNull();
    });
  });

  describe("the shell's own sounds", () => {
    it("takes those asked for each frame, so none piles up", async () => {
      const { shell, run } = await startBoard();

      shell.cued.push("start", "pause");
      run.advance(16);
      shell.cued.push("resume");
      run.advance(16);

      expect(shell.cued).toEqual([]);
    });

    it("takes those the tick asks for in its own frame, as the count or card they go with shows", async () => {
      const { shell, run } = await startBoard();
      shell.cuedInTick.push("count");

      run.advance(16);

      expect(shell.cued).toEqual([]);
    });
  });

  describe("the frame", () => {
    it("works it out no more while the game, the layout and the moment hold still", async () => {
      const { run } = await startBoard(gameWithOne());
      const writes = watchFrameWrites();

      run.advance(48, 16);

      expect(writes()).toBe(0);
    });

    it("works it out again as the game changes", async () => {
      const { shell, run, scene } = await clumpInAir();
      const before = scene.frame.fuzzballs.map(({ x }) => x);

      shell.command({ type: "move", by: 1 });
      run.advance(16);

      expect(scene.frame.fuzzballs.map(({ x }) => x)).toEqual(
        before.map((x) => x + scene.layout.square),
      );
    });

    it("works it out again on a new layout", async () => {
      const { run, scene } = await startBoard(gameWithOne());
      const before = {
        x: scene.frame.fuzzballs[0]!.x,
        boardX: scene.layout.board.x,
      };

      run.game.scale.resize(600, 400);
      run.advance(16);

      expect(scene.frame.fuzzballs[0]!.x).toBe(
        before.x + scene.layout.board.x - before.boardX,
      );
    });

    it("works it out again as the moment plays on", async () => {
      const { run, scene } = await justDropped();
      const before = scene.frame.fuzzballs.map((draw) => ({ ...draw }));

      run.advance(16);

      expect(scene.frame.fuzzballs).not.toEqual(before);
    });
  });

  describe("the clump's own motions", () => {
    it("draws a new clump in above its squares, gliding down from the step it came at", async () => {
      const { shell, run, scene } = await startBoard();

      shell.begin();
      run.advance(16);

      expect(scene.clumpLook).toEqual({
        x: 0,
        y: -PINNED_FEEL.enterFromSquares * Math.exp(-16 / PINNED_FEEL.glideMs),
        scaleX: 1,
        scaleY: 1,
      });
    });

    it("draws a new clump in from as far above as the feel the shell hands it says", async () => {
      const { shell, run, scene } = await startBoard();
      const feel = { ...PINNED_FEEL, enterFromSquares: 1 };
      shell.tunedFeel = feel;

      shell.begin();
      run.advance(16);

      expect(scene.clumpLook.y).toBe(lookAfter(ARRIVED, 16, feel).y);
    });

    it("draws a move a column back, gliding home from the step it was made at", async () => {
      const { shell, run, scene } = await clumpInAir();

      shell.command({ type: "move", by: 1 });
      run.advance(16);

      expect(scene.clumpLook.x).toBe(lookAfter(MOVED, 16).x);
    });

    it("glides a clump moved in a long frame as far home as the frame's time since the step it was made at", async () => {
      const { shell, run, scene } = await clumpInAir();

      shell.command({ type: "move", by: 1 });
      run.advance(96, 96);

      expect(scene.clumpLook.x).toBe(lookAfter(MOVED, 96).x);
    });

    it("glides a moved clump home to its squares", async () => {
      const { shell, run, scene } = await clumpInAir();
      shell.command({ type: "move", by: 1 });
      run.advance(16);

      run.advance(480, 16);

      expect(scene.clumpLook.x).toBeCloseTo(0, 4);
    });

    it("shrinks a turned clump as it turns, springing back from the step it turned at", async () => {
      const { shell, run, scene } = await clumpInAir();

      shell.command({ type: "turn", way: 1 });
      run.advance(16);

      const { scaleX, scaleY } = lookAfter(
        { type: "turned", nudge: { x: 0, y: 0 } },
        16,
      );
      expect([scene.clumpLook.scaleX, scene.clumpLook.scaleY]).toEqual([
        scaleX,
        scaleY,
      ]);
    });

    it("breathes a clump lying on the floor, its settle counting down", async () => {
      const { shell, run, scene } = await startBoard(
        new SceneShell(gameOn(["........"], squareOn(14))),
      );

      run.advance(16);

      const breathing = clumpLookAt(
        createClumpMemory(),
        true,
        shell.playMs(),
        PINNED_FEEL,
        { x: 0, y: 0, scaleX: 1, scaleY: 1 },
      );
      expect(scene.clumpLook.scaleY).toBe(breathing.scaleY);
    });

    it("stops the breath of a clump on the floor as Relaxed holds it there", async () => {
      const { shell, run, scene } = await startBoard(
        new SceneShell(gameOn(["........"], squareOn(14))),
      );
      run.advance(16);

      shell.command({ type: "relax", on: true });
      run.advance(16);

      expect(scene.clumpLook.scaleY).toBe(1);
    });

    it("breathes no clump with room to fall", async () => {
      const { run, scene } = await startBoard(
        new SceneShell(gameOn(["........"], squareOn(4))),
      );

      run.advance(16);

      expect(scene.clumpLook.scaleY).toBe(1);
    });

    it("forgets the last game's clump as a new game begins", async () => {
      const { shell, run, scene } = await clumpInAir();
      shell.command({ type: "move", by: 1 });
      run.advance(16);

      shell.begin(playOf(gameOn(["........"], squareOn(4)), PINNED_TIMING));
      run.advance(16);

      expect(scene.clumpLook.x).toBe(0);
    });
  });

  describe("the end", () => {
    /**
     * Returns a board whose game has just ended, its square clump dropped
     * half above the tray onto a pile up to the sky's lower row, so it has
     * no room to rest and stays in play.
     */
    async function overBoard(): Promise<Board> {
      const pile = Array.from({ length: 15 }, () => "...33...");
      const board = await startBoard(
        new SceneShell(
          gameOn(pile, { shape: "square", turn: 0, at: { x: 3, y: -1 } }),
        ),
      );
      dropTillOver(board, 200);
      return board;
    }

    /**
     * Returns a board whose game the pocket has just ended: its square
     * clump, beside a pile that blocks the sky's middle where clumps come
     * in, tucked into the empty pocket, so the next shape has no room.
     * Besides those in the sky, one fuzzball lies in the floor's corner.
     */
    async function pocketedOver(): Promise<Board> {
      const rows = [
        "..1111..",
        "..1111..",
        ...Array.from({ length: 13 }, () => "........"),
        "1.......",
      ];
      const board = await startBoard(
        new SceneShell(
          gameOn(rows, { shape: "square", turn: 0, at: { x: 0, y: 8 } }),
        ),
      );
      board.shell.command({ type: "pocket" });
      board.run.advance(16);
      return board;
    }

    /**
     * Returns a board whose game the pocket ended while the pile was busy:
     * its square clump, dropped beside a column that reaches the sky, filled
     * the floor's row, which cleared and brought the column's top down to
     * the sky's lower row, and the square that came in was swapped for the
     * stick in the pocket, which has no room there.
     */
    async function pocketedMidRest(): Promise<Board> {
      const rows = [
        ...Array.from({ length: 15 }, () => "..1....."),
        "..111111",
      ];
      const game = gameOn(rows, {
        shape: "square",
        turn: 0,
        at: { x: 0, y: 8 },
      });
      game.next = "square";
      game.pocket = "stick-4";
      const board = await startBoard(new SceneShell(game));
      board.shell.command({ type: "drop" });
      board.run.advance(16);
      board.shell.command({ type: "pocket" });
      board.run.advance(16);
      return board;
    }

    /** Returns the eyes the scene drew a fuzzball of the tray in, by its square. */
    function eyesAt({ shell, scene }: Board, x: number, y: number): string {
      const id = cellAt(shell.shown().tray, { x, y })?.id ?? 0;
      return drawOf(scene, id).eyes;
    }

    it("keeps playing the end as the moment of the rest the game ended on", async () => {
      const { shell, scene } = await overBoard();

      expect(scene.moment?.startMs).toBe(playMsAtStep(lastRest(shell)!.at));
    });

    it("plays the end out as long as the shell waits to show the result, the nod-off after the game ends", async () => {
      const { shell, scene } = await overBoard();

      const end = scene.moment!.startMs + scene.moment!.timeline.endMs;

      expect(end).toBe(
        playMsAtStep(shell.overAt!) + nodOffMs(lastRest(shell)!.timing),
      );
    });

    it("keeps the clump the game ended on awake as the pile begins to nod off", async () => {
      const { scene } = await overBoard();

      const { eyes, look } = drawOf(scene, clumpFuzzballId(0));
      expect({ eyes, lookingDown: look.y > 0 }).toEqual({
        eyes: eyesFrame("rest"),
        lookingDown: true,
      });
    });

    it("lets the end go once the pile has nodded off, every fuzzball asleep", async () => {
      const { run, scene } = await overBoard();

      run.advance(2000);

      expect({
        moment: scene.moment,
        eyes: new Set(scene.frame.fuzzballs.map(({ eyes }) => eyes)),
      }).toEqual({ moment: null, eyes: new Set([eyesFrame("sleepy")]) });
    });

    it("works the frame out no more once the pile is asleep", async () => {
      const { run } = await overBoard();
      run.advance(2000);
      const writes = watchFrameWrites();

      run.advance(48, 16);

      expect(writes()).toBe(0);
    });

    it("plays the end out from the step a pocket ended the game at, as long as the shell waits to show the result", async () => {
      const { shell, scene } = await pocketedOver();

      const { startMs, timeline } = scene.moment!;

      expect({ startMs, endMs: startMs + timeline.endMs }).toEqual({
        startMs: playMsAtStep(shell.overAt!),
        endMs: playMsAtStep(shell.overAt!) + nodOffMs(PINNED_TIMING),
      });
    });

    it("closes the pile's eyes one after another after a pocket's end, from where clumps come in", async () => {
      const board = await pocketedOver();

      // About 300 ms after the end: the sky's fuzzball by the entry nodded
      // off at 50 ms, and the one in the floor's corner nods off at 606.
      board.run.advance(288);

      expect([eyesAt(board, 3, 1), eyesAt(board, 0, 15)]).toEqual([
        eyesFrame("sleepy"),
        eyesFrame("rest"),
      ]);
    });

    it("plays a pocket's end, in place of the rest it cut short, from the step it ended the game at", async () => {
      const { shell, scene } = await pocketedMidRest();

      expect({
        busy: lastRest(shell)!.busyUntil > shell.overAt!,
        startMs: scene.moment?.startMs,
      }).toEqual({ busy: true, startMs: playMsAtStep(shell.overAt!) });
    });

    it("closes the pile's eyes one after another after a pocket's end that cut a rest short", async () => {
      const board = await pocketedMidRest();

      // About 300 ms after the end: the column's top by the entry nodded
      // off, and the fuzzball the floor's row left in its corner hasn't.
      board.run.advance(288);

      expect([eyesAt(board, 2, 1), eyesAt(board, 0, 15)]).toEqual([
        eyesFrame("sleepy"),
        eyesFrame("rest"),
      ]);
    });

    it("lets a pocket's end go once the pile has nodded off, every fuzzball asleep", async () => {
      const { run, scene } = await pocketedOver();

      run.advance(2000);

      expect({
        moment: scene.moment,
        eyes: new Set(scene.frame.fuzzballs.map(({ eyes }) => eyes)),
      }).toEqual({ moment: null, eyes: new Set([eyesFrame("sleepy")]) });
    });
  });

  describe("the fuzzballs' life", () => {
    it("turns a fuzzball's eyes toward the gap of its row, 1 short of full", async () => {
      const { scene } = await clumpOverARow();

      expect(drawOf(scene, 1).look.x).toBeGreaterThan(0);
    });

    it("turns the clump's eyes the way it last moved", async () => {
      const { shell, run, scene } = await clumpInAir();

      shell.command({ type: "move", by: 1 });
      run.advance(16);

      expect(drawOf(scene, clumpFuzzballId(0)).look.x).toBeGreaterThan(0);
    });

    it("ends the clump's glance the glance's time after the step it moved at, though heard at the end of a long frame", async () => {
      const { shell, run, scene } = await clumpInAir();
      shell.command({ type: "move", by: 1 });
      run.advance(96, 96);

      run.advance(PINNED_LIFE_FEEL.glanceMs - 96, 4);

      expect(drawOf(scene, clumpFuzzballId(0)).look.x).toBe(0);
    });

    it("stands a fuzzball the clump will land on taller as the player welcomes motion", async () => {
      const { scene } = await clumpOverARow();

      expect(drawOf(scene, 3).scaleY).toBeCloseTo(
        1 + PINNED_LIFE_FEEL.tellStretch,
      );
    });

    it("bobs a fuzzball the clump will land on as time passes", async () => {
      const { run, scene } = await clumpOverARow();
      const before = drawOf(scene, 3).y;

      run.advance(160, 16);

      expect(drawOf(scene, 3).y).not.toBe(before);
    });

    it("stands it as it rests, at once, as the player turns Less motion on", async () => {
      const { shell, run, scene } = await clumpOverARow();

      shell.welcomesMotion = false;
      run.advance(16);

      expect([drawOf(scene, 3).scaleY, drawOf(scene, 3).y]).toEqual([
        1,
        drawOf(scene, 1).y,
      ]);
    });

    it("stands it as tall as the life the shell hands it says", async () => {
      const { shell, run, scene } = await clumpOverARow();

      shell.tunedLife = { ...PINNED_LIFE_FEEL, tellStretch: 0.5 };
      run.advance(16);

      expect(drawOf(scene, 3).scaleY).toBeCloseTo(1.5);
    });

    it("forgets the last game's life as a new game begins", async () => {
      const { shell, run, scene } = await clumpOverARow();
      shell.command({ type: "drop" });
      run.advance(16);

      shell.begin(playOf(gameOn(ROW_1_SHORT, squareOn(4)), PINNED_TIMING));
      run.advance(16);

      expect(drawOf(scene, 3).scaleY).toBeCloseTo(
        1 + PINNED_LIFE_FEEL.tellStretch,
      );
    });

    it("works the frame out no more while each fuzzball's mood comes out as it was", async () => {
      const { run } = await clumpInAir();
      const writes = watchFrameWrites();

      run.advance(48, 16);

      expect(writes()).toBe(0);
    });
  });

  describe("the layout", () => {
    it("tells the shell where the board lies, inside the chrome", async () => {
      const insets = { top: 48, right: 0, bottom: 0, left: 0 };
      const shell = new SceneShell();
      shell.chrome = insets;

      const { scene } = await startBoard(shell);

      expect(shell.layouts).toEqual([layoutFor(scene, { insets }).css]);
    });

    it("lays the tray over the board, and the wall around it", async () => {
      const { scene } = await startBoard();

      expect(drawn(scene)).toEqual(expected(layoutFor(scene)));
    });

    it("lays the board out again when the canvas changes size", async () => {
      const { shell, run, scene } = await startBoard();

      run.game.scale.resize(600, 400);
      run.advance(16);

      const layout = layoutFor(scene, { width: 600 });
      expect({ told: shell.layouts.at(-1), drawn: drawn(scene) }).toEqual({
        told: layout.css,
        drawn: expected(layout),
      });
    });

    it("lays the board out again under new chrome", async () => {
      const { shell, run, scene } = await startBoard();

      shell.chrome = { top: 0, right: 0, bottom: 60, left: 0 };
      run.advance(16);

      const layout = layoutFor(scene, { insets: shell.chrome });
      expect({ told: shell.layouts.at(-1), drawn: drawn(scene) }).toEqual({
        told: layout.css,
        drawn: expected(layout),
      });
    });

    it("lays the board out once while nothing changes", async () => {
      const { shell, run } = await startBoard();

      run.advance(48, 16);

      expect(shell.layouts).toHaveLength(1);
    });
  });

  describe("the palette", () => {
    it("paints the tray and its wall in the palette", async () => {
      const { scene } = await startBoard();

      expect([scene.tray.tray.fillColor, scene.tray.wall.fillColor]).toEqual([
        LIGHT.tray,
        LIGHT.wall,
      ]);
    });

    it("paints the board again in a new palette", async () => {
      const { shell, run, scene } = await startBoard();

      shell.colors = DARK;
      run.advance(16);

      expect([scene.tray.tray.fillColor, scene.tray.wall.fillColor]).toEqual([
        DARK.tray,
        DARK.wall,
      ]);
    });
  });

  describe("a game played on keys", () => {
    it("plays from its first clump to its end on Space alone, drawing every fuzzball the tray holds", async () => {
      const board = await startBoard();
      board.shell.command({ type: "relax", on: true });

      dropTillOver(board, 1000);

      const { shell, scene } = board;
      expect({
        over: shell.shown().over,
        clump: shell.shown().clump,
        drawn: scene.fuzzballs.sprites.filter((sprite) => sprite.body.visible)
          .length,
      }).toEqual({
        over: true,
        clump: null,
        drawn: shell.shown().tray.filter((cell) => cell !== null).length,
      });
    });
  });
});

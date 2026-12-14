import { itemAt } from "@fz/core/records";
import { onPlayerAway, whenSceneEnds } from "@fz/phaser/scene";
import { Input, type Scene } from "phaser";
import type { BoardLayout } from "../view/board/layout";
import type { BoardCommand } from "../view/input/commands";
import type { PointerSample } from "../view/input/finger";
import { SwipeReader } from "../view/input/swipe";
import { ColumnTapReader } from "../view/input/taps";
import type { TouchFeel, TouchWay } from "../view/input/touch";

/** The mouse's main button, as `MouseEvent.button` numbers it. */
const MAIN_BUTTON = 0;

/** Says what the board's pointer reads by, and hands its commands to. */
export interface PointerPorts {
  /** Returns the way a finger plays the board, which a press takes as it starts. */
  readonly touchWay: () => TouchWay;
  /** Returns whether a flick down drops the clump. */
  readonly flickToDrop: () => boolean;
  /** Returns the numbers a finger is read by; a new value is read by from the next press. */
  readonly touch: () => TouchFeel;
  /** Returns where the board lies on the canvas, as it was last laid out. */
  readonly layout: () => BoardLayout;
  /** Takes each command a press asks, in turn. */
  readonly command: (command: BoardCommand) => void;
}

/**
 * Plays the board by a finger or the mouse's main button, one press at a
 * time, until the scene ends, as the view's readers read it in the way a
 * finger plays the board as the press starts: a swipe by `SwipeReader`, a
 * tap on a column by `ColumnTapReader`, and nothing where the shell's
 * buttons play it. A press the browser takes away asks only the let-go of
 * what it held, as does one under way as the player looks away or the
 * scene ends, since the rules outlive it.
 */
export function playByPointer(scene: Scene, ports: PointerPorts): void {
  new BoardPointer(ports).listenTo(scene);
}

/** Reads the board's presses, as `playByPointer()` has them read. */
class BoardPointer {
  /** The numbers the readers read by, as last handed over. */
  private touch: TouchFeel;
  /** Reads a press as a swipe. */
  private swipes: SwipeReader;
  /** Reads a press as a tap on a column. */
  private taps: ColumnTapReader;
  /** The pointer whose press is under way, or null between presses. */
  private pressing: number | null = null;
  /** The way the press under way is read, as it took it. */
  private way: Exclude<TouchWay, "buttons"> = "swipe";
  /** Where a pointer is, and when, written over at each event, as the readers keep none. */
  private readonly sample = { x: 0, y: 0, atMs: 0 };

  /** Makes the readers by the numbers the ports hand over now. */
  constructor(private readonly ports: PointerPorts) {
    this.touch = ports.touch();
    this.swipes = new SwipeReader(this.touch, ports.flickToDrop);
    this.taps = new ColumnTapReader(this.touch);
  }

  /** Listens to a scene's pointers until it ends. */
  listenTo(scene: Scene): void {
    scene.input.on(Input.Events.POINTER_DOWN, (pointer: Input.Pointer) => {
      this.down(pointer);
    });
    scene.input.on(Input.Events.POINTER_MOVE, (pointer: Input.Pointer) => {
      this.move(pointer);
    });
    const up = (pointer: Input.Pointer): void => {
      this.up(pointer);
    };
    scene.input.on(Input.Events.POINTER_UP, up);
    scene.input.on(Input.Events.POINTER_UP_OUTSIDE, up);
    onPlayerAway(scene, () => {
      this.letGo();
    });
    whenSceneEnds(scene, () => {
      this.letGo();
    });
  }

  /** Starts a press of a finger or the mouse's main button, in the way a finger plays the board now, where it plays it. */
  private down(pointer: Input.Pointer): void {
    if (!isMain(pointer)) return;
    const way = this.ports.touchWay();
    if (way === "buttons") return;
    this.letGo();
    this.readersNow();
    this.pressing = pointer.id;
    this.way = way;
    const sample = this.sampleOf(pointer);
    if (way === "swipe") {
      this.hand(this.swipes.press(sample));
    } else {
      this.taps.press(sample);
    }
  }

  /** Follows the press under way. */
  private move(pointer: Input.Pointer): void {
    if (pointer.id !== this.pressing) return;
    const sample = this.sampleOf(pointer);
    if (this.way === "swipe") {
      this.hand(this.swipes.drag(sample, this.squareCss()));
    } else {
      this.taps.drag(sample);
    }
  }

  /** Ends the press under way, as what its reader reads it as, or as a let-go where the browser took it away. */
  private up(pointer: Input.Pointer): void {
    if (pointer.id !== this.pressing || !isMain(pointer)) return;
    if (pointer.wasCanceled) {
      this.letGo();
      return;
    }
    this.pressing = null;
    const sample = this.sampleOf(pointer);
    if (this.way === "swipe") {
      this.hand(this.swipes.lift(sample, this.squareCss()));
      return;
    }
    const tapped = this.taps.lift(sample, this.ports.layout());
    if (tapped !== null) this.ports.command(tapped);
  }

  /** Forgets the press under way, handing on the let-go of what it held; safe to repeat. */
  private letGo(): void {
    this.pressing = null;
    this.hand(this.swipes.letGo());
    this.taps.letGo();
  }

  /** Makes the readers anew where the numbers they read by changed, between presses. */
  private readersNow(): void {
    const touch = this.ports.touch();
    if (touch === this.touch) return;
    this.touch = touch;
    this.swipes = new SwipeReader(touch, this.ports.flickToDrop);
    this.taps = new ColumnTapReader(touch);
  }

  /** Returns where a pointer is, in CSS pixels on the canvas, and when, as its event was stamped, written over the last event's. */
  private sampleOf(pointer: Input.Pointer): PointerSample {
    const { sample } = this;
    const { pixelRatio } = this.ports.layout();
    sample.x = pointer.x / pixelRatio;
    sample.y = pointer.y / pixelRatio;
    sample.atMs = pointer.time;
    return sample;
  }

  /** Returns a square's side, in CSS pixels. */
  private squareCss(): number {
    const { square, pixelRatio } = this.ports.layout();
    return square / pixelRatio;
  }

  /** Hands the shell each command, in turn. */
  private hand(commands: readonly BoardCommand[]): void {
    for (let place = 0; place < commands.length; place++) {
      this.ports.command(itemAt(commands, place));
    }
  }
}

/** Returns whether a pointer is a finger or the mouse's main button. */
function isMain(pointer: Input.Pointer): boolean {
  return pointer.wasTouch || pointer.button === MAIN_BUTTON;
}

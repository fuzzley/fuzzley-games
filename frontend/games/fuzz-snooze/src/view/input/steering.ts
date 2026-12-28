import type { FieldView } from "../../rules/field/field";
import { type MutableSteer, STILL, type Steer } from "../../rules/you/steer";
import type { Feel } from "../feel";
import { Fingers, type SkyAcross } from "./fingers";
import type { HeldWays } from "./held_ways";
import { KeyReader } from "./keys";
import { SlidePlace } from "./slide_place";
import type { TouchSettings } from "./touch";

/**
 * Turns the player's keys, fingers, mouse and on-screen buttons into the
 * steering of each frame.
 *
 * A way held by a key or a button slides you before a finger does, and
 * leaves you where it brought you: a finger down slides you again from its
 * next move.
 *
 * Letting go of what is held ({@link HeldWays.letGo}) lets go of the fingers
 * too, so a key or a finger down since before then asks for nothing until it
 * is let go and pressed again: do so as the player looks away, when a
 * release may never come, and as a game goes on after a pause or another
 * begins, when it is to wait for a fresh key or touch.
 */
export class Steering {
  /** Reads the keys, to be handed each one pressed and let go. */
  readonly keys: KeyReader;
  /** Reads the fingers and the mouse, to be handed each of their events and each layout of the sky. */
  readonly fingers: Fingers;

  private readonly slide = new SlidePlace();
  /** The frame's steering, written over by the next frame's, so steering makes nothing. */
  private readonly steer: MutableSteer = { ...STILL };

  /** Starts with nothing asked for by a finger, given what is held by keys and buttons, and where the sky lies. */
  constructor(
    private readonly held: HeldWays,
    sky: SkyAcross,
  ) {
    this.keys = new KeyReader(held);
    this.fingers = new Fingers(held, this.slide, sky);
  }

  /**
   * Returns the steering for a frame, once a frame, taking the presses since
   * the last: the object returned is the same each frame.
   *
   * @param feel How far a press with no hold slides you.
   */
  read(
    field: FieldView,
    { alwaysSpark }: TouchSettings,
    { nudge }: Pick<Feel, "nudge">,
  ): Readonly<Steer> {
    const { held, slide, steer } = this;
    // The fingers first, as they forget where they sent you once let go of.
    const fingerDown = this.fingers.read();
    const pressed = held.takePresses();
    slide.moveBy(pressed.nudges * nudge);
    steer.way = held.side;
    if (steer.way !== 0) slide.stop();
    steer.to = slide.read(field);
    steer.sparks = held.sparks || pressed.sparks || fingerDown;
    steer.alwaysSpark = alwaysSpark;
    steer.jolt = pressed.jolt;
    return steer;
  }
}

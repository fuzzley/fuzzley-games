// Self-contained functions that layout and screenshot scripts send into a
// browser page as their source: a steady-frame clock for deterministic
// Phaser captures, synthetic Phaser keyboard events (populating `keyCode`),
// and clicking a board card's Resume button.
//
// This module imports nothing, so specs can import it in jsdom without
// loading Vite or Chrome, and every function executes cleanly when
// serialized into a page via `Page.beforeLoad()`, `Page.beforeLoadWith()`,
// `Page.evaluate()`, or `Page.evaluateWith()`.

/**
 * Default steady-frame duration, in ms: a whole number shorter than a 60th
 * of a second, which Phaser clamps a frame's delta to while a page is out of
 * focus.
 */
export const STEADY_FRAME_MS = 16;

/**
 * The clock of steady frames installed on `window.steadyClock` by
 * {@link steadyFrames}.
 */
export interface SteadyClock {
  /** Whether frame counts advance on each `requestAnimationFrame` tick. */
  started: boolean;
  /** Number of steady frames advanced since `started` became true. */
  frame: number;
  /** Timestamp handed by the browser's native `requestAnimationFrame` on the last tick. */
  drawn: number;
  /** Optional one-shot callback invoked once before the next frame's callbacks run. */
  onFrame: ((frame: number) => void) | null;
  /** Frame index past which no `requestAnimationFrame` callback runs again. */
  heldAfter: number;
}

/**
 * Runs the page on a clock of steady frames, in the page before its own
 * scripts: each frame of `requestAnimationFrame` is handed `frame * frameMs`
 * and `performance.now()` reads the same time, so Phaser advances each frame
 * identically regardless of host speed.
 *
 * Installs the clock at `window.steadyClock`. By default `started` is
 * `false` (time stays at 0 until started); pass `true` to advance from load.
 * Sent as its source, so it uses nothing from outside itself.
 */
export function steadyFrames(frameMs: number, started = false): void {
  const nextFrame = window.requestAnimationFrame.bind(window);
  const clock: SteadyClock = {
    started,
    frame: 0,
    drawn: -1,
    onFrame: null,
    heldAfter: Number.POSITIVE_INFINITY,
  };
  window.requestAnimationFrame = (callback) =>
    nextFrame((drawn) => {
      // Every callback of a frame is handed the same time.
      if (drawn !== clock.drawn) {
        clock.drawn = drawn;
        if (clock.started) clock.frame++;
        const onFrame = clock.onFrame;
        clock.onFrame = null;
        onFrame?.(clock.frame);
      }
      if (clock.frame <= clock.heldAfter) callback(clock.frame * frameMs);
    });
  performance.now = () => clock.frame * frameMs;
  Reflect.set(window, "steadyClock", clock);
}

/**
 * Starts `window.steadyClock` (installed by {@link steadyFrames}), holds the
 * page `frames` frames ahead of its current frame, waits for the shell to
 * settle, and returns whether the page reached the hold frame in time. It
 * runs in the page, sent as its source, so it uses nothing from outside
 * itself.
 */
export async function holdSteadyFrames(
  frames: number,
  maxPolls = 400,
  settleMs = 300,
): Promise<boolean> {
  const clock = Reflect.get(window, "steadyClock") as SteadyClock | undefined;
  if (!clock) return false;
  clock.heldAfter = clock.frame + frames;
  clock.started = true;
  for (let i = 0; i < maxPolls && clock.frame <= clock.heldAfter; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  await new Promise((resolve) => setTimeout(resolve, settleMs));
  return clock.frame > clock.heldAfter;
}

/** Describes a synthetic key press for a Phaser keyboard target. */
export interface PhaserKeyPress {
  /** DOM `KeyboardEvent.code`, such as `"Space"` or `"ArrowLeft"`. */
  readonly code: string;
  /** Legacy numeric `keyCode` that Phaser's keyboard plugin reads. */
  readonly keyCode: number;
  /** DOM `KeyboardEvent.key`; defaults to `" "` for `"Space"` and `code` otherwise. */
  readonly key?: string;
  /** Whether Shift is held (`shiftKey`). */
  readonly shift?: boolean;
}

/**
 * Dispatches one synthetic `"keydown"` or `"keyup"` `KeyboardEvent` on
 * `target` with `keyCode` populated for Phaser's keyboard plugin. It runs in
 * the page, sent as its source, so it uses nothing from outside itself.
 */
export function dispatchPhaserKey(
  target: EventTarget | null,
  type: "keydown" | "keyup",
  press: PhaserKeyPress,
): void {
  if (!target) return;
  const event = new KeyboardEvent(type, {
    key: press.key ?? (press.code === "Space" ? " " : press.code),
    code: press.code,
    shiftKey: press.shift ?? false,
    bubbles: true,
  });
  // Phaser reads a key's code from `keyCode`, which a synthetic event leaves 0.
  Object.defineProperty(event, "keyCode", { get: () => press.keyCode });
  target.dispatchEvent(event);
}

/**
 * Presses (`"keydown"`) and releases (`"keyup"`) a synthetic key on `target`
 * with `keyCode` populated for Phaser's keyboard plugin. It runs in the
 * page, sent as its source, so it uses nothing from outside itself.
 */
export function pressPhaserKey(
  target: EventTarget | null,
  press: PhaserKeyPress,
): void {
  if (!target) return;
  for (const type of ["keydown", "keyup"] as const) {
    const event = new KeyboardEvent(type, {
      key: press.key ?? (press.code === "Space" ? " " : press.code),
      code: press.code,
      shiftKey: press.shift ?? false,
      bubbles: true,
    });
    // Phaser reads a key's code from `keyCode`, which a synthetic event leaves 0.
    Object.defineProperty(event, "keyCode", { get: () => press.keyCode });
    target.dispatchEvent(event);
  }
}

/**
 * Clicks the Resume button on a board card (`<boardSelector> .card button`),
 * returning whether one was found and clicked. It runs in the page, sent as
 * its source, so it uses nothing from outside itself.
 */
export function clickResumeButton(boardSelector = "app-board"): boolean {
  const resume = [
    ...document.querySelectorAll(`${boardSelector} .card button`),
  ].find((button) => button.textContent.trim() === "Resume");
  if (!(resume instanceof HTMLElement)) return false;
  resume.click();
  return true;
}

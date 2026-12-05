// Liana moving on the house card, as the view sets her moves: she blinks
// now and then, and, where motion is allowed, wobbles now and then, each
// after a wait drawn between the least and the most the view sets.

/** Describes which of Liana's pictures the card shows: at rest, blinking, or a frame of her wobble, by its place in turn. */
export type LianaFrame = "rest" | "blink" | number;

/** Describes the least and the most a wait lasts, in milliseconds. */
export interface Wait {
  readonly least: number;
  readonly most: number;
}

/** Describes how Liana moves on the card: how many frames a second her wobble shows, how long she waits before each wobble and before her first, how long before each blink, and how long a blink lasts. */
export interface LianaMoves {
  readonly wobble: {
    readonly fps: number;
    readonly everyMs: Wait;
    readonly firstMs: number;
  };
  readonly blink: { readonly everyMs: Wait; readonly forMs: number };
}

/**
 * Moves Liana on the card until the function it returns is called: shows
 * her blinking now and then, and, where she `wobbles`, each of the
 * `frames` of her wobble in turn now and then, the first soon after she
 * begins, and at rest between. Each wait before a blink, and before each
 * wobble after her first, is drawn from `random`.
 *
 * A blink due while she wobbles waits for the next; a wobble cuts a blink
 * short.
 */
export function moveLiana(
  moves: LianaMoves,
  frames: number,
  wobbles: boolean,
  show: (frame: LianaFrame) => void,
  random: () => number,
): () => void {
  const timers = new Set<ReturnType<typeof setTimeout>>();
  let shown: LianaFrame = "rest";
  const showing = (frame: LianaFrame): void => {
    shown = frame;
    show(frame);
  };
  const after = (ms: number, then: () => void): void => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      then();
    }, ms);
    timers.add(timer);
  };
  const waitOf = ({ least, most }: Wait): number =>
    least + random() * (most - least);

  const blinkLater = (): void => {
    after(waitOf(moves.blink.everyMs), () => {
      if (shown === "rest") {
        showing("blink");
        after(moves.blink.forMs, () => {
          if (shown === "blink") showing("rest");
        });
      }
      blinkLater();
    });
  };
  const wobble = (frame: number): void => {
    if (frame < frames) {
      showing(frame);
      after(1000 / moves.wobble.fps, () => {
        wobble(frame + 1);
      });
    } else {
      showing("rest");
      wobbleIn(waitOf(moves.wobble.everyMs));
    }
  };
  const wobbleIn = (ms: number): void => {
    after(ms, () => {
      wobble(0);
    });
  };

  blinkLater();
  if (wobbles) wobbleIn(moves.wobble.firstMs);
  return () => {
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
  };
}

import type { EventLogView, NumberedEvent } from "./event_log";

/** How long a frame of a board takes, at 60 a second. */
export const FRAME_MS = 1000 / 60;

/** The most frames a spec plays for something to happen: a minute's at 60 a second. */
const PLAY_LIMIT_FRAMES = 3600;

/**
 * Describes a game a spec plays a frame at a time: it moves on by a frame's
 * time, steered as it is told.
 *
 * `tick` is a property, not a method, so the steer a game takes is checked
 * one way, as a function's parameter is, not both ways, as a method's is.
 */
interface Ticking<Steer> {
  readonly tick: (ms: number, steer: Steer) => void;
}

/**
 * Ticks a game a frame at a time, steered as a rule says, until something
 * comes to pass, failing past a minute's frames.
 *
 * What the game steers by is read from its `tick` alone, never from the rule,
 * so a rule that leaves part of it out is refused.
 */
export function playUntil<Game, Steer>(
  game: Game & Ticking<Steer>,
  steer: NoInfer<(game: Game) => Steer>,
  done: () => boolean,
  frameMs = FRAME_MS,
): void {
  for (let frame = 0; !done(); frame++) {
    if (frame > PLAY_LIMIT_FRAMES) throw new Error("It never came to pass.");
    game.tick(frameMs, steer(game));
  }
}

/**
 * Ticks a game a frame at a time for a while, steered the same way
 * throughout.
 *
 * What the game steers by is read from its `tick` alone, never from the
 * steer, so a steer that leaves part of it out is refused.
 */
export function playFor<Steer>(
  game: Ticking<Steer>,
  ms: number,
  steer: NoInfer<Steer>,
): void {
  for (let played = 0; played < ms; played += FRAME_MS) {
    game.tick(FRAME_MS, steer);
  }
}

/**
 * Returns a source of random numbers that `randomSeed()` draws one seed from
 * every time, for a spec to give a game whose every deal is to be that
 * seed's.
 */
export function dealing(seed: number): () => number {
  return () => (seed >>> 0) / 2 ** 32;
}

/** Returns what a log holds past a serial, the oldest first, each event a copy, as the log writes a later one over its record. */
export function eventsSince<E extends NumberedEvent>(
  log: EventLogView<E>,
  serial: number,
): readonly E[] {
  const events: E[] = [];
  log.forEachSince(serial, (event) => events.push({ ...event }));
  return events;
}

/**
 * Returns the variant a spec file is named for, `<variant>.spec.ts` in the
 * folder that keeps a spec for each, so a file can only play the variant its
 * name says.
 *
 * `folder` is the name of the folder the file sits in, not a path. The file
 * is split, as `import.meta.filename` gives it, at `/` or `\`, so this
 * needs no `node:path`, which this file can't import.
 *
 * @throws {Error} When the file is named for none of the variants, or
 *   doesn't sit directly in the folder.
 */
export function variantOfSpec<V extends string | number>(
  file: string,
  variants: readonly V[],
  folder: string,
): V {
  const parts = file.split(/[/\\]/);
  const variant = variants.find((each) => parts.at(-1) === `${each}.spec.ts`);
  if (parts.at(-2) !== folder || variant === undefined) {
    throw new Error(
      `Expected a spec named for one of ${variants.join(", ")} in ${folder}/, not ${file}.`,
    );
  }
  return variant;
}

/**
 * How long, in milliseconds, a game's `sim` test that can run past half a
 * second alone, or a `pure` search no batch can split, may take: the root
 * runs four workspaces' tests at once, where 2 s alone has passed Vitest's
 * 5 s, `yarn test:coverage` slows `pure` two or three times over, and lint,
 * typecheck and the builds may run beside them.
 */
export const SIM_TIMEOUT_MS = 60_000;

/** Returns times sorted from the least. */
export function sortedTimes(times: readonly number[]): number[] {
  return [...times].sort((a, b) => a - b);
}

/** Returns the value at a share of times sorted from the least, the nearest below. */
export function quantile(sorted: readonly number[], share: number): number {
  return sorted[Math.floor(share * (sorted.length - 1))] ?? Number.NaN;
}

/** Returns how a list of times in milliseconds reads in microseconds, at the median and the 99th percentile. */
export function described(times: readonly number[]): string {
  const sorted = sortedTimes(times);
  const micro = (ms: number): string => `${(ms * 1000).toFixed(2)} µs`;
  return `median ${micro(quantile(sorted, 0.5))}, p99 ${micro(quantile(sorted, 0.99))}`;
}

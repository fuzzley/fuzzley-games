// The sounds a game's shell asks its scene for. It stands apart from
// `frame_sounds.ts`, so a shell brings only this into its chunk, not what
// its scene gathers a frame's sounds with.

/** What a queue hands back where nothing was asked for: one list for every frame, since a scene asks each frame. */
const NONE: readonly never[] = [];

/** Keeps the sounds a game's shell asks for, such as a card's or a button's, until its scene takes them to play. */
export class SoundQueue<Name extends string> {
  private readonly asked: Name[] = [];

  /** Asks for a sound, which the scene plays with its next frame. */
  add(name: Name): void {
    this.asked.push(name);
  }

  /** Returns the sounds asked for since they were last taken, in order. */
  take(): readonly Name[] {
    return this.asked.length === 0 ? NONE : this.asked.splice(0);
  }
}

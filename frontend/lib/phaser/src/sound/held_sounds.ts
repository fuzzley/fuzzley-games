import type { Sound, Types } from "phaser";
import { type MadeSound, fadeOut } from "./output";

/** How a held sound plays: on a loop, until it is let go. */
const LOOP: Types.Sound.SoundConfig = { loop: true };

/**
 * How long a sound played while held takes to fade out once it is let go,
 * in seconds: long enough that it ends without a click, too short to hear
 * as a fade.
 */
export const LET_GO_SECONDS = 0.01;

/**
 * Describes a way of holding a sound: the sounds held so, by name, the
 * config each plays in, and how each is let go, whether by the scene or
 * as the player turns sound off or the scene ends.
 */
interface Holding<Name extends string> {
  readonly sounds: Map<Name, MadeSound>;
  readonly config: Types.Sound.SoundConfig | undefined;
  readonly letGo: (sound: MadeSound) => void;
}

/** Lets go of a sound held on a loop: destroyed, it stops, and the game's sound manager drops it. */
function stopAtOnce(sound: MadeSound): void {
  sound.destroy();
}

/** Lets go of a sound played while held: faded out, and then dropped. */
function fadeAway(sound: MadeSound): void {
  fadeOut(sound, LET_GO_SECONDS);
}

/**
 * Keeps sounds held while a control stays active — either looping until let
 * go (`hold()`) or playing once from the start and fading out on release
 * (`playWhileHeld()`).
 */
export class HeldSounds<Name extends string> {
  /** How a sound held on a loop is kept, and let go: stopped at once. */
  private readonly looping: Holding<Name> = {
    sounds: new Map(),
    config: LOOP,
    letGo: stopAtOnce,
  };

  /** How a sound played once while held is kept, and let go: faded out. */
  private readonly playedOnce: Holding<Name> = {
    sounds: new Map(),
    config: undefined,
    letGo: fadeAway,
  };

  constructor(
    private readonly manager: Sound.BaseSoundManager,
    private readonly key: string,
    private readonly markerOf: (name: Name) => string,
    private readonly canStart: () => boolean,
  ) {}

  /** Loops a sound while held (when allowed to start) and stops it once let go. */
  hold(name: Name, held: boolean): void {
    this.keepWhileHeld(this.looping, name, held);
  }

  /** Plays a sound once from its start while held (when allowed to start) and fades it out once let go. */
  playWhileHeld(name: Name, held: boolean): void {
    this.keepWhileHeld(this.playedOnce, name, held);
  }

  /** Returns whether a sound is currently held on a loop. */
  holds(name: Name): boolean {
    return this.looping.sounds.has(name);
  }

  /** Lets go of every held sound, each as if released by the scene. */
  releaseAll(): void {
    for (const { sounds, letGo } of [this.looping, this.playedOnce]) {
      for (const sound of sounds.values()) letGo(sound);
      sounds.clear();
    }
  }

  /** Starts a sound held under a holding mode when allowed, or lets it go once no longer held. */
  private keepWhileHeld(
    { sounds, config, letGo }: Holding<Name>,
    name: Name,
    held: boolean,
  ): void {
    const sound = sounds.get(name);
    if (!held) {
      if (sound) letGo(sound);
      sounds.delete(name);
      return;
    }
    if (sound || !this.canStart()) return;
    const made = this.manager.addAudioSprite(this.key);
    made.play(this.markerOf(name), config);
    sounds.set(name, made);
  }
}

import {
  ROOM,
  type SoundLevel,
  type Voice,
  type VoiceLimits,
  voiceGivingWay,
} from "@fz/core/sound_mix";
import { Sound, type Types } from "phaser";
import type { MadeSound } from "./output";

/** Describes the markers, family, and level a pooled voice needs for one sound of a sprite. */
export interface VoiceDescriptor {
  /** Its takes' names in the sprite, in turn, one at least. */
  readonly markers: readonly string[];
  readonly family: string;
  readonly level: SoundLevel;
}

/** Describes a sound made once to play one sound of a sprite, again and again: a voice while it sounds. */
export interface PooledVoice {
  readonly sound: MadeSound;
  /**
   * What each take's marker's config held as it was made, by take, put
   * back before each play: Phaser writes a play's config into its marker's,
   * so a play then starts from the marker's own, as on a sound just made.
   * It holds every key Phaser gives a marker's config; a spatial `source` a
   * play is given stays with the marker.
   */
  readonly marked: readonly Types.Sound.SoundConfig[];
}

/** Describes a pooled voice as tracked inside the pool, with mutable start order. */
interface TrackedVoice extends PooledVoice, Voice {
  /** When it last started, as the count of the pool's plays then. */
  started: number;
}

/** Returns whether a sound of a pool is free to play: neither playing nor paused. */
function isFree({ sound }: PooledVoice): boolean {
  return !sound.isPlaying && !sound.isPaused;
}

/** Returns whether a sound of a pool was destroyed, by the player or another. */
function isGone({ sound }: PooledVoice): boolean {
  return sound.pendingRemove;
}

/** Returns whether a sound of a pool is still the game's to play. */
function isKept(pooled: PooledVoice): boolean {
  return !isGone(pooled);
}

/**
 * Manages reusable audio-sprite sound instances per sound name and enforces
 * voice limits across sounds, families, and the pool as a whole.
 */
export class VoicePool<Name extends string> {
  /** The sounds made to play each sound of the sprite on, by name. */
  private readonly pools = new Map<Name, TrackedVoice[]>();

  /** The sounds of the pools that sound, playing or paused, so the mix can hold them to its limits. */
  private readonly voices: TrackedVoice[] = [];

  /** How many sounds the pool has played, which orders when each started. */
  private plays = 0;

  constructor(
    private readonly manager: Sound.BaseSoundManager,
    private readonly key: string,
    private readonly limits: VoiceLimits,
  ) {}

  /**
   * Returns a sound of a sound's pool to play it on, making room for it
   * among the voices that sound: where the limits have a voice of the same
   * sound give way, that one, started over; where they have one of another
   * sound give way, that one stopped, and then a sound of the pool that is
   * free, or one made for it.
   */
  acquire(name: Name, descriptor: VoiceDescriptor): PooledVoice {
    this.dropVoicesDone();
    const giving = voiceGivingWay(
      this.voices,
      name,
      descriptor.family,
      this.limits,
    );
    const voice = this.voices[giving];
    if (giving !== ROOM && voice !== undefined) {
      if (voice.name === name) {
        voice.started = ++this.plays;
        return voice;
      }
      voice.sound.stop();
      this.dropVoiceAt(giving);
    }
    const pool = this.poolOf(name);
    const free = pool.find(isFree) ?? this.madeFor(name, descriptor, pool);
    free.started = ++this.plays;
    this.voices.push(free);
    return free;
  }

  /**
   * Lets go of the sounds made for plays: each at once where it is done,
   * neither playing nor paused, or else as it ends, as Phaser lets go of a
   * sound it plays by itself; a paused one, as HTML5 Audio pauses each
   * while the page is away, plays on once the page is back.
   */
  releaseAll(): void {
    for (const pool of this.pools.values()) {
      for (const { sound } of pool) {
        if (sound.isPlaying || sound.isPaused) {
          sound.once(Sound.Events.COMPLETE, () => {
            sound.destroy();
          });
        } else {
          sound.destroy();
        }
      }
    }
    this.pools.clear();
    this.voices.length = 0;
  }

  /** Returns a sound's pool, its sounds destroyed by another dropped. */
  private poolOf(name: Name): TrackedVoice[] {
    let pool = this.pools.get(name);
    // One destroyed by another, as the sound manager's `removeAll()`
    // destroys each, is dropped, the pool made anew only then.
    if (pool === undefined || pool.some(isGone)) {
      pool = pool === undefined ? [] : pool.filter(isKept);
      this.pools.set(name, pool);
    }
    return pool;
  }

  /** Makes a sound to play a sound on, in its pool. */
  private madeFor(
    name: Name,
    descriptor: VoiceDescriptor,
    pool: TrackedVoice[],
  ): TrackedVoice {
    const sound = this.manager.addAudioSprite(this.key);
    const made: TrackedVoice = {
      sound,
      marked: descriptor.markers.map((marker) => ({
        ...sound.markers[marker]?.config,
      })),
      name,
      family: descriptor.family,
      level: descriptor.level,
      started: 0,
    };
    pool.push(made);
    return made;
  }

  /** Drops from the voices each that has done, neither playing nor paused, or was destroyed, keeping the rest in place. */
  private dropVoicesDone(): void {
    const { voices } = this;
    let kept = 0;
    for (const voice of voices) {
      if (isFree(voice) || isGone(voice)) continue;
      voices[kept++] = voice;
    }
    voices.length = kept;
  }

  /** Drops a voice from the voices, by its index, those after it moving up, making nothing. */
  private dropVoiceAt(at: number): void {
    this.voices.copyWithin(at, at + 1);
    this.voices.pop();
  }
}

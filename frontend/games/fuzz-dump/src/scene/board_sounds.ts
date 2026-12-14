// The board's sounds, from the one sprite of every sound: each event of the
// play as the clock hands it on, each cue of the moment the board plays as
// the frame passes its time, and the shell's own as it asks for them. A
// sound called for twice in a frame plays once, as high as it rose and as
// loud as its loudest call.

import { FrameSounds } from "@fz/core/frame_sounds";
import { itemAt, recordOf } from "@fz/core/records";
import { type SoundSprite, SpritePlayer } from "@fz/phaser/sound";
import type { Scene } from "phaser";
import type { PlayEvent } from "../rules/play/events";
import { playOfCue, soundOfEvent } from "../view/sounds/plays";
import { SOUNDS, type SoundName } from "../view/sounds/sounds";
import type { Moment } from "../view/timeline/moment";
import type { PlayMs } from "../view/timeline/play_ms";
import spritemap from "./sounds/sprite.json";
import spriteM4a from "./sounds/sprite.m4a?url";
import spriteOgg from "./sounds/sprite.ogg?url";

/**
 * The board's sounds' sprite, as Ogg Vorbis and, for Safari, as M4A, of
 * which the browser loads the first it plays; its map is typed by the
 * view's sounds, so a map that lacks one fails to compile.
 */
export const SOUND_SPRITE: SoundSprite<SoundName> = {
  key: "fuzz-dump-sounds",
  spritemap,
  url: [spriteOgg, spriteM4a],
};

/** How far a sound of an event or of the shell is risen, in cents: none, as it was recorded. */
const AS_RECORDED = 0;

/** How loud a sound plays where nothing says otherwise: as it was recorded. */
const FULL = 1;

/** How loud a sound not called for in a frame is: below any call. */
const UNHEARD = 0;

/** Where across the board a sound plays: its middle, as no sound here has a place. */
const MIDDLE = 0;

/**
 * Plays the board's sounds from the one sprite, while the player wants
 * them: each heard in a frame once, at the most it rose and as loud as its
 * loudest call.
 */
export class BoardSounds {
  /** Plays the sprite's sounds. */
  readonly player: SpritePlayer<SoundName>;
  /** The sounds the frame called for, each played once, as high as it rose. */
  private readonly heard = new FrameSounds<SoundName>(SOUNDS);
  /** How loud each sound's loudest call in the frame asked it to play, from 0 to 1. */
  private readonly loudest: Record<SoundName, number> = recordOf(
    SOUNDS,
    () => UNHEARD,
  );
  /** The moment whose cues were heard last, or null for none. */
  private cued: Moment | null = null;
  /** How far into it, in milliseconds, its cues were heard, less than any cue's time before its first frame. */
  private cuedUntil = -1;

  /** Plays a sound the frame called for, once, as loud as its loudest call. */
  private readonly playHeard = (sound: SoundName, cents: number): void => {
    const gain = this.loudest[sound];
    this.loudest[sound] = UNHEARD;
    this.player.playAt(sound, cents, MIDDLE, gain);
  };

  /** Makes the player, which starts loading the sprite. */
  constructor(scene: Scene) {
    this.player = new SpritePlayer(scene, SOUND_SPRITE);
  }

  /** Hears an event of the play, as the clock hands it on: its sound, if it has one. */
  hearEvent(event: PlayEvent): void {
    const sound = soundOfEvent(event);
    if (sound !== null) this.hear(sound, AS_RECORDED, FULL);
  }

  /** Hears the shell's own sounds asked for since the last frame. */
  hearShell(sounds: readonly SoundName[]): void {
    for (let index = 0; index < sounds.length; index++) {
      this.hear(itemAt(sounds, index), AS_RECORDED, FULL);
    }
  }

  /**
   * Hears each cue of the moment the board plays from where it stood the
   * frame before to where it stands at a time of play, a new moment's from
   * its start, each up its ladder to its rung and as loud as it says.
   */
  hearMoment(moment: Moment | null, now: PlayMs): void {
    if (moment !== this.cued) {
      this.cued = moment;
      this.cuedUntil = -1;
    }
    if (moment === null) return;
    const ms = now - moment.startMs;
    if (ms <= this.cuedUntil) return;
    const { cues } = moment.timeline;
    for (let index = 0; index < cues.length; index++) {
      const cue = itemAt(cues, index);
      if (cue.atMs > this.cuedUntil && cue.atMs <= ms) {
        const { sound, cents } = playOfCue(cue);
        this.hear(sound, cents, cue.gain ?? FULL);
      }
    }
    this.cuedUntil = ms;
  }

  /**
   * Takes up a moment in place of the one whose cues it hears, played from
   * the same start, as one built again in a new feel is, so none of its
   * cues already heard plays again.
   */
  retake(moment: Moment): void {
    this.cued = moment;
  }

  /** Follows the Sound setting, and plays each sound the frame called for, once. */
  play(wanted: boolean): void {
    this.player.follow(wanted);
    this.heard.playEach(this.playHeard);
  }

  /** Notes a sound called for, risen so far and so loud. */
  private hear(sound: SoundName, cents: number, gain: number): void {
    this.heard.hear(sound, cents);
    if (gain > this.loudest[sound]) this.loudest[sound] = gain;
  }
}

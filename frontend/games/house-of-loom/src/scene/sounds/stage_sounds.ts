// The stage's sounds: each cue of the moment the stage plays, and of the
// aside beside it, as the frame passes its time, from the one sprite, while
// the player wants sound. A sound cued twice in a frame plays once, and a
// held sound, the charging a hold rises with, plays from its cue to play
// until its cue to stop, or until the next moment, which no aside is. The
// sprite holds the dressing room's sounds so far, and a cue of one it
// doesn't hold plays nothing.

import { FrameSounds } from "@fz/core/frame_sounds";
import { itemAt, recordOf } from "@fz/core/records";
import { type SoundSprite, SpritePlayer } from "@fz/phaser/sound";
import type { Scene } from "phaser";
import type { Cue, Moment } from "../../view/moment/moment";
import {
  HELD_SOUNDS,
  type HeldSound,
  SOUND_NAMES,
  type SoundName,
} from "../../view/sounds/sounds";
import spritemap from "./sprite.json";
import spriteM4a from "./sprite.m4a?url";
import spriteOgg from "./sprite.ogg?url";

/** A sound the sprite holds: the dressing room's, the house's to come. */
type SpriteSound = keyof typeof spritemap.spritemap;

/** Returns whether the sprite holds a sound. */
function inSprite(sound: SoundName): sound is SpriteSound {
  return Object.hasOwn(spritemap.spritemap, sound);
}

/** The sounds the sprite holds, in the order the view lists them. */
const SPRITE_SOUNDS = SOUND_NAMES.filter(inSprite);

/** The sounds played while held, to look a cue's sound up in. */
const HELD: ReadonlySet<SoundName> = new Set(HELD_SOUNDS);

/** Returns whether a sound is played while held. */
function isHeld(sound: SoundName): sound is HeldSound {
  return HELD.has(sound);
}

/**
 * The stage's sounds' sprite, as Ogg Vorbis and, for Safari, as M4A, of
 * which the browser loads the first it plays, typed by the sounds its map
 * holds.
 */
export const SOUND_SPRITE: SoundSprite<SpriteSound> = {
  key: "house-of-loom-sounds",
  spritemap,
  url: [spriteOgg, spriteM4a],
};

/** How far a cue's sound is risen, in cents: a moment's cues are played as recorded. */
const AS_RECORDED = 0;

/** Hears the cues of one moment after another as the frames pass them, each once, a new moment's from its start. */
class CuesHeard {
  /** The moment whose cues were heard last, or null before the first. */
  private cued: Moment | null = null;
  /** How far into it its cues were heard, in milliseconds, or less than any cue's time before its first frame. */
  private cuedUntil = -1;

  /** Takes up a moment, a new one from its start, and returns whether it is new. */
  meet(moment: Moment | null): boolean {
    if (moment === this.cued) return false;
    this.cued = moment;
    this.cuedUntil = -1;
    return true;
  }

  /** Hears each cue of the moment met from where it stood the frame before to where it stands, in milliseconds. */
  reach(ms: number, hear: (cue: Cue) => void): void {
    const moment = this.cued;
    if (moment === null || ms <= this.cuedUntil) return;
    const { cues } = moment;
    for (let index = 0; index < cues.length; index++) {
      const cue = itemAt(cues, index);
      if (cue.atMs > this.cuedUntil && cue.atMs <= ms) hear(cue);
    }
    this.cuedUntil = ms;
  }
}

/** Plays the cues of each moment the stage plays, and of each aside beside it, as the frame passes them. */
export class StageSounds {
  /** Plays the sprite's sounds. */
  readonly player: SpritePlayer<SpriteSound>;
  /** The sounds a frame's cues call for, each played once. */
  private readonly heard = new FrameSounds<SpriteSound>(SPRITE_SOUNDS);
  /** Whether each sound played while held is held. */
  private readonly held: Record<HeldSound, boolean> = recordOf(
    HELD_SOUNDS,
    () => false,
  );
  /** The cues of the moment the stage plays. */
  private readonly moments = new CuesHeard();
  /** The cues of the aside beside it. */
  private readonly asides = new CuesHeard();

  /**
   * Hears a cue: a held sound held or let go, or another sound played. A
   * cue to stop a sound not held stops nothing, as it plays to its end, and
   * one of a sound the sprite doesn't hold yet plays nothing.
   */
  private readonly cue = (cue: Cue): void => {
    const { sound } = cue;
    if (isHeld(sound)) {
      this.held[sound] = cue.kind === "play";
    } else if (cue.kind === "play" && inSprite(sound)) {
      this.heard.hear(sound, AS_RECORDED);
    }
  };

  /** Makes the player, which starts loading the sprite. */
  constructor(scene: Scene) {
    this.player = new SpritePlayer(scene, SOUND_SPRITE);
  }

  /**
   * Follows the Sound setting, and plays each cue of a moment, and of an
   * aside, from where it stood the frame before to where it stands, in
   * milliseconds: a new one's from its start, a new moment's once the held
   * sounds are let go.
   */
  play(
    wanted: boolean,
    moment: Moment | null,
    ms: number,
    aside: Moment | null,
    asideMs: number,
  ): void {
    const { player, held, moments, asides } = this;
    player.follow(wanted);
    if (moments.meet(moment)) {
      for (let index = 0; index < HELD_SOUNDS.length; index++) {
        held[itemAt(HELD_SOUNDS, index)] = false;
      }
    }
    asides.meet(aside);
    moments.reach(ms, this.cue);
    asides.reach(asideMs, this.cue);
    this.heard.playEach(player.playRisen);
    for (let index = 0; index < HELD_SOUNDS.length; index++) {
      const sound = itemAt(HELD_SOUNDS, index);
      player.playWhileHeld(sound, held[sound]);
    }
  }
}

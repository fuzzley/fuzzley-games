// The sounds of the scene, from the one sprite of every sound: one for each
// event of the field that has one, and the shell's own as it asks for them,
// each once a frame however often it was called for.

import { FrameSounds } from "@fz/core/frame_sounds";
import { itemAt } from "@fz/core/records";
import { type SoundSprite, SpritePlayer } from "@fz/phaser/sound";
import type { Scene } from "phaser";
import type { FieldEvent } from "../rules/field/events";
import type { Feel } from "../view/feel";
import { FieldSounds } from "../view/sounds/field_sounds";
import { SOUNDS, type SoundName } from "../view/sounds/sounds";
import spritemap from "./sounds/sprite.json";
import spriteM4a from "./sounds/sprite.m4a?url";
import spriteOgg from "./sounds/sprite.ogg?url";

/**
 * The sounds' sprite, as Ogg Vorbis and, for Safari, as M4A, of which the
 * browser loads the first it plays; its map is typed by the view's sounds, so
 * a map that lacks one fails to compile.
 */
export const SOUND_SPRITE: SoundSprite<SoundName> = {
  key: "fuzz-snooze-sounds",
  spritemap,
  url: [spriteOgg, spriteM4a],
};

/** How far a sound is risen from its recording, in cents: not at all, as each note has a sound of its own. */
const AS_RECORDED = 0;

/** Plays each sound a frame calls for, once, while the player wants sound. */
export class SkySounds {
  /** Plays the sprite's sounds. */
  readonly player: SpritePlayer<SoundName>;
  /** Picks each event's sound, and keeps how far a run of wakes has climbed. */
  private readonly picker = new FieldSounds();
  /** The sounds called for since the last frame's were played. */
  private readonly heard = new FrameSounds<SoundName>(SOUNDS);

  /** Makes the player, which starts to load the sprite. */
  constructor(scene: Scene) {
    this.player = new SpritePlayer(scene, SOUND_SPRITE);
  }

  /** Calls for the sound of an event of the field, if it has one, heard at so many milliseconds of play. */
  hearEvent(event: Readonly<FieldEvent>, playMs: number, feel: Feel): void {
    const sound = this.picker.soundOf(event, playMs, feel);
    if (sound !== null) this.heard.hear(sound, AS_RECORDED);
  }

  /** Calls for the shell's own sounds. */
  hearShell(sounds: readonly SoundName[]): void {
    for (let at = 0; at < sounds.length; at++) {
      this.heard.hear(itemAt(sounds, at), AS_RECORDED);
    }
  }

  /** Starts a run of wakes from its lowest note again, as another game comes on the board. */
  forget(): void {
    this.picker.forget();
  }

  /** Plays each sound called for since the last call, or none of them where the player wants no sound. */
  play(wanted: boolean): void {
    this.player.follow(wanted);
    this.heard.playEach(this.player.playRisen);
  }
}

import {
  LayerPlayer,
  type SoundLayer,
  type SoundSprite,
  SpritePlayer,
} from "@fz/phaser/sound";
import type { Scene } from "phaser";
import {
  BED_NAMES,
  type BedName,
  bedPlays,
  bedsAhead,
} from "../view/effects/audio/beds";
import {
  FieldSounds,
  type PlaySound,
} from "../view/effects/audio/field_sounds";
import {
  LODESTONE_HUM,
  SOUNDS,
  type SoundName,
  type SoundSwitches,
  type SoundTake,
  THRUST,
  isSwitchedOn,
} from "../view/effects/audio/sounds";
import type { FieldEvent, FieldView } from "../view/field/frame";
import type { PlaceId } from "../view/places/places";
import bedEndlessM4a from "./sounds/beds/bed-endless.m4a?url";
import bedEndlessOgg from "./sounds/beds/bed-endless.ogg?url";
import bedInnerBeltM4a from "./sounds/beds/bed-inner-belt.m4a?url";
import bedInnerBeltOgg from "./sounds/beds/bed-inner-belt.ogg?url";
import bedIronReachM4a from "./sounds/beds/bed-iron-reach.m4a?url";
import bedIronReachOgg from "./sounds/beds/bed-iron-reach.ogg?url";
import bedPulseM4a from "./sounds/beds/bed-pulse.m4a?url";
import bedPulseOgg from "./sounds/beds/bed-pulse.ogg?url";
import bedShimmerM4a from "./sounds/beds/bed-shimmer.m4a?url";
import bedShimmerOgg from "./sounds/beds/bed-shimmer.ogg?url";
import bedStormM4a from "./sounds/beds/bed-storm.m4a?url";
import bedStormOgg from "./sounds/beds/bed-storm.ogg?url";
import spritemap from "./sounds/sprite.json";
import spriteM4a from "./sounds/sprite.m4a?url";
import spriteOgg from "./sounds/sprite.ogg?url";

/** Names the sounds' sprite in Phaser's caches. */
export const SOUNDS_KEY = "belt-sounds";

/** Reads the shell state that drives held hums and background beds on demand. */
export interface BeltAudioSources {
  /** Returns whether the ship thrusts while its wave plays on. */
  readonly thrusting: () => boolean;
  /** Returns whether a lodestone is on the field while its wave plays on. */
  readonly lodestoneHums: () => boolean;
  /** Returns static's multiplier, which the layers over the bed join by. */
  readonly multiplier: () => number;
  /** Returns the place the wave after this one is played in, whose bed is fetched ahead. */
  readonly placeAfter: () => PlaceId;
}

/**
 * The sounds' sprite, as Ogg Vorbis and, for Safari, as M4A, of which the
 * browser loads the first it plays; its map is typed by the view's takes,
 * so a take of a sound in its `SOUNDS` that the map lacks fails to compile.
 */
const SOUND_SPRITE: SoundSprite<SoundTake> = {
  key: SOUNDS_KEY,
  spritemap,
  url: [spriteOgg, spriteM4a],
};

/**
 * The beds and the layers over them, each as Ogg Vorbis and, for Safari,
 * as M4A, of which the browser loads the first it plays, by the name the
 * kit gives its file, which is its key; at the kit's level, played whole.
 */
const BEDS: Readonly<Record<BedName, SoundLayer>> = {
  "bed-inner-belt": {
    key: "bed-inner-belt",
    url: [bedInnerBeltOgg, bedInnerBeltM4a],
  },
  "bed-iron-reach": {
    key: "bed-iron-reach",
    url: [bedIronReachOgg, bedIronReachM4a],
  },
  "bed-storm": { key: "bed-storm", url: [bedStormOgg, bedStormM4a] },
  "bed-endless": { key: "bed-endless", url: [bedEndlessOgg, bedEndlessM4a] },
  "bed-pulse": { key: "bed-pulse", url: [bedPulseOgg, bedPulseM4a] },
  "bed-shimmer": { key: "bed-shimmer", url: [bedShimmerOgg, bedShimmerM4a] },
};

/**
 * Plays the field's sounds, hums and beds through Phaser, following the
 * player's switches and fetching the next wave's bed ahead.
 */
export class BeltAudio {
  /** Plays the sounds, by the view's mix. */
  readonly sounds: SpritePlayer<SoundName>;
  /** Plays the beds and the layers over them, each while the scene holds it. */
  readonly beds: LayerPlayer<BedName>;

  /** The sounds this frame calls for, by its events and its field, played once each after them. */
  private readonly fieldSounds = new FieldSounds();
  /** What of the sound the player wants as of this frame, which its sounds play by. */
  private switches: SoundSwitches;

  constructor(
    scene: Scene,
    switches: SoundSwitches,
    private readonly sources: BeltAudioSources,
  ) {
    this.sounds = new SpritePlayer(scene, SOUND_SPRITE, { mix: SOUNDS });
    this.beds = new LayerPlayer(scene, BEDS);
    this.switches = switches;
    this.follow(switches);
  }

  /** Follows the player's current sound and mono switches for this frame. */
  follow(switches: SoundSwitches): void {
    this.switches = switches;
    this.sounds.follow(switches.sound);
    this.sounds.followMono(switches.mono);
  }

  /** Reads field-level audio cues for the frame, before its events are heard. */
  hearField(field: FieldView, time: number): void {
    this.fieldSounds.hearField(field, time);
  }

  /** Keeps an event's sound to play with the frame's others. */
  hearEvent(event: Readonly<FieldEvent>, torusWidth: number): void {
    this.fieldSounds.hear(event, torusWidth);
  }

  /**
   * Plays every sound queued for the frame, holds the thrust and lodestone
   * hums, and holds or fetches the place's beds as the player's switches
   * allow.
   */
  playFrame(place: PlaceId, firstFrameDrawn: boolean): void {
    this.fieldSounds.playEach(this.playSwitched);
    this.sounds.hold(
      THRUST,
      isSwitchedOn(THRUST, this.switches) && this.sources.thrusting(),
    );
    this.sounds.hold(
      LODESTONE_HUM,
      isSwitchedOn(LODESTONE_HUM, this.switches) &&
        this.sources.lodestoneHums(),
    );
    this.holdBeds(place, firstFrameDrawn);
  }

  /**
   * Holds the bed of the place a wave is played in, and each layer over it
   * the multiplier has reached, by the view's rules, and fetches ahead the
   * bed of the place the next wave is played in and the layers, so each
   * joins as soon as it is wanted; none of them before the scene has drawn
   * its first frame and the sounds' sprite has loaded, so the beds' files
   * never hold up the first wave's picture or its sounds, nor while the
   * player's switches want no sound or no bed.
   */
  private holdBeds(place: PlaceId, firstFrameDrawn: boolean): void {
    const wanted =
      firstFrameDrawn &&
      this.sounds.loaded &&
      this.switches.sound &&
      this.switches.bed;
    const multiplier = this.sources.multiplier();
    for (const name of BED_NAMES) {
      this.beds.hold(name, wanted && bedPlays(name, place, multiplier));
    }
    if (!wanted) return;
    for (const name of bedsAhead(this.sources.placeAfter())) {
      this.beds.fetch(name);
    }
  }

  /** Plays a sound of the frame's where the player's switches want it, for `playEach()`. */
  private readonly playSwitched: PlaySound = (name, detune, across, volume) => {
    if (!isSwitchedOn(name, this.switches)) return;
    this.sounds.playAt(name, detune, across, volume);
  };
}

// Web Audio sprite loading and playback engine for the dev-only sound lab:
// selects a playable sprite format, slices decoded takes into AudioBuffers,
// and schedules cues through either the game's mix or the lab's plain bus.

import {
  GameMix,
  HOLD_S,
  LIMITER,
  type MixCue,
  type SoundMix,
  type TakePlay,
  type TakeSprite,
  panAt,
  soundingFor,
  variedPlay,
} from "./sound_lab_mix.ts";
import type { SpriteEntry } from "../sounds/sounds.ts";

/** Describes a sound of a game's sprite, as the lab shows it. */
export interface LabSound<Name extends string> {
  readonly name: Name;
  /** What plays it in the game, in a few words. */
  readonly plays: string;
}

/**
 * Describes a sound a scene plays, as the game would play it: when, which,
 * raised how far, where across the field, how loud and, for a loop, held
 * how long.
 */
export type LabCue<Name extends string> = MixCue<Name>;

/** Describes a moment of play the lab plays, its sounds as the game would play them. */
export interface LabScene<Name extends string, Before extends string = never> {
  readonly name: string;
  /** What happens in it, in a sentence. */
  readonly what: string;
  readonly cues: readonly LabCue<Name>[];
  /** The same moment as the game played it before, where the lab keeps the sounds it played then. */
  readonly before?: readonly LabCue<Before>[];
}

/** Describes a sprite, as `@fz/dev/sounds` or a game's sound build writes one. */
export interface LabSprite {
  /** Its address, or its addresses in formats of which the lab loads the first the browser plays. */
  readonly url: string | readonly string[];
  /** Its map, each take by its name. */
  readonly spritemap: {
    readonly spritemap: Readonly<Record<string, SpriteEntry>>;
  };
}

/** Describes a set of sounds the lab plays: their sprite, and each sound, in the order the lab shows them. */
export interface LabSounds<Name extends string> {
  readonly sprite: LabSprite;
  readonly sounds: readonly LabSound<Name>[];
}

/** Describes a game's sound lab. */
export interface SoundLab<
  Name extends string,
  Before extends string = never,
> extends LabSounds<Name> {
  /** The game's name, which titles the page. */
  readonly game: string;
  readonly scenes: readonly LabScene<Name, Before>[];
  /**
   * How the game mixes its sounds, for one that plays them by a mix: each
   * sound's family, level, takes and tuning, by which the lab plays them,
   * or plainly, as the page's control says.
   */
  readonly mix?: SoundMix<Name>;
  /** The sounds the game played before, which the lab plays as it played them, beside its own. */
  readonly before?: LabSounds<Before>;
}

/** Which of a lab's sets of sounds a play takes: the game's, or those it played before. */
export type Source = "after" | "before";

/** Holds how the lab plays, as its controls set it. */
export interface Playing {
  source: Source;
  /** Whether the game's sounds play by its mix, where it has one. */
  mixed: boolean;
  /** Whether a lab with no mix varies, pans and limits its plays, each at the lab's numbers. */
  vary: boolean;
  pan: boolean;
  limit: boolean;
  volume: number;
}

/**
 * How the lab limits a mix of its own, where the game has none: softer than
 * a game's limiter, as it was tried before the games had one.
 */
const LAB_LIMITER: DynamicsCompressorOptions = {
  threshold: -9,
  knee: 6,
  ratio: 12,
  attack: 0.002,
  release: 0.12,
};

/** How far ahead a scene is scheduled, in seconds, so its first sound isn't late. */
const START_AHEAD_S = 0.05;

/** The type a sprite's file is served as, by its extension, for asking the browser whether it plays it. */
const AUDIO_TYPES: Readonly<Record<string, string>> = {
  ogg: 'audio/ogg; codecs="vorbis"',
  m4a: 'audio/mp4; codecs="mp4a.40.2"',
  mp3: "audio/mpeg",
  wav: "audio/wav",
};

/** Returns the address of a sprite the browser plays: the first of its formats it can, else the first. */
export function playableUrl(url: LabSprite["url"]): string {
  if (typeof url === "string") return url;
  const probe = new Audio();
  const playable = url.find((each) => {
    const extension = each.split("?")[0]?.split(".").pop() ?? "";
    const type = AUDIO_TYPES[extension];
    return type !== undefined && probe.canPlayType(type) !== "";
  });
  return playable ?? url[0] ?? "";
}

/** Holds a sprite's takes, each cut out of it, by its name. */
export class Takes implements TakeSprite {
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly sprite: LabSprite;

  constructor(sprite: LabSprite) {
    this.sprite = sprite;
  }

  /** Loads the sprite and cuts it into its takes. */
  async load(context: AudioContext): Promise<void> {
    const url = playableUrl(this.sprite.url);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`HTTP ${String(response.status)} loading ${url}`);
    }
    const whole = await context.decodeAudioData(await response.arrayBuffer());
    for (const [take, { start, end }] of Object.entries(
      this.sprite.spritemap.spritemap,
    )) {
      const from = Math.round(start * whole.sampleRate);
      const to = Math.round(end * whole.sampleRate);
      const buffer = new AudioBuffer({
        length: Math.max(to - from, 1),
        numberOfChannels: whole.numberOfChannels,
        sampleRate: whole.sampleRate,
      });
      for (let channel = 0; channel < whole.numberOfChannels; channel++) {
        buffer.copyToChannel(
          whole.getChannelData(channel).slice(from, to),
          channel,
        );
      }
      this.buffers.set(take, buffer);
    }
  }

  /** Returns a take's samples, once loaded. */
  bufferOf(take: string): AudioBuffer | undefined {
    return this.buffers.get(take);
  }

  lengthOf(take: string): number {
    const entry = this.sprite.spritemap.spritemap[take];
    return entry === undefined ? 0 : entry.end - entry.start;
  }

  loops(take: string): boolean {
    return this.sprite.spritemap.spritemap[take]?.loop ?? false;
  }
}

/** Plays a game's sounds, and those it played before, through the lab's mix or the game's. */
export class LabPlayer<Name extends string, Before extends string = never> {
  readonly settings: Playing = {
    source: "after",
    mixed: true,
    vary: false,
    pan: false,
    limit: false,
    volume: 0.8,
  };

  private readonly context = new AudioContext();
  /** Where the plays the game's mix limits go, as the game limits them, ahead of the lab's volume. */
  private readonly limited = new GainNode(this.context);
  /** Where every other play goes. */
  private readonly plain = new GainNode(this.context);
  private readonly volume = new GainNode(this.context);
  private readonly limiter: DynamicsCompressorNode;
  private readonly after: Takes;
  private readonly before: Takes | undefined;
  private readonly gameMix: GameMix<Name> | undefined;
  private readonly random: () => number;
  private readonly sounding = new Set<AudioBufferSourceNode>();

  constructor(lab: SoundLab<Name, Before>, random: () => number = Math.random) {
    this.random = random;
    this.after = new Takes(lab.sprite);
    this.before = lab.before && new Takes(lab.before.sprite);
    this.gameMix = lab.mix && new GameMix(lab.mix, random);
    this.limiter = new DynamicsCompressorNode(
      this.context,
      lab.mix ? LIMITER : LAB_LIMITER,
    );
    this.plain.connect(this.volume);
    if (lab.mix) {
      this.limited.connect(this.limiter).connect(this.volume);
      this.volume.connect(this.context.destination);
    }
    this.mix();
  }

  /** Whether the game plays its sounds by a mix. */
  get hasMix(): boolean {
    return this.gameMix !== undefined;
  }

  /** Loads the sprites and cuts each into its takes. */
  async load(): Promise<void> {
    await Promise.all([
      this.after.load(this.context),
      this.before?.load(this.context),
    ]);
  }

  /** Returns a sound's takes, by their names in the sprite, in turn. */
  takesOf(name: Name): readonly string[] {
    return this.gameMix?.takesOf(name) ?? [name];
  }

  /** Returns whether the game loops a sound while something is held. */
  loops(name: Name): boolean {
    return this.after.loops(this.firstTakeOf(name));
  }

  /** Returns whether the game looped a sound it played before while something was held. */
  loopedBefore(name: Before): boolean {
    return this.before?.loops(name) ?? false;
  }

  /**
   * Sets the lab's volume and, for a lab with no game's mix, puts its own
   * limiter on after the volume or takes it off, as the settings say.
   */
  mix(): void {
    this.volume.gain.value = this.settings.volume;
    if (this.hasMix) return;
    this.volume.disconnect();
    this.limiter.disconnect();
    if (this.settings.limit) {
      this.volume.connect(this.limiter).connect(this.context.destination);
    } else {
      this.volume.connect(this.context.destination);
    }
  }

  /**
   * Plays a scene's cues of the game's sounds, after a wait in seconds, by
   * its mix where it has one and the settings keep it on, else plainly, and
   * returns how long they last.
   */
  async playAfter(cues: readonly LabCue<Name>[], after = 0): Promise<number> {
    const mixing = this.settings.mixed ? this.gameMix : undefined;
    return mixing
      ? this.playAll(
          mixing.plan(cues, this.after),
          this.after,
          this.limited,
          after,
        )
      : this.playAll(
          this.plainPlays(cues, this.after, (name) => this.firstTakeOf(name)),
          this.after,
          this.plain,
          after,
        );
  }

  /**
   * Plays a scene's cues of the sounds the game played before, plainly, as
   * it played them, after a wait in seconds, and returns how long they last.
   */
  async playBefore(
    cues: readonly LabCue<Before>[],
    after = 0,
  ): Promise<number> {
    if (this.before === undefined) return 0;
    return this.playAll(
      this.plainPlays(cues, this.before, (name) => name),
      this.before,
      this.plain,
      after,
    );
  }

  /** Plays a take of the game's sounds alone, plainly, whether the mix is on or off. */
  async playTake(take: string): Promise<void> {
    const held = this.after.loops(take) ? HOLD_S : null;
    await this.playAll(
      [{ take, at: 0, detune: 0, gain: 1, pan: 0, stopsAt: held }],
      this.after,
      this.plain,
      0,
    );
  }

  /** Stops every sound playing or waiting to. */
  stop(): void {
    for (const node of this.sounding) node.stop();
    this.sounding.clear();
  }

  /** Returns the first take of a sound of the game's. */
  private firstTakeOf(name: Name): string {
    return this.takesOf(name)[0] ?? name;
  }

  /**
   * Plays some plays of a sprite's takes into a bus, after a wait in
   * seconds, and returns how long they last.
   */
  private async playAll(
    plays: readonly TakePlay[],
    takes: Takes,
    bus: AudioNode,
    after: number,
  ): Promise<number> {
    await this.context.resume();
    const start = this.context.currentTime + START_AHEAD_S + after;
    let length = 0;
    for (const play of plays) {
      length = Math.max(length, this.schedule(play, takes, bus, start) - start);
    }
    return length;
  }

  /**
   * Returns how cues play with no game's mix: each its sound's first take,
   * raised and as loud as its cue says, and, for a lab with no mix of its
   * own, varied and panned at the lab's numbers where the settings say.
   */
  private plainPlays<Sound extends string>(
    cues: readonly LabCue<Sound>[],
    takes: Takes,
    firstTakeOf: (sound: Sound) => string,
  ): TakePlay[] {
    const ownMix = !this.hasMix;
    return cues.map((cue) => {
      const take = firstTakeOf(cue.sound);
      const varied =
        ownMix && this.settings.vary
          ? variedPlay(this.random)
          : { detune: 0, gain: 1 };
      return {
        take,
        at: cue.at,
        detune: (cue.detune ?? 0) + varied.detune,
        gain: (cue.volume ?? 1) * varied.gain,
        pan: ownMix && this.settings.pan ? panAt(cue.x ?? 0) : 0,
        stopsAt: takes.loops(take) ? cue.at + (cue.holdFor ?? HOLD_S) : null,
      };
    });
  }

  /**
   * Schedules a play into a bus from a start on the context's clock, and
   * returns when it ends there.
   */
  private schedule(
    play: TakePlay,
    takes: Takes,
    bus: AudioNode,
    start: number,
  ): number {
    const buffer = takes.bufferOf(play.take);
    if (buffer === undefined) return start;
    const node = new AudioBufferSourceNode(this.context, {
      buffer,
      loop: takes.loops(play.take),
      detune: play.detune,
    });
    const gain = new GainNode(this.context, { gain: play.gain });
    const pan = new StereoPannerNode(this.context, { pan: play.pan });
    node.connect(gain).connect(pan).connect(bus);
    node.addEventListener("ended", () => this.sounding.delete(node));
    this.sounding.add(node);
    const when = start + play.at;
    node.start(when);
    if (play.stopsAt === null) {
      return when + soundingFor(buffer.duration, play.detune);
    }
    node.stop(start + play.stopsAt);
    return start + play.stopsAt;
  }
}

import type { FuzzballFace } from "@fz/style/fuzzball";
import type { FieldEvent } from "../rules/field/events";
import type { Field } from "../rules/field/field";
import type { Loose } from "../rules/hazards/loose";
import { type WaveTally, tallyOf } from "../rules/field/scoring";
import { rocksLeft } from "../rules/rocks/rocks";
import {
  type EndMarks,
  describeCleared,
  describeEnd,
  describeEvent,
  describeWave,
} from "../rules/run/describe";
import { type Run, catchUp, startWave } from "../rules/run/run";
import type { Pilot } from "../rules/ship/pilots";
import type { Steer } from "../rules/ship/ship";
import { multiplierOf, stepOf } from "../rules/sparks/charge";
import { type WaveEntry, waveEntryOf } from "../rules/waves/waves";
import { createFaceMoments, faceOf, hearFace, liftOf } from "./art/ship/faces";
import { type Buzz, CLEARED_BUZZ, LOST_BUZZ } from "./effects/haptics";
import { clearedDelayMs, resultDelayMs } from "./effects/flourishes/timing";
import { TALLY_COUNT_MS, nextWaveWords } from "./tally";
import type { WavePlay } from "./wave_play";

/**
 * Describes what a frame of a wave's play changed, which the shell takes
 * into the run it holds and what it shows beside it.
 */
export interface FrameChange {
  /** The run as the frame changed it, or null for a frame that changed nothing of it. */
  readonly run: Run | null;
  /**
   * Whether the wave's field has moved since its first move, as of this
   * frame, so the run is flown on the numbers in use.
   */
  readonly moved: boolean;
  /** The pilots of the strays the frame brought home, in the order they came. */
  readonly cameHome: readonly Pilot[];
  /**
   * The pilots knocked loose out on the wave in play's field, the last
   * knocked first, so the line in tow and they read as the line before the
   * hits, as of a frame that changed who they are; else null. A new field
   * starts with none out.
   */
  readonly loose: readonly Pilot[] | null;
  /**
   * How many times what is scored scores, by static's step on the wave in
   * play: 1 once the run is over. Null for a frame of a wave cleared, ended
   * or paused, which leaves it as it was.
   */
  readonly multiplier: number | null;
  /**
   * Static's step on the wave in play, from 0 at ×1 to full: 0 once the run
   * is over. Null for a frame that leaves it as it was, as the multiplier.
   */
  readonly step: number | null;
  /**
   * The face the pilot at the controls shows as the field now stands, as
   * the pod's painter draws it (`faceOf()`), from what the field showed it
   * since its wave was laid out: at rest with no one at the controls.
   */
  readonly face: FuzzballFace;
  /**
   * How far the pilot's fur is lifted as the field now stands, as the pod's
   * painter lifts it (`liftOf()`): static's multiplier less one, from 0 at
   * ×1 to 3, on end and sparking.
   */
  readonly lift: number;
  /** How the wave's points added up, for its card, if the frame cleared it; else null. */
  readonly tally: WaveTally | null;
  /**
   * The card the frame opens, its wait run since the wave was cleared or the
   * run ended: the Cleared card or the result; else null.
   */
  readonly opens: "cleared" | "result" | null;
  /**
   * The time the frame counts toward the Cleared card's sum, which counts up
   * once the card shows: the frame's own while its wave stands cleared, or
   * the whole count where motion is unwelcome, so the card shows its sum
   * whole; else 0.
   */
  readonly countMs: number;
  /**
   * How the phone buzzes for the frame: as the ship takes a hit, knocking
   * one of the crew loose or ending the run, or else as it clears the wave;
   * or null for neither.
   *
   * A hit outranks a clearing in the same frame, which buzzes for the hit
   * alone, as a second buzz would cut the first short and the Cleared card
   * shows the clearing. A clearing a frame or more after a hit buzzes all
   * the same, and may cut the hit's buzz short.
   */
  readonly buzz: Buzz | null;
}

/** No one knocked loose. */
const NO_ONE: readonly Pilot[] = [];

/** Describes the record each frame's change is written to: a writable {@link FrameChange}. */
type Change = { -readonly [Key in keyof FrameChange]: FrameChange[Key] };

/**
 * Takes each frame of a wave's play into its run: plays the wave on,
 * starting it at the player's first move, catches the run up with what its
 * field came to, waits out the beat before a card opens, gathers what to
 * say of it and how the phone buzzes for it, and reads the face and the
 * fur the pilot at the controls shows.
 */
export class RunFrames {
  /** What the frames call to be said, gathered as each is worked out, and said at its end. */
  private readonly said: string[] = [];
  /** The run a frame ended, whose end is said with what it set, or null. */
  private ended: Run | null = null;
  /** The pilots of the strays the frame brought home, gathered as it is heard. */
  private readonly cameHome: Pilot[] = [];
  /** When what the pilot's face answers last happened, on the field below. */
  private readonly moments = createFaceMoments();
  /** The pilots knocked loose as the last change said them, none on a new field. */
  private looseSaid: readonly Pilot[] = NO_ONE;
  /**
   * The field the moments are of, the wave in play's from its first frame,
   * at whose step each event heard is noted.
   */
  private faced: Readonly<Pick<Field, "steps">> = { steps: 0 };
  /** What the last frame changed: one record, written again each frame. */
  private readonly change: Change = {
    run: null,
    moved: false,
    cameHome: this.cameHome,
    loose: null,
    multiplier: null,
    step: null,
    face: "rest",
    lift: 0,
    tally: null,
    opens: null,
    countMs: 0,
    buzz: null,
  };

  /**
   * Takes the frames of runs on the game's waves, which name the wave a run
   * begins, is cleared or ends on.
   */
  constructor(private readonly waves: readonly WaveEntry[]) {}

  /**
   * Moves the wave in play on by the time a frame took, steered as the
   * player steers it, starting it at the player's first move, and returns
   * what the frame changed: one record, written again each frame. With the
   * wave cleared or the run ended, the frame counts toward the wait before
   * the card over it, none where motion is unwelcome, though toward an ended
   * run's only while no dialog covers the board (`covered`), and with the
   * wave cleared toward its card's sum counting up; a paused wave stays as
   * it is. Whatever the run's outcome, it reads the pilot's face as the field
   * stands, blinking only where motion is welcome, its fur's lift, and who
   * is knocked loose.
   */
  advance(
    play: WavePlay,
    run: Run,
    deltaMs: number,
    steer: Readonly<Steer>,
    motion: boolean,
    covered: boolean,
  ): FrameChange {
    const { change } = this;
    if (play.field !== this.faced) {
      this.faced = play.field;
      Object.assign(this.moments, createFaceMoments());
      this.looseSaid = NO_ONE;
    }
    change.run = null;
    change.moved = false;
    this.cameHome.length = 0;
    change.multiplier = null;
    change.step = null;
    change.tally = null;
    change.opens = null;
    change.countMs = 0;
    change.buzz = null;
    switch (run.outcome) {
      case "ready":
      case "playing":
        this.playOn(play, run, deltaMs, steer, motion);
        break;
      case "cleared":
        change.countMs = motion ? deltaMs : TALLY_COUNT_MS;
        if (play.countCardWait(deltaMs, clearedDelayMs(motion))) {
          change.opens = "cleared";
        }
        break;
      case "over":
        if (!covered && play.countCardWait(deltaMs, resultDelayMs(motion))) {
          change.opens = "result";
        }
        break;
      case "paused":
        break;
    }
    change.face = faceOf(play.field, this.moments, motion);
    change.lift = liftOf(play.field);
    change.loose = this.looseChange(play.field.loose);
    return change;
  }

  /**
   * Returns what the frames since it was last called gathered to be said,
   * all at once, or null for nothing, and forgets it; call it once a frame.
   * A run's end is said last, with what it set, which the shell's records
   * know only once they have taken the frame in.
   */
  news(marks: EndMarks): string | null {
    if (this.ended !== null) {
      const { ended } = this;
      this.said.push(describeEnd(ended, this.entryOf(ended.wave), marks));
      this.ended = null;
    }
    if (this.said.length === 0) return null;
    const news = this.said.join(" ");
    this.said.length = 0;
    return news;
  }

  /**
   * Steps the field by a frame's time, holding it still where motion is
   * welcome as what it heard calls for, hears what happened, starts the
   * wave at the first move, takes what its field came to into the run, and shows
   * static's step and multiplier on the wave in play.
   */
  private playOn(
    play: WavePlay,
    run: Run,
    deltaMs: number,
    steer: Readonly<Steer>,
    motion: boolean,
  ): void {
    const { field } = play;
    const { change } = this;
    play.advance(deltaMs, steer, this.hear, motion);
    change.moved = field.steps > 0;
    let started = run;
    if (change.moved && run.outcome === "ready") {
      started = this.start(play, run);
    }
    this.takeIn(play, started, catchUp(started, field));
    const over = (change.run ?? run).outcome === "over";
    change.multiplier = over ? 1 : multiplierOf(field.charge.level);
    change.step = over ? 0 : stepOf(field.charge.level, field.sparking);
  }

  /**
   * Starts the wave waiting for the first move, and returns the run under
   * way; at the run's first wave, it gathers which wave it is to say, as
   * going on to a later wave says it.
   */
  private start(play: WavePlay, run: Run): Run {
    const started = startWave(run);
    this.change.run = started;
    if (started.wave === started.firstWave) {
      const entry = this.entryOf(started.wave);
      this.said.push(describeWave(entry, rocksLeft(play.field)));
    }
    return started;
  }

  /**
   * Hears an event of the field, notes what it means for the pilot's face,
   * and gathers what to say of it, the strays brought home, into the line
   * or straight home, and the buzz of a hit. Made once, so hearing makes
   * nothing.
   */
  private readonly hear = (event: Readonly<FieldEvent>): void => {
    hearFace(this.moments, event, this.faced.steps);
    const caught = event.kind === "joined" || event.kind === "home";
    if (caught && event.pilot !== null) this.cameHome.push(event.pilot);
    if (event.kind === "lost" || event.kind === "knocked") {
      this.change.buzz = LOST_BUZZ;
    }
    const said = describeEvent(event);
    if (said !== null) this.said.push(said);
  };

  /**
   * Takes the run the field brought it to and, as the run ends or the wave
   * is cleared, starts the wait before the card over it: a clearing is said
   * at once, with the wave it goes on to, its tally taken, and buzzes unless
   * the ship took a hit in the frame, and an end is said once the shell's
   * records say what it set. Each comes once, as no frame plays a field past
   * them.
   */
  private takeIn(play: WavePlay, before: Run, after: Run): void {
    if (after === before) return;
    this.change.run = after;
    if (after.outcome === "over") {
      play.startCardWait();
      this.ended = after;
    } else if (after.outcome === "cleared") {
      play.startCardWait();
      this.change.tally = tallyOf(play.field);
      this.change.buzz ??= CLEARED_BUZZ;
      const cleared = this.entryOf(after.wave);
      const next = this.entryOf(after.wave + 1);
      this.said.push(
        describeCleared(after, cleared, next),
        `${nextWaveWords(next)}.`,
      );
    }
  }

  /**
   * Returns the pilots knocked loose out on the field, the last knocked
   * first, those knocked at one step in their slots' order, if they aren't
   * those last said in that order, else null; it makes nothing for the same
   * pilots in the same order.
   */
  private looseChange(
    slots: readonly Readonly<Loose>[],
  ): readonly Pilot[] | null {
    if (isSaid(slots, this.looseSaid)) return null;
    const loose = slots
      .filter((slot) => slot.live)
      .sort((a, b) => b.knockedAt - a.knockedAt)
      .map((slot) => slot.pilot);
    this.looseSaid = loose;
    return loose;
  }

  /**
   * Returns a wave of the game by its number, from 1; past the last, one of
   * Endless's.
   */
  private entryOf(wave: number): WaveEntry {
    return waveEntryOf(this.waves, wave);
  }
}

/**
 * Returns whether the pilots out in a field's slots for the crew knocked
 * loose are those said, in the order said: each at the place the number
 * out before it, knocked later or at its step from an earlier slot, gives
 * it.
 */
function isSaid(
  slots: readonly Readonly<Loose>[],
  said: readonly Pilot[],
): boolean {
  let out = 0;
  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    if (!slot?.live) continue;
    out++;
    let before = 0;
    for (let j = 0; j < slots.length; j++) {
      const other = slots[j];
      if (!other?.live) continue;
      const later = other.knockedAt > slot.knockedAt;
      if (later || (other.knockedAt === slot.knockedAt && j < i)) before++;
    }
    if (said[before] !== slot.pilot) return false;
  }
  return out === said.length;
}

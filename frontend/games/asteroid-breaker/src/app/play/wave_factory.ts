import {
  type Field,
  type PlayerSetup,
  fieldFor,
  reshapeField,
} from "../../rules/field/field";
import type { SectorSpan } from "../../rules/run/progress";
import { type Run, waveStart } from "../../rules/run/run";
import { type TakenUp, takeUpField } from "../../rules/run/saved_game";
import type { Steer } from "../../rules/ship/ship";
import type { Torus } from "../../rules/torus";
import { waveToPlay } from "../../rules/waves/endless";
import {
  type Wave,
  type WaveEntry,
  isEndless,
  waveEntryOf,
} from "../../rules/waves/waves";
import { type Feel, fieldTuning, tuneField } from "../../view/debug_tuning";
import { constellationAt } from "../../view/field/specks";
import { placeOfSector } from "../../view/places/places";
import { WavePlay } from "../../view/wave_play";

/**
 * Builds wave entries, fields and `WavePlay` instances for a run, and
 * reapplies debug tuning or board-room reshaping to the wave in play.
 */
export class WaveFactory {
  constructor(
    private readonly waves: readonly WaveEntry[],
    private readonly spans: readonly SectorSpan[],
    private readonly feel: () => Feel,
  ) {}

  /**
   * Returns a wave of the game by its number, from 1; past the last, one of
   * Endless's, so a run that clears it goes on.
   */
  waveEntry(wave: number): WaveEntry {
    return waveEntryOf(this.waves, wave);
  }

  /**
   * Returns a fresh play of a run's wave in play, its field laid out on the
   * board's room and tuned as the debug menu says, waiting for the first move.
   */
  playOf(run: Run, torus: Torus, held: Readonly<Steer>): WavePlay {
    return this.playForField(run, this.fieldOf(run, torus, held));
  }

  /**
   * Returns the play of a run's wave in play around a field already laid out
   * or taken up from storage, in its sector's place, its stars strewn from
   * the run's seed and, in Endless, its constellation laid among them. It
   * says whether the wave is its sector's last, which no Endless wave is.
   */
  playForField(run: Run, field: Field): WavePlay {
    const entry = this.waveEntry(run.wave);
    const constellation = isEndless(entry)
      ? constellationAt(run.seed, run.wave)
      : null;
    return new WavePlay(
      field,
      run.seed,
      constellation,
      placeOfSector(entry.sector.id),
      this.spans.some(({ lastWave }) => lastWave === run.wave),
    );
  }

  /**
   * Returns the field of a saved run taken up from storage, tuned and with
   * what the player holds.
   */
  takeUpFieldOf(
    run: Run,
    savedField: NonNullable<TakenUp["field"]>,
    held: Readonly<Steer>,
  ): Field {
    return takeUpField(
      this.waveOf(run),
      this.playerSetup(held),
      savedField,
      run,
    );
  }

  /**
   * Returns the wave in play with the numbers the debug menu tuned applied:
   * a waiting wave (`steps === 0`) returns a new `WavePlay` laid out again
   * with them, as the rocks' speed bears on a fair start; a started wave is
   * tuned in place and returned.
   */
  retunePlay(
    wavePlay: WavePlay,
    run: Run,
    torus: Torus,
    held: Readonly<Steer>,
  ): WavePlay {
    if (wavePlay.field.steps === 0) return this.playOf(run, torus, held);
    tuneField(wavePlay.field, this.feel());
    return wavePlay;
  }

  /**
   * Returns the wave in play fitted to a field shape: when `torus` already
   * matches the field's shape, returns `wavePlay` unchanged; otherwise a
   * waiting wave (`steps === 0`) returns a new `WavePlay` laid out on it, a
   * paused wave is stretched in place and returned, and one under way is
   * returned unchanged until it pauses.
   */
  reshapePlay(
    wavePlay: WavePlay,
    run: Run,
    torus: Torus,
    held: Readonly<Steer>,
  ): WavePlay {
    const { width, height } = wavePlay.field.torus;
    if (torus.width === width && torus.height === height) return wavePlay;
    if (wavePlay.field.steps === 0) return this.playOf(run, torus, held);
    if (run.outcome === "paused") reshapeField(wavePlay.field, torus);
    return wavePlay;
  }

  /**
   * Returns the field of a run's wave in play, laid out on the board's room
   * and tuned as the debug menu says, its ship waiting for the first move.
   */
  private fieldOf(run: Run, torus: Torus, held: Readonly<Steer>): Field {
    return fieldFor(this.waveOf(run), {
      ...waveStart(run),
      ...this.playerSetup(held),
      torus,
      speed: run.speed,
    });
  }

  /** Returns a run's wave in play, ready to play: an Endless one made from the run's seed. */
  private waveOf(run: Run): Wave {
    return waveToPlay(this.waveEntry(run.wave), run.seed);
  }

  /**
   * Returns how a wave's field is set up beyond what its wave, its run and
   * its size say: what the player holds, and the numbers the debug menu
   * tunes.
   */
  private playerSetup(held: Readonly<Steer>): PlayerSetup {
    return { held, ...fieldTuning(this.feel()) };
  }
}

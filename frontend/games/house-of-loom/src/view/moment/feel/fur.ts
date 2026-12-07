// Fur charge, hold, cut and dye-soak feel numbers.

/** Describes the feel of charging, holding, cutting and dyeing the fur. */
export interface FurFeel {
  /** How long a charge stepped takes to spring past its level and back. */
  readonly chargeMs: number;
  /** How long the fuzzball held takes to charge a level. */
  readonly holdALevelMs: number;
  /** How far into a charge stepped, in its springs, the fur has reached its new level, which the wishes it grants or breaks are played from. */
  readonly chargeLandsFor: number;
  /** The highest charge the fur's spring may reach. */
  readonly chargeMost: number;
  /** How far the fur squashes, or stretches as it calms, as a charge steps, which a wobble eases. */
  readonly chargeSquash: number;
  /** How far the fuzzball leans as its fur goes Frizzy, in degrees, which dies away. */
  readonly frizzTilt: number;
  /** How long its lean as its fur goes Frizzy takes to turn a radian. */
  readonly frizzTiltRadianMs: number;
  /** How long its lean as its fur goes Frizzy lasts, in a charge's springs. */
  readonly frizzTiltFor: number;
  /** How long its eyes stay wide as its fur goes Frizzy, in a charge's springs. */
  readonly frizzWideFor: number;
  /** How long its eyes are shut as its fur calms, in a charge's springs. */
  readonly calmBlinkFor: number;
  /** The share of its height the fur is squashed to under a held finger, about which it trembles. */
  readonly holdSquash: number;
  /** How far the fur trembles under a held finger, as a share of its height. */
  readonly holdTremble: number;
  /** How long its trembling under a held finger takes to turn a radian. */
  readonly holdTrembleRadianMs: number;
  /** How far the fuzzball leans one way and the other as a hold charges it past Fluffy, in degrees. */
  readonly holdTilt: number;
  /** How long its lean as a hold charges it takes to turn a radian. */
  readonly holdTiltRadianMs: number;
  /** The charge past which a hold crackles. */
  readonly holdCrackleAbove: number;
  /** How often a hold crackles once it does. */
  readonly holdCrackleEveryMs: number;
  /** How far down from the fuzzball's middle a hold crackles, under the finger. */
  readonly holdCrackleY: number;
  /** How long a charge stepped, or a finger lifted, plays, in its springs. */
  readonly chargeLasts: number;
  /** The charge past which a hold opens the eyes wide. */
  readonly holdWideAbove: number;
  /** How long a hold trembles, crackles and flickers at the most, the finger still down, before it rests as it left the fur. */
  readonly holdMostMs: number;
  /** How far the fur wobbles as a finger lifts from it, as a share of its height. */
  readonly letGoSquash: number;
  /** How long the eyes stay wide as a finger lifts at Frizzy, in a charge's springs. */
  readonly letGoWideFor: number;
  /** How long the fur takes to pull in for a new cut. */
  readonly cutInMs: number;
  /** How long it takes to spring out in the new cut. */
  readonly cutOutMs: number;
  /** How many trimmings fall as the fur is cut. */
  readonly trimmings: number;
  /** How far a new cut pulls the fur's charge in. */
  readonly cutPull: number;
  /** How far a new cut squashes the fur as it pulls in, and swells it as it springs out. */
  readonly cutSquash: number;
  /** How long the eyes are shut as a new cut springs out, in its springing's times. */
  readonly cutBlinkFor: number;
  /** How long the eyes are happy as a new cut springs out, from its start, in its springing's times. */
  readonly cutHappyFor: number;
  /** How long after the tap a new cut's trimmings fall. */
  readonly trimmingsAtMs: number;
  /** How far down from the fuzzball's middle its trimmings fly from, up being less. */
  readonly trimmingsY: number;
  /** How far its trimmings fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly trimmingsSpeed: number;
  /** How long its trimmings take to fall and fade. */
  readonly trimmingsMs: number;
  /** What a cut's name's length is multiplied by to seed how its trimmings fly. */
  readonly trimmingsSeed: number;
  /** How long a new dye or pattern takes to soak up from the bottom. */
  readonly dyeMs: number;
  /** How far down from the fuzzball's middle a new dye starts soaking up from. */
  readonly soakFromY: number;
  /** How far down from the fuzzball's middle a new dye has soaked up to as it ends, up being less. */
  readonly soakToY: number;
  /** How far down the eyes look as a dye starts soaking up. */
  readonly soakGazeFrom: number;
  /** How far down the eyes look as the dye ends soaking up, up being less. */
  readonly soakGazeTo: number;
  /** How far the fur swells as a dye soaks up it. */
  readonly soakSwell: number;
  /** How far the fur wobbles once a dye has soaked up it. */
  readonly soakedSquash: number;
  /** How long after a dye starts soaking up the eyes open again, in its soak's times. */
  readonly soakedBlinkUntil: number;
}

/** The fur charge, hold, cut and dye-soak feel as the design sets it. */
export const FUR_FEEL: FurFeel = {
  chargeMs: 280,
  holdALevelMs: 420,
  chargeLandsFor: 0.5,
  chargeMost: 3.35,
  chargeSquash: 0.03,
  frizzTilt: 1.6,
  frizzTiltRadianMs: 20,
  frizzTiltFor: 1.4,
  frizzWideFor: 1.6,
  calmBlinkFor: 0.6,
  holdSquash: 0.965,
  holdTremble: 0.006,
  holdTrembleRadianMs: 17,
  holdTilt: 1.2,
  holdTiltRadianMs: 19,
  holdCrackleAbove: 1.2,
  holdCrackleEveryMs: 240,
  holdCrackleY: 14,
  chargeLasts: 2.2,
  holdWideAbove: 2.2,
  holdMostMs: 60_000,
  letGoSquash: 0.05,
  letGoWideFor: 1.4,
  cutInMs: 120,
  cutOutMs: 320,
  trimmings: 12,
  cutPull: 1.6,
  cutSquash: 0.05,
  cutBlinkFor: 0.4,
  cutHappyFor: 2,
  trimmingsAtMs: 60,
  trimmingsY: -6,
  trimmingsSpeed: 118,
  trimmingsMs: 760,
  trimmingsSeed: 61,
  dyeMs: 340,
  soakFromY: 175,
  soakToY: -205,
  soakGazeFrom: 6,
  soakGazeTo: -5,
  soakSwell: 0.02,
  soakedSquash: 0.03,
  soakedBlinkUntil: 1.5,
};

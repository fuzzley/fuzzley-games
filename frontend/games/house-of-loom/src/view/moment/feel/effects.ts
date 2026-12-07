// Shared fluff tuft, cheer ring, static crackle and frizzy spark feel numbers.

/** Describes the feel of flying fluff tufts, widening rings, crackles and flickering sparks. */
export interface EffectsFeel {
  /** How large a ring's radius starts. */
  readonly ringFrom: number;
  /** How large it ends. */
  readonly ringTo: number;
  /** How long a ring takes to widen and fade. */
  readonly ringMs: number;
  /** How much thicker than its thinnest a ring starts. */
  readonly ringWidth: number;
  /** How thick a ring is as it ends. */
  readonly ringWidthLeast: number;
  /** How strong a ring starts, as a share. */
  readonly ringOpacity: number;
  /** How long the crackle where something touches the fur lasts. */
  readonly crackleMs: number;
  /** The least factor a tuft scales its fluff's distance by. */
  readonly tuftSpeedFrom: number;
  /** How much more a tuft's factor may be. */
  readonly tuftSpeedSpread: number;
  /** How sharply a tuft slows as it flies, the power its way left is raised to. */
  readonly tuftReachPower: number;
  /** How far a tuft falls over its life. */
  readonly tuftFall: number;
  /** How far a tuft spins over its life at the most, in degrees. */
  readonly tuftSpin: number;
  /** How long a tuft is at the least. */
  readonly tuftLength: number;
  /** How much longer a tuft may be. */
  readonly tuftLonger: number;
  /** How thick a tuft is at the least. */
  readonly tuftWidth: number;
  /** How much thicker a tuft may be. */
  readonly tuftWider: number;
  /** How far through its life a tuft starts to fade. */
  readonly tuftFadeFrom: number;
  /** The angle of a crackle's first spark, in degrees clockwise from straight up. */
  readonly crackleFirstAt: number;
  /** The angle of a crackle's second spark. */
  readonly crackleSecondAt: number;
  /** The angle of a crackle's third spark. */
  readonly crackleThirdAt: number;
  /** How far from where it crackles a spark starts. */
  readonly crackleNear: number;
  /** How much farther a spark's start reaches over its life. */
  readonly crackleNearGrows: number;
  /** How far from where it crackles a spark bends. */
  readonly crackleMid: number;
  /** How much farther a spark's bend reaches over its life. */
  readonly crackleMidGrows: number;
  /** How far from where it crackles a spark ends. */
  readonly crackleFar: number;
  /** How much farther a spark's end reaches over its life. */
  readonly crackleFarGrows: number;
  /** How far round a spark bends, in degrees. */
  readonly crackleBend: number;
  /** How far back round a spark ends, in degrees. */
  readonly crackleBendBack: number;
  /** How thick a spark is. */
  readonly crackleWidth: number;
  /** How often the sparks about Frizzy fur flicker as a charge plays. */
  readonly sparksFlickerMs: number;
  /** How often they flicker at rest. */
  readonly sparksRestFlickerMs: number;
  /** How far round they turn as they flicker, in degrees. */
  readonly sparksFlickerTurn: number;
}

/** The shared effect feel as the design sets it. */
export const EFFECTS_FEEL: EffectsFeel = {
  ringFrom: 90,
  ringTo: 150,
  ringMs: 320,
  ringWidth: 4,
  ringWidthLeast: 1,
  ringOpacity: 0.7,
  crackleMs: 180,
  tuftSpeedFrom: 0.55,
  tuftSpeedSpread: 0.6,
  tuftReachPower: 2.6,
  tuftFall: 26,
  tuftSpin: 140,
  tuftLength: 7,
  tuftLonger: 7,
  tuftWidth: 5,
  tuftWider: 2.5,
  tuftFadeFrom: 0.55,
  crackleFirstAt: -70,
  crackleSecondAt: 30,
  crackleThirdAt: 150,
  crackleNear: 14,
  crackleNearGrows: 10,
  crackleMid: 20,
  crackleMidGrows: 12,
  crackleFar: 27,
  crackleFarGrows: 14,
  crackleBend: 14,
  crackleBendBack: 6,
  crackleWidth: 3,
  sparksFlickerMs: 60,
  sparksRestFlickerMs: 120,
  sparksFlickerTurn: 37,
};

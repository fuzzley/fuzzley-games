// Post-wave gust, shuffle, and level-end timings, plus sound mix volumes,
// cues, and tuft lifetimes.

/** Describes post-wave, level-end, sound-mix, and tuft-life feel numbers. */
export interface AfterAndAudioFeel {
  /** How far apart, a square along the wind from the edge it blows from, the fuzzballs slide toward the new floor as the wind turns. */
  readonly gustSquareGapMs: number;
  /** How long each takes to slide and squash against it, its fur lifting. */
  readonly gustLeanMs: number;
  /** How long it takes to spring back, whole again. */
  readonly gustLeanBackMs: number;
  /** How far its fur lifts, as a share of on end. */
  readonly gustLift: number;
  /** How long its fur takes to settle again. */
  readonly gustLiftBackMs: number;
  /** How many lines of wind a gust sends across the board. */
  readonly gustLines: number;
  /** How long after a gust sets in its lines may set out, each at a moment drawn in that time. */
  readonly gustLinesSpreadMs: number;
  /** How small a shuffled fuzzball shrinks before it moves. */
  readonly shuffleShrink: number;
  /** How long it takes to shrink. */
  readonly shuffleShrinkMs: number;
  /** How long after the shuffle starts it moves. */
  readonly shuffleMoveAfterMs: number;
  /** How long it takes to move. */
  readonly shuffleMoveMs: number;
  /** How long after the shuffle starts it grows back. */
  readonly shuffleGrowAfterMs: number;
  /** How long it takes to grow back. */
  readonly shuffleGrowMs: number;
  /** How long the shuffle takes. */
  readonly shuffleMs: number;
  /** How long after the move that clears a level its win sounds. */
  readonly winSoundAfterMs: number;
  /** How long after that move the encore starts. */
  readonly encoreAfterMs: number;
  /** How long the fur a spare move gives a fuzzball takes to grow in. */
  readonly encoreFurMs: number;
  /** How white the fuzzball glows as it does. */
  readonly encoreGlow: number;
  /** How long it glows. */
  readonly encoreGlowMs: number;
  /** How long a spare move waits after it makes its special before it sets it off. */
  readonly encoreSpareMs: number;
  /** How long after the encore the Cleared card shows. */
  readonly clearedCardAfterMs: number;
  /** How long after the card shows its first star waits before the gap to it. */
  readonly starsAfterMs: number;
  /** How far apart its stars light. */
  readonly starGapMs: number;
  /** How long after a level's last move with goals left its loss sounds. */
  readonly loseSoundAfterMs: number;
  /** How long after that move the Out of moves card shows. */
  readonly overCardAfterMs: number;
  /** How loud the note of each bunch of a wave after its first plays. */
  readonly laterBunchVolume: number;
  /** How long after a bunch's note its bubbles start. */
  readonly bubbleAfterMs: number;
  /** How loud a bubble plays. */
  readonly bubbleVolume: number;
  /** How long after a bunch's note the sound of the special it makes plays. */
  readonly madeSoundAfterMs: number;
  /** The most bubbles a wave's blasts play as they take fuzzballs. */
  readonly mostStruckBubbles: number;
  /** How many rungs those bubbles cycle through, a rung up from the wave's each, the sixth back at the wave's own. */
  readonly struckBubbleRungs: number;
  /** How loud they play. */
  readonly struckBubbleVolume: number;
  /** How loud a landing plays after no fall at all. */
  readonly landVolume: number;
  /** How much louder it plays for each square of the fall, to its own loudness. */
  readonly landVolumePerSquare: number;
  /** How loud a dasher's sound plays, but with a puffer, where it plays at its own loudness. */
  readonly dashVolume: number;
  /** How long after two frizzballs go off their crackle plays. */
  readonly twoFrizzballsCrackleAfterMs: number;
  /** How long after they go off their boom plays. */
  readonly twoFrizzballsBoomAfterMs: number;
  /** How loud their boom plays. */
  readonly twoFrizzballsBoomVolume: number;
  /** The most zaps a frizzball's static plays as it leaps. */
  readonly mostZaps: number;
  /** How long before the fuzzballs a frizzball reaches hop its crackle plays. */
  readonly crackleLeadMs: number;
  /** The least time a tuft of fluff flies for. */
  readonly tuftLifeMs: number;
  /** How much longer than that one may fly. */
  readonly tuftLifeSpreadMs: number;
}

/** The sketch's post-wave, level-end, sound-mix, and tuft-life feel numbers. */
export const AFTER_AND_AUDIO_FEEL: AfterAndAudioFeel = {
  gustSquareGapMs: 26,
  gustLeanMs: 110,
  gustLeanBackMs: 320,
  gustLift: 0.8,
  gustLiftBackMs: 300,
  gustLines: 16,
  gustLinesSpreadMs: 300,
  shuffleShrink: 0.7,
  shuffleShrinkMs: 140,
  shuffleMoveAfterMs: 60,
  shuffleMoveMs: 380,
  shuffleGrowAfterMs: 380,
  shuffleGrowMs: 260,
  shuffleMs: 700,
  winSoundAfterMs: 150,
  encoreAfterMs: 900,
  encoreFurMs: 200,
  encoreGlow: 0.8,
  encoreGlowMs: 220,
  encoreSpareMs: 230,
  clearedCardAfterMs: 200,
  starsAfterMs: 200,
  starGapMs: 340,
  loseSoundAfterMs: 100,
  overCardAfterMs: 500,
  laterBunchVolume: 0.7,
  bubbleAfterMs: 50,
  bubbleVolume: 0.8,
  madeSoundAfterMs: 60,
  mostStruckBubbles: 14,
  struckBubbleRungs: 6,
  struckBubbleVolume: 0.6,
  landVolume: 0.7,
  landVolumePerSquare: 0.06,
  dashVolume: 0.9,
  twoFrizzballsCrackleAfterMs: 200,
  twoFrizzballsBoomAfterMs: 240,
  twoFrizzballsBoomVolume: 0.7,
  mostZaps: 18,
  crackleLeadMs: 20,
  tuftLifeMs: 420,
  tuftLifeSpreadMs: 380,
};

// Visit cheer, dislike, Done, gift weaving, arrival and departure feel numbers.

/** Describes the feel of wishes cheered or minded, Done jumps, cards, gifts and visitors hopping in or off. */
export interface VisitsFeel {
  /** How long after a thing lands a wish it grants is cheered. */
  readonly cheerAfterMs: number;
  /** How long the hop a wish granted gives takes. */
  readonly hopMs: number;
  /** How high it hops. */
  readonly hopHeight: number;
  /** How long its eyes are happy. */
  readonly happyMs: number;
  /** How long its eyes cross at a thing it won't wear. */
  readonly crossMs: number;
  /** How long the shake that goes with them takes to die away. */
  readonly shakeMs: number;
  /** How long it crouches as a visit is done. */
  readonly drumRollMs: number;
  /** How long its jump takes. */
  readonly jumpMs: number;
  /** How high it jumps. */
  readonly jumpHeight: number;
  /** How long after the crouch begins the visit's card shows. */
  readonly cardAfterMs: number;
  /** How long the card takes to rise. */
  readonly cardRiseMs: number;
  /** How far apart the card's stars light. */
  readonly starEveryMs: number;
  /** How long the first of the 3 hops a visitor arrives in takes. */
  readonly hopInFirstMs: number;
  /** How long the second takes, shorter and lower. */
  readonly hopInSecondMs: number;
  /** How long the third takes, shorter and lower again. */
  readonly hopInThirdMs: number;
  /** How long the fuzzball crouches before the hop a wish granted gives. */
  readonly cheerCrouchMs: number;
  /** How far it squashes as it crouches, as a share of its height. */
  readonly cheerCrouch: number;
  /** How far it wobbles as it lands from the hop, as a share of its height. */
  readonly cheerLandSquash: number;
  /** How long it wobbles as it lands from the hop. */
  readonly cheerLandMs: number;
  /** How much longer than the feel's happy its eyes stay happy as a wish is granted. */
  readonly cheerHappyMoreMs: number;
  /** How far apart the wishes one change grants are each cheered. */
  readonly cheerGapMs: number;
  /** How long after the last of them is cheered the chord sounds, where they leave all 3 granted. */
  readonly perfectAfterMs: number;
  /** How long after a change lands a visitor minds the wish it breaks. */
  readonly mindAfterMs: number;
  /** How far the fuzzball turns each way as it shakes at a thing it won't wear, in degrees, which dies away. */
  readonly dislikeTurn: number;
  /** How long a whole swing of its shake takes. */
  readonly dislikeSwingMs: number;
  /** How far the fuzzball squashes as it crouches for Done, as a share of its height. */
  readonly crouchSquash: number;
  /** How far it trembles as it crouches, as a share of its height. */
  readonly crouchTremble: number;
  /** How long its trembling takes to turn a radian. */
  readonly crouchTrembleRadianMs: number;
  /** How far it stretches as it jumps, as a share of its height, which rises and falls back. */
  readonly jumpStretch: number;
  /** How far it squashes as it lands from its jump, as a share of its height, which a wobble eases. */
  readonly jumpLandSquash: number;
  /** How long it wobbles as it lands. */
  readonly jumpLandMs: number;
  /** The seed the fluff flung from it as it jumps is scattered from. */
  readonly doneFluffSeed: number;
  /** How far below its middle the fluff flies from. */
  readonly doneFluffY: number;
  /** How many tufts fly with no star given. */
  readonly doneFluff: number;
  /** How many more fly for each star. */
  readonly doneFluffPerStar: number;
  /** How far they fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly doneFluffSpeed: number;
  /** How long they take to fall and fade. */
  readonly doneFluffMs: number;
  /** How far up they are flung as well. */
  readonly doneFluffRise: number;
  /** How long after the first the second burst of fluff flies as it jumps. */
  readonly doneLateFluffAfterMs: number;
  /** The seed the second burst is scattered from. */
  readonly doneLateFluffSeed: number;
  /** How far below its middle the second burst flies from. */
  readonly doneLateFluffY: number;
  /** How many tufts the second burst holds with no star given. */
  readonly doneLateFluff: number;
  /** How many more it holds for each star. */
  readonly doneLateFluffPerStar: number;
  /** How far they fly out over their life, in units, which each tuft scales by a factor of its own. */
  readonly doneLateFluffSpeed: number;
  /** How long they take to fall and fade. */
  readonly doneLateFluffMs: number;
  /** How far up they are flung as well. */
  readonly doneLateFluffRise: number;
  /** How long after each star is due to light its sound plays, which lights it. */
  readonly starSoundAfterMs: number;
  /** How long after the last star is due the loom clacks, where a gift is woven. */
  readonly loomAfterMs: number;
  /** How long after the loom clacks the gift shows. */
  readonly giftAfterLoomMs: number;
  /** How long after the last star is due the fuzzball stays happy. */
  readonly doneHappyAfterStarsMs: number;
  /** How far across the first of the 3 hops a visitor arrives in carries it. */
  readonly hopInFirstFar: number;
  /** How far across the second carries it. */
  readonly hopInSecondFar: number;
  /** How far across the third carries it, to where it stands. */
  readonly hopInThirdFar: number;
  /** How high the first of the 3 hops lifts it. */
  readonly hopInFirstHigh: number;
  /** How high the second lifts it. */
  readonly hopInSecondHigh: number;
  /** How high the third lifts it. */
  readonly hopInThirdHigh: number;
  /** How far a visitor stretches as it hops in, as a share of its height. */
  readonly hopInStretch: number;
  /** How far it leans as it hops in, in degrees clockwise. */
  readonly hopInTurn: number;
  /** How far its fur trails as it hops in, in degrees. */
  readonly hopInSway: number;
  /** How far it squashes as it lands from its last hop, as a share of its height, which a wobble eases. */
  readonly hopInLandSquash: number;
  /** How long it wobbles as it lands. */
  readonly hopInLandMs: number;
  /** How long its eyes stay happy once it has landed. */
  readonly hopInHappyMs: number;
  /** How long after it lands its card starts to rise. */
  readonly cardAfterHopsMs: number;
  /** How long after the doorbell a visitor says hello. */
  readonly helloAfterMs: number;
  /** How long the fuzzball before a visitor takes to hop off. */
  readonly leaveMs: number;
  /** How many times as fast as a visitor hops in the fuzzball before it hops off, playing the hops back. */
  readonly leaveSpeed: number;
}

/** The visit feel as the design sets it. */
export const VISITS_FEEL: VisitsFeel = {
  cheerAfterMs: 200,
  hopMs: 300,
  hopHeight: 20,
  happyMs: 560,
  crossMs: 700,
  shakeMs: 360,
  drumRollMs: 300,
  jumpMs: 420,
  jumpHeight: 48,
  cardAfterMs: 900,
  cardRiseMs: 260,
  starEveryMs: 300,
  hopInFirstMs: 260,
  hopInSecondMs: 220,
  hopInThirdMs: 180,
  cheerCrouchMs: 40,
  cheerCrouch: 0.04,
  cheerLandSquash: 0.05,
  cheerLandMs: 260,
  cheerHappyMoreMs: 100,
  cheerGapMs: 240,
  perfectAfterMs: 200,
  mindAfterMs: 120,
  dislikeTurn: 7,
  dislikeSwingMs: 180,
  crouchSquash: 0.08,
  crouchTremble: 0.006,
  crouchTrembleRadianMs: 14,
  jumpStretch: 0.06,
  jumpLandSquash: 0.1,
  jumpLandMs: 320,
  doneFluffSeed: 77,
  doneFluffY: 40,
  doneFluff: 8,
  doneFluffPerStar: 5,
  doneFluffSpeed: 150,
  doneFluffMs: 900,
  doneFluffRise: 60,
  doneLateFluffAfterMs: 60,
  doneLateFluffSeed: 91,
  doneLateFluffY: 20,
  doneLateFluff: 6,
  doneLateFluffPerStar: 3,
  doneLateFluffSpeed: 110,
  doneLateFluffMs: 800,
  doneLateFluffRise: 90,
  starSoundAfterMs: 120,
  loomAfterMs: 260,
  giftAfterLoomMs: 620,
  doneHappyAfterStarsMs: 200,
  hopInFirstFar: 150,
  hopInSecondFar: 110,
  hopInThirdFar: 70,
  hopInFirstHigh: 40,
  hopInSecondHigh: 28,
  hopInThirdHigh: 16,
  hopInStretch: 0.04,
  hopInTurn: -5,
  hopInSway: 10,
  hopInLandSquash: 0.09,
  hopInLandMs: 280,
  hopInHappyMs: 400,
  cardAfterHopsMs: 200,
  helloAfterMs: 60,
  leaveMs: 440,
  leaveSpeed: 1.5,
};

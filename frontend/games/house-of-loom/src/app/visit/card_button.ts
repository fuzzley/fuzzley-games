// A button of a visit's card, whose words and action are the game's.

/** Describes a button of a visit's card: the action it hands on, its words, and whether it is the card's main one. */
export interface CardButton<A extends string> {
  /** What the card hands on as it is pressed, for the game to do. */
  readonly action: A;
  /** Its words, such as "Next request". */
  readonly words: string;
  /** Whether it is the card's main button, filled in the accent: the rest are quieter. */
  readonly main: boolean;
}

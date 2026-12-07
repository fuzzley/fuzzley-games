// A visit's result's buttons, as the design's drawCard() has them: on to
// the next visit, or staying with this one; or, where it earned no star or
// is the last, staying with it, or going to choose another.

import type { Visit } from "../../rules/visits/visit";
import { RESULT_WORDS, type ResultAction } from "../../view/words/result_words";

/** Describes a button of a visit's result card: the action it hands on, its words, and whether it is the card's main one. */
export interface ResultButton {
  /** What the card hands on as it is pressed, for the game to do. */
  readonly action: ResultAction;
  /** Its words, such as "Next request". */
  readonly words: string;
  /** Whether it is the card's main button, filled in the accent: the rest are quieter. */
  readonly main: boolean;
}

/** Returns a visit's result's buttons, in its kind's words: Next request or Next guest, the main one, and Keep dressing or Keep decorating where it earned a star and another follows it; else Keep dressing or Keep decorating, the main one, and Choose a request or Choose a guest. */
export function resultButtons(
  visit: Visit,
  stars: number,
  hasNext: boolean,
): readonly ResultButton[] {
  const words = RESULT_WORDS[visit.kind];
  return stars > 0 && hasNext
    ? [
        { action: "next", words: words.next, main: true },
        { action: "keep", words: words.keep, main: false },
      ]
    : [
        { action: "keep", words: words.keep, main: true },
        { action: "choose", words: words.choose, main: false },
      ];
}

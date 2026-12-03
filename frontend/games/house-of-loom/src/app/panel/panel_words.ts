import type { Look } from "../../rules/look/look";
import { lookWords } from "../../rules/look/look_words";
import { placeName } from "../../view/words/place_names";

/** Describes what the top panel says: where the player is, its name, the line under it, and whether it offers Dress up, Looks and Picture. */
export interface PanelWords {
  readonly place: string;
  readonly name: string;
  readonly line: string;
  readonly dressUp: boolean;
  readonly looks: boolean;
  readonly picture: boolean;
}

/** Returns what the top panel says in the dressing room: "Dressing room", "Anything goes" and the stage's line, the fuzzball's color and what it wears, with Looks and Picture. */
export function dressingPanel(look: Look): PanelWords {
  return {
    place: placeName("dressingRoom"),
    name: "Anything goes",
    line: lookWords(look),
    dressUp: false,
    looks: true,
    picture: true,
  };
}

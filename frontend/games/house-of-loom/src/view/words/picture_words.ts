// What a picture shows, in words, its alt text: the stage's line, the
// fuzzball's color and what it wears, after the room it stands in, where
// it stands small in one being decorated.

import { decorWords } from "../../rules/house/decor_words";
import { lookWords } from "../../rules/look/look_words";
import type { OnStage } from "../stage/stage_view";

/**
 * Returns what a picture of the stage at rest shows, in words: the look,
 * as "A violet fuzzball, wearing: crown.", or in a room being decorated,
 * the room and then the look, as "The parlor: striped walls, sofa. A
 * violet fuzzball."
 */
export function pictureWords(on: OnStage): string {
  const look = lookWords(on.look);
  return on.kind === "room" ? `${decorWords(on.room, on.decor)} ${look}` : look;
}

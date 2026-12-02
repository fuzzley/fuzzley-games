// The visits the design's storyboards play, written out as their files
// write them, so a moment's spec can begin or judge one before the game
// reads the files.

import type { Visit } from "../rules/visits/visit";
import { lookOf } from "./looks";

/** Request 2, Beach day, as set 1's file writes it. */
export const BEACH_DAY: Visit = {
  kind: "request",
  number: 2,
  id: "beach-day",
  name: "Beach day",
  says: "I'm off to the beach. Make me sunny, hat and all, and take me somewhere sunny too.",
  wishes: [
    {
      words: "2 sunny things",
      wish: { kind: "style", style: "sunny", count: 2 },
    },
    { words: "A hat", wish: { kind: "slot", slot: "hat" } },
    { words: "A sunny backdrop", wish: { kind: "place", style: "sunny" } },
  ],
  gift: { kind: "item", id: "swimRing", name: "Swim ring" },
  thanks: "Perfect. Liana wove you a ring too. Mine stays on.",
  arrives: lookOf({ cut: "curly", dye: "coral" }),
};

/** Request 3, Game day, as set 1's file writes it. */
export const GAME_DAY: Visit = {
  kind: "request",
  number: 3,
  id: "game-day",
  name: "Game day",
  says: "Big game today. I want to look sporty. Something for my neck, and something to ride in on.",
  wishes: [
    {
      words: "2 sporty things",
      wish: { kind: "style", style: "sporty", count: 2 },
    },
    { words: "Something for the neck", wish: { kind: "slot", slot: "neck" } },
    { words: "A seat", wish: { kind: "slot", slot: "seat" } },
  ],
  gift: { kind: "item", id: "medal", name: "Medal" },
  thanks: "We won! Well, we will. Liana wove you a medal anyway.",
  arrives: lookOf({ cut: "spiky", dye: "green" }),
};

/** Guest 1, First guest, as the guests' file writes it. */
export const FIRST_GUEST: Visit = {
  kind: "guest",
  number: 1,
  id: "first-guest",
  name: "First guest",
  says: "I'm staying the night. A bed, a rug, and a window to look out of. That's all I ask.",
  wishes: [
    { words: "A bed", wish: { ask: "thing", id: "bed" } },
    { words: "A rug", wish: { ask: "spot", spot: "rug" } },
    { words: "A window", wish: { ask: "spot", spot: "window" } },
  ],
  gift: { kind: "room", id: "flowerRug", name: "Flower rug" },
  thanks: "I slept like a ball of wool. I wove you this. Well, Liana did.",
  arrives: lookOf({ cut: "curly", dye: "teal", hat: "nightcap" }),
};

/**
 * Plays every draft request and guest and writes `results.md`: each one's
 * wishes, the fewest changes found that grant all 3, and how a random dresser
 * or decorator does. Run with
 * `node docs/archive/fuzz-dress-up/sketch/report.mjs` from the repository's
 * root.
 */

import { writeFileSync } from "node:fs";
import { tidy } from "../tidy.mjs";
import { GUESTS } from "../requests/guests.mjs";
import { REQUESTS, SETS, START } from "../requests/requests.mjs";
import { decorHave, playGuest } from "./house.mjs";
import { giftOf, wishWords } from "./rules.mjs";
import { thanksLines } from "./room/screen.mjs";
import {
  DYES,
  draftFaults,
  fewestChanges,
  randomDresser,
  wardrobeAt,
} from "./solve.mjs";

const faults = [
  ...draftFaults(),
  ...[...REQUESTS.map((one) => one.request), ...GUESTS]
    .filter((visitor) => thanksLines(visitor.thanks).length > 2)
    .map(
      (visitor) =>
        `The thanks of ${visitor.name} do not fit the 2 lines a gift has room for`,
    ),
];
if (faults.length) {
  console.error(faults.join("\n"));
  process.exit(1);
}

/**
 * Writes a share as a whole percentage.
 *
 * @param {number} share
 * @returns {string}
 */
const percent = (share) => `${Math.round(share * 100)}%`;

let out =
  "# The requests and the guests, played\n\n" +
  "Written by `sketch/report.mjs`. Do not edit by hand.\n\n" +
  `The wardrobe starts with ${START.length} things, and each request's gift adds 1, to ${START.length + REQUESTS.length}.\n` +
  "**Changes** is the fewest changes a search found from the look a fuzzball arrives in to one that grants all 3 wishes, " +
  "a change being one thing put on, taken off or dyed, or one change to the fur or the backdrop. " +
  "**Random dresser** is how often a look drawn at random from the wardrobe of the moment earns at least 1, at least 2 and all 3 stars, over 4,000 looks.\n";

let unproven = 0;
for (const set of SETS) {
  out += `\n## ${set.name}\n\n`;
  out +=
    "| # | Request | Wishes | Changes | 1 star | 2 stars | 3 stars | Gift |\n" +
    "| - | ------- | ------ | ------- | ------ | ------- | ------- | ---- |\n";
  for (const { number, set: of, request } of REQUESTS) {
    if (of !== set.id) continue;
    const wardrobe = wardrobeAt(number);
    const found = fewestChanges(request, wardrobe);
    if (!found) unproven++;
    const [one, two, three] = randomDresser(request, wardrobe);
    const wishes = request.wishes
      .map((wish) =>
        wish.kind === "secret"
          ? `${wishWords(wish, true)} (secret)`
          : wishWords(wish),
      )
      .join("; ");
    const kept = request.keeps ? ` Keeps its ${request.keeps.join(", ")}.` : "";
    out += `| ${number} | ${request.name} | ${wishes}.${kept} | ${found ? found.changes : "none found"} | ${percent(one)} | ${percent(two)} | ${percent(three)} | ${giftOf(request.gift).name} |\n`;
  }
}

const roomThings = decorHave(GUESTS.map(() => 0)).size;
out +=
  "\n## House guests\n\n" +
  `The house starts with ${roomThings} room things, and each guest's gift adds 1, to ${roomThings + GUESTS.length}. ` +
  "**Things** is the fewest things, besides walls and a floor, in a guest room a search found that grants all 3 wishes. " +
  "**Random decorator** is how often a room done at random from the things of the moment earns at least 1, at least 2 and all 3 stars, over 4,000 rooms.\n\n" +
  "| # | Guest | Wishes | Things | 1 star | 2 stars | 3 stars | Gift |\n" +
  "| - | ----- | ------ | ------ | ------ | ------- | ------- | ---- |\n";
let unpleased = 0;
for (const [index, guest] of GUESTS.entries()) {
  const { atLeast, fewest } = playGuest(index, DYES);
  if (fewest === undefined) unpleased++;
  const wishes = guest.wishes.map((wish) => wish.words).join("; ");
  out += `| ${index + 1} | ${guest.name} | ${wishes}. | ${fewest ?? "none found"} | ${atLeast.map(percent).join(" | ")} | ${giftOf(guest.gift).name} |\n`;
}

const results = new URL("results.md", import.meta.url);
writeFileSync(results, await tidy(results, out));
console.log(
  `${REQUESTS.length} requests played, ${REQUESTS.length - unproven} with all 3 wishes granted by the search. ` +
    `${GUESTS.length} guests played, ${GUESTS.length - unpleased} of them pleased in full.`,
);
if (unproven || unpleased) process.exit(1);

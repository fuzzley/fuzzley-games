/**
 * Writes the requests and the guests out as data from scratch: a JSON file
 * for each set and one for the guests, as a build would load them, the
 * wardrobe and the room things a game starts with, and `requests.md` and
 * `guests.md` with every word a fuzzball says.
 *
 * Run it as `node docs/archive/fuzz-dress-up/requests/build.mjs`.
 */

import { writeFile } from "node:fs/promises";
import { ROOM } from "../art/room.mjs";
import { GUEST_ROOM, decorHave } from "../sketch/house.mjs";
import { giftOf, wishWords } from "../sketch/rules.mjs";
import { tidy } from "../tidy.mjs";
import { GUESTS } from "./guests.mjs";
import { REQUESTS, SETS, START } from "./requests.mjs";

const HERE = new URL(".", import.meta.url);

/**
 * Writes a file here, formatted.
 *
 * @param {string} name
 * @param {string} text
 * @returns {Promise<void>}
 */
async function write(name, text) {
  const file = new URL(name, HERE);
  await writeFile(file, await tidy(file, text));
}

let words =
  "# The 36 requests\n\n" +
  "Written by `requests/build.mjs` from `requests.mjs`. Do not edit by hand.\n\n" +
  "Each request is a fuzzball, what it says as it arrives, its 3 wishes, the gift a first star brings and what it says in thanks. " +
  "A secret wish shows as **A secret wish** until it is granted, and its hint is in what the fuzzball says.\n";

for (const [index, set] of SETS.entries()) {
  const requests = REQUESTS.filter((one) => one.set === set.id);
  await write(
    `set-${index + 1}-${set.id}.json`,
    JSON.stringify({
      id: set.id,
      name: set.name,
      brings: set.brings,
      requests: requests.map(({ number, request }) => ({
        number,
        ...request,
        wishes: request.wishes.map((wish) => ({
          words: wishWords(wish, true),
          ...(wish.kind === "secret"
            ? { secret: true, hint: wish.hint, wish: wish.wish }
            : { wish }),
        })),
        gift: giftOf(request.gift),
      })),
    }),
  );
  words += `\n## Set ${index + 1}: ${set.name}\n\n${set.brings}.\n`;
  for (const { number, request } of requests) {
    const wishes = request.wishes
      .map(
        (wish) =>
          `${wishWords(wish, true)}${wish.kind === "secret" ? " (secret)" : ""}`,
      )
      .join("; ");
    words +=
      `\n### ${number}. ${request.name}\n\n` +
      `"${request.says}"\n\n` +
      `- **Wishes:** ${wishes}.\n` +
      (request.keeps
        ? `- **Keeps on:** its ${request.keeps.join(" and ")}.\n`
        : "") +
      (request.photo ? "- **Brings:** a photo to copy.\n" : "") +
      `- **Gift:** ${giftOf(request.gift).name}. "${request.thanks}"\n`;
  }
}

let stays =
  "# The 6 guests\n\n" +
  "Written by `requests/build.mjs` from `guests.mjs`. Do not edit by hand.\n\n" +
  "Each guest is a fuzzball who comes to stay, what it says as it arrives, its 3 wishes for the guest room, the room thing a first star brings and what it says in thanks. " +
  "The guest room is stripped to painted walls and floorboards for each guest.\n";
for (const [index, guest] of GUESTS.entries()) {
  stays +=
    `\n## ${index + 1}. ${guest.name}\n\n` +
    `"${guest.says}"\n\n` +
    `- **Wishes:** ${guest.wishes.map((wish) => wish.words).join("; ")}.\n` +
    `- **Gift:** ${giftOf(guest.gift).name}. "${guest.thanks}"\n`;
}
await write(
  "guests.json",
  JSON.stringify({
    room: GUEST_ROOM,
    startsAs: ROOM[GUEST_ROOM].decor,
    guests: GUESTS.map(({ wishes, gift, ...guest }, index) => ({
      number: index + 1,
      ...guest,
      wishes: wishes.map(({ kind, words, ...wish }) => ({ words, wish })),
      gift: giftOf(gift),
    })),
  }),
);
await write("guests.md", stays);
await write("requests.md", words);
await write(
  "start.json",
  JSON.stringify({
    things: START,
    roomThings: [...decorHave(GUESTS.map(() => 0))],
  }),
);
console.log(
  `Wrote ${SETS.length} sets, ${GUESTS.length} guests, requests.md, guests.md and start.json.`,
);

import { isRecord } from "@fz/core/json";
import { THING_IDS, WARDROBE } from "../src/rules/catalog/wardrobe";
import type { Tap } from "../src/rules/game/act";
import { visiting } from "../src/rules/game/act_visits";
import type { Game } from "../src/rules/game/game";
import { readSavedGame, takenUpAfresh } from "../src/rules/game/saved_game";
import {
  ALBUM_KEY,
  PROGRESS_KEY,
  SAVED_GAME_KEY,
} from "../src/rules/game/storage_keys";
import { GUEST_ROOM } from "../src/rules/house/guest_room";
import { NEW_HOUSE } from "../src/rules/house/new_house";
import { ALBUM_MOST, readAlbum } from "../src/rules/look/album";
import { ownedTiles } from "../src/rules/visits/gifts";
import { readProgress } from "../src/rules/visits/saved_progress";
import { keptGame, tapsPlayed } from "../src/testing/kept_game";
import { lookOf } from "../src/testing/looks";
import {
  ALBUM_FULL,
  AT_FRONT_DOOR,
  AT_HOUSE,
  BEACH_DAY,
  BEANIE_ON,
  DRESSED,
  IN_GUEST,
  IN_PARLOR,
  IN_REQUEST,
  loadKeptGame,
  storedGame,
} from "./stored_game.mjs";

/** Returns what storage keeps under a key, read back. */
function readBack(
  stored: Readonly<Record<string, string>>,
  key: string,
): Record<string, unknown> {
  const read: unknown = JSON.parse(stored[key] ?? "null");
  if (!isRecord(read)) throw new Error(`Storage keeps nothing under ${key}.`);
  return read;
}

/** Describes a game kept with the buttons a page presses once it has taken it up, each with the tap it plays, where it plays one. */
type Pressed = Parameters<typeof keptGame>[0] & {
  readonly presses: readonly {
    readonly button: string;
    readonly tap?: Tap;
  }[];
};

/** Every game the scripts store. */
const STORED: readonly (readonly [string, Pressed])[] = [
  ["DRESSED", DRESSED],
  ["BEACH_DAY", BEACH_DAY],
  ["IN_PARLOR", IN_PARLOR],
  ["AT_HOUSE", AT_HOUSE],
  ["IN_REQUEST", IN_REQUEST],
  ["BEANIE_ON", BEANIE_ON],
  ["AT_FRONT_DOOR", AT_FRONT_DOOR],
  ["IN_GUEST", IN_GUEST],
  ["ALBUM_FULL", ALBUM_FULL],
];

/** Returns a game kept as given, as the shell takes it up as a page loads. */
function takenUp(kept: Parameters<typeof keptGame>[0]): Game {
  const stored = storedGame(keptGame, kept);
  const progress = readProgress(readBack(stored, PROGRESS_KEY));
  return takenUpAfresh(
    readSavedGame(readBack(stored, SAVED_GAME_KEY), progress),
  );
}

/** Returns a game kept as given, taken up, with the tap each of its presses plays played on it by the rules. */
function pressed(kept: Pressed): Game {
  const taps = kept.presses.flatMap(({ tap }) =>
    tap === undefined ? [] : [tap],
  );
  return tapsPlayed(takenUp(kept), taps);
}

describe("storedGame", () => {
  it("stores the game, the progress and the album kept, each as JSON under the shell's key", () => {
    const kept = keptGame(DRESSED);

    const stored = storedGame(keptGame, DRESSED);

    expect({
      game: readBack(stored, SAVED_GAME_KEY),
      progress: readBack(stored, PROGRESS_KEY),
      album: readBack(stored, ALBUM_KEY),
      keys: Object.keys(stored),
    }).toEqual({
      game: kept.game,
      progress: kept.progress,
      album: kept.album,
      keys: [SAVED_GAME_KEY, PROGRESS_KEY, ALBUM_KEY],
    });
  });
});

describe("loadKeptGame", () => {
  it("loads the game's keptGame() through Vite", async () => {
    const keep = await loadKeptGame();

    expect(keep(DRESSED)).toEqual(keptGame(DRESSED));
  });
});

describe.each(STORED)("%s", (_, kept) => {
  it("is taken up with Liana's welcome waiting, no visit in play and no card open, as every page load takes a game up", () => {
    const { welcomed, visit, place } = takenUp(kept);

    expect({ welcomed, visit }).toEqual({ welcomed: false, visit: undefined });
    expect(["dressingRoom", "room"]).toContain(place.kind);
  });

  it("answers Liana's welcome with its first press", () => {
    const [first] = kept.presses;

    expect(first?.tap?.kind).toBe("welcome");
  });
});

describe("DRESSED", () => {
  it("dresses the fuzzball of the design's room-phone-dark mock, on the clingers' shelf, its welcome closed", () => {
    const { place, look, welcomed } = pressed(DRESSED);

    expect({ place, look, welcomed }).toEqual({
      welcomed: true,
      place: { kind: "dressingRoom", part: "clingers" },
      look: lookOf({
        cut: "tufts",
        dye: "violet",
        charge: 2,
        pattern: "tips",
        second: "gold",
        hat: "crown",
        glasses: "roundSpecs",
        neck: "bowTie",
        face: "cheeks",
        seat: "cushion",
        clingers: ["star", "heart", "bow"],
        backdrop: "party",
      }),
    });
  });

  it("leaves a few of the clingers' tiles gifts to come", () => {
    const owned = ownedTiles(takenUp(DRESSED).progress.stars);

    const locked = THING_IDS.filter(
      (id) => WARDROBE[id].slot === "clingers" && !owned.has(id),
    );

    expect(locked.length).toBeGreaterThan(0);
  });
});

describe("BEACH_DAY", () => {
  it("has request 2 in play in the dressing room, in a sun hat and shades on the beach, the hats' shelf open", () => {
    const { place, look, visit } = pressed(BEACH_DAY);

    expect({
      place,
      visit: visit?.visit,
      hat: look.hat?.id,
      glasses: look.glasses?.id,
      backdrop: look.backdrop,
    }).toEqual({
      place: { kind: "dressingRoom", part: "hat" },
      visit: "request:beach-day",
      hat: "sunHat",
      glasses: "shades",
      backdrop: "beach",
    });
  });

  it("grants all 3 of its wishes", () => {
    expect(visiting(pressed(BEACH_DAY))?.judged.granted).toEqual([
      true,
      true,
      true,
    ]);
  });
});

describe("IN_PARLOR", () => {
  it("goes into the parlor as a game finds it, the furniture's shelf open", () => {
    const { place, house } = pressed(IN_PARLOR);

    expect({ place, parlor: house.parlor }).toEqual({
      place: { kind: "room", room: "parlor", part: "big" },
      parlor: NEW_HOUSE.parlor,
    });
  });
});

describe("AT_HOUSE", () => {
  it("opens the house card over the dressing room", () => {
    expect(pressed(AT_HOUSE).place).toEqual({
      kind: "houseCard",
      over: { kind: "dressingRoom", part: "hat" },
    });
  });
});

describe("IN_REQUEST", () => {
  it("has request 21 in play in the dressing room, the hats' shelf open", () => {
    const { place, visit } = pressed(IN_REQUEST);

    expect({ place, visit: visit?.visit }).toEqual({
      place: { kind: "dressingRoom", part: "hat" },
      visit: "request:guess-what-i-like",
    });
  });
});

describe("BEANIE_ON", () => {
  it("has request 21 in play, its hat granted with a beanie and no star given yet", () => {
    const { look, visit, progress } = pressed(BEANIE_ON);

    expect({
      hat: look.hat,
      visit: visit?.visit,
      stars: progress.stars["request:guess-what-i-like"],
    }).toEqual({
      hat: { id: "beanie" },
      visit: "request:guess-what-i-like",
      stars: undefined,
    });
  });
});

describe("AT_FRONT_DOOR", () => {
  it("opens the front door's card over the dressing room", () => {
    expect(pressed(AT_FRONT_DOOR).place).toEqual({
      kind: "frontDoor",
      over: { kind: "dressingRoom", part: "hat" },
    });
  });
});

describe("IN_GUEST", () => {
  it("has guest 4 in play in the guest room, the rug's shelf open", () => {
    const { place, visit } = pressed(IN_GUEST);

    expect({ place, visit: visit?.visit }).toEqual({
      place: { kind: "room", room: GUEST_ROOM, part: "rug" },
      visit: "guest:stargazer",
    });
  });

  it("grants all 3 of its wishes, as the guest-wide-dark mock has them", () => {
    expect(visiting(pressed(IN_GUEST))?.judged.granted).toEqual([
      true,
      true,
      true,
    ]);
  });
});

describe("ALBUM_FULL", () => {
  it("keeps all the album keeps, a fuzzball wearing nothing, its fur at Frizzy as the last roll left it, on the plain backdrop in the dressing room, on the hats' shelf", () => {
    const stored = storedGame(keptGame, ALBUM_FULL);
    const { place, look } = pressed(ALBUM_FULL);

    expect({
      looks: readAlbum(readBack(stored, ALBUM_KEY)).length,
      place,
      worn: [look.hat, look.glasses, look.neck, look.face, look.seat],
      clingers: look.clingers,
      charge: look.charge,
      backdrop: look.backdrop,
    }).toEqual({
      looks: ALBUM_MOST,
      place: { kind: "dressingRoom", part: "hat" },
      worn: [undefined, undefined, undefined, undefined, undefined],
      clingers: [],
      charge: 3,
      backdrop: "plain",
    });
  });

  it("keeps looks unlike each other, as Surprise me rolled them", () => {
    const looks = readAlbum(
      readBack(storedGame(keptGame, ALBUM_FULL), ALBUM_KEY),
    );

    expect(
      new Set(looks.map((look) => JSON.stringify(look))).size,
    ).toBeGreaterThan(ALBUM_MOST / 2);
  });
});

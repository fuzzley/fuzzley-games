import { isRecord } from "@fz/core/json";
import { gameBegun } from "../rules/game/act";
import { readSavedGame, SAVED_GAME_VERSION } from "../rules/game/saved_game";
import { NEW_HOUSE } from "../rules/house/new_house";
import { ALBUM_VERSION, readAlbum } from "../rules/look/album";
import { GUESTS } from "../rules/visits/guests";
import { NO_PROGRESS } from "../rules/visits/progress";
import { REQUESTS } from "../rules/visits/requests";
import { PROGRESS_VERSION, readProgress } from "../rules/visits/saved_progress";
import { keyOf } from "../rules/visits/visit";
import { keptGame, tapsPlayed } from "./kept_game";
import { lookOf } from "./looks";

/** Returns a value as storage hands it back: written as JSON, and read. */
function asStored(value: object): Record<string, unknown> {
  const read: unknown = JSON.parse(JSON.stringify(value));
  if (!isRecord(read)) throw new Error("Storage kept no record.");
  return read;
}

describe("tapsPlayed", () => {
  it("plays each tap by the rules on the game given, in turn", () => {
    const game = { ...gameBegun(NEW_HOUSE), welcomed: true };

    const played = tapsPlayed(game, [
      { kind: "shelf", part: "glasses" },
      { kind: "thing", id: "roundSpecs" },
    ]);

    expect({ place: played.place, look: played.look }).toEqual({
      place: { kind: "dressingRoom", part: "glasses" },
      look: lookOf({ glasses: "roundSpecs" }),
    });
  });

  it("throws for a tap that changes nothing, saying which", () => {
    const game = gameBegun(NEW_HOUSE);

    expect(() =>
      tapsPlayed(game, [
        { kind: "welcome", answer: "close" },
        { kind: "welcome", answer: "close" },
      ]),
    ).toThrow('Tap 2, {"kind":"welcome","answer":"close"}, changes nothing.');
  });
});

describe("keptGame", () => {
  it("keeps a game begun, the plain fuzzball on the hats' shelf and Liana's welcome answered, as the shell reads it back", () => {
    const { game } = keptGame({ granted: 0, taps: [] });

    expect({
      version: game.version,
      game: readSavedGame(asStored(game), NO_PROGRESS),
    }).toEqual({
      version: SAVED_GAME_VERSION,
      game: { ...gameBegun(NEW_HOUSE), welcomed: true },
    });
  });

  it("keeps the progress of the requests granted, from the first, each at 3 stars, as the shell reads it back", () => {
    const { progress } = keptGame({ granted: 2, taps: [] });

    expect({
      version: progress.version,
      stars: readProgress(asStored(progress)).stars,
    }).toEqual({
      version: PROGRESS_VERSION,
      stars: { "request:first-customer": 3, "request:beach-day": 3 },
    });
  });

  it("keeps the progress of the guests granted, from the first, each at 3 stars, beside the requests', as the shell reads it back", () => {
    const { progress } = keptGame({ granted: 1, grantedGuests: 2, taps: [] });

    expect(readProgress(asStored(progress)).stars).toEqual({
      "request:first-customer": 3,
      "guest:first-guest": 3,
      "guest:tea-for-two": 3,
    });
  });

  it("keeps the looks Keep this look kept in the album, oldest first, as the shell reads it back", () => {
    const { album } = keptGame({
      granted: 0,
      taps: [
        { kind: "keep" },
        { kind: "thing", id: "beanie" },
        { kind: "keep" },
      ],
    });

    expect({
      version: album.version,
      looks: readAlbum(asStored(album)),
    }).toEqual({
      version: ALBUM_VERSION,
      looks: [lookOf({}), lookOf({ hat: "beanie" })],
    });
  });

  it("plays each tap by the rules, in the order given", () => {
    const { game } = keptGame({
      granted: 0,
      taps: [
        { kind: "shelf", part: "glasses" },
        { kind: "thing", id: "roundSpecs" },
        { kind: "swatch", dye: "pink" },
      ],
    });

    const kept = readSavedGame(asStored(game), NO_PROGRESS);
    expect({ place: kept.place, look: kept.look }).toEqual({
      place: { kind: "dressingRoom", part: "glasses" },
      look: lookOf({ glasses: { id: "roundSpecs", dye: "pink" } }),
    });
  });

  it("draws what a tap draws from the same seed, so a game kept is the same every time", () => {
    const kept = { granted: 0, taps: [{ kind: "surprise" }] } as const;

    expect(keptGame(kept)).toEqual(keptGame(kept));
  });

  it("throws for a tap the rules refuse, saying which and why", () => {
    expect(() =>
      keptGame({ granted: 0, taps: [{ kind: "thing", id: "nightcap" }] }),
    ).toThrow('Tap 1, {"kind":"thing","id":"nightcap"}, is refused: locked.');
  });

  it("throws for a tap that changes nothing, saying which", () => {
    expect(() =>
      keptGame({
        granted: 0,
        taps: [
          { kind: "shelf", part: "neck" },
          { kind: "shelf", part: "neck" },
        ],
      }),
    ).toThrow('Tap 2, {"kind":"shelf","part":"neck"}, changes nothing.');
  });

  it("grants every request the game has", () => {
    const { progress } = keptGame({ granted: REQUESTS.length, taps: [] });

    expect(Object.keys(progress.stars)).toEqual(
      REQUESTS.map(({ data }) => keyOf(data)),
    );
  });

  it("grants every guest the game has", () => {
    const { progress } = keptGame({
      granted: 0,
      grantedGuests: GUESTS.length,
      taps: [],
    });

    expect(Object.keys(progress.stars)).toEqual(
      GUESTS.map(({ data }) => keyOf(data)),
    );
  });

  it("throws for more guests granted than the game has", () => {
    const more = GUESTS.length + 1;

    expect(() =>
      keptGame({ granted: 0, grantedGuests: more, taps: [] }),
    ).toThrow(
      `The game has ${String(GUESTS.length)} guests, not ${String(more)} to grant.`,
    );
  });

  it("throws for more requests granted than the game has", () => {
    const more = REQUESTS.length + 1;

    expect(() => keptGame({ granted: more, taps: [] })).toThrow(
      `The game has ${String(REQUESTS.length)} requests, not ${String(more)} to grant.`,
    );
  });
});

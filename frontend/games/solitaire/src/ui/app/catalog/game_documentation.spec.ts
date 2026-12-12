import { describe, it, expect } from "vitest";
import {
  FAMILY_DOCUMENTATION,
  GAME_DOCUMENTATION_REGISTRY,
} from "./game_documentation_data";
import { GAME_PROFILE_REGISTRY } from "./game_profile_data";

/** The family each game is listed under, by the game's id. */
const FAMILY_OF = new Map(
  Object.entries(GAME_PROFILE_REGISTRY.games).map(([id, profile]) => [
    id,
    profile.family,
  ]),
);

describe("the rules pages", () => {
  it("show screenshots that exist", () => {
    // What `yarn capture:screenshots` writes, as the paths the public folder
    // serves.
    const images = new Set(
      Object.keys(import.meta.glob("/public/docs/screenshots/*/*.webp")).map(
        (path) => path.replace("/public/", "./"),
      ),
    );

    const missing = Object.values(GAME_DOCUMENTATION_REGISTRY)
      .flatMap((doc) => (doc.screenshot ? [doc.screenshot.url] : []))
      .filter((url) => !images.has(url));

    expect(missing).toEqual([]);
  });

  it.each(Object.entries(FAMILY_DOCUMENTATION))(
    "keeps the %s family's pages to its own games, so none is in two families",
    (family, docs) => {
      const strays = Object.keys(docs).filter(
        (id) => FAMILY_OF.get(id) !== family,
      );

      expect(strays).toEqual([]);
    },
  );
});

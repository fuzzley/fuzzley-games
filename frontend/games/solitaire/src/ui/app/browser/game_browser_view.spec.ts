import { describe, it, expect } from "vitest";
import { overviewOf, toggled } from "./game_browser_view";
import { browserItems } from "./game_browser_item";
import { GAME_CATALOG, storedValue } from "@/ui/app/catalog/game_catalog";
import { GAME_PROFILE_REGISTRY } from "@/ui/app/catalog/game_profile_data";
import { GAME_DOCUMENTATION_REGISTRY } from "@/ui/app/catalog/game_documentation_data";
import { KlondikeVariant } from "@/games/klondike/klondike_rules";

/** Every game the browser lists from the real catalog. */
const ITEMS = browserItems(GAME_CATALOG, GAME_PROFILE_REGISTRY);

/** Returns the listed item with the given name. */
function named(name: string) {
  const found = ITEMS.find((item) => item.name === name);
  if (!found) throw new Error(`No item is named ${name}.`);
  return found;
}

describe("overviewOf", () => {
  const klondike = GAME_DOCUMENTATION_REGISTRY.klondike;

  it("gives a game's goal from its rules page", () => {
    expect(overviewOf(named("Klondike"), klondike)).toBe(klondike.summary.goal);
  });

  it("gives a named variant its own explanation from its game's page", () => {
    const whitehead = storedValue(
      "klondike",
      "variant",
      KlondikeVariant.WHITEHEAD,
    );
    const explained = klondike.settingsAndVariants
      .find((option) => option.optionId === "variant")
      ?.choicesExplanation.find((choice) => choice.value === whitehead);

    expect(overviewOf(named("Whitehead"), klondike)).toBe(explained?.effect);
  });

  it("falls back to the game's tagline without its page", () => {
    const item = named("Klondike");

    expect(overviewOf(item, undefined)).toBe(item.tagline);
  });
});

describe("toggled", () => {
  it("adds a value the list lacks", () => {
    expect(toggled([1], 2)).toEqual([1, 2]);
  });

  it("removes a value the list holds", () => {
    expect(toggled([1, 2], 1)).toEqual([2]);
  });
});

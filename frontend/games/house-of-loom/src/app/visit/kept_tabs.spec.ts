import { SHELF_TABS } from "../shelves/shelf_tabs";
import { keptPart, keptTabs } from "./kept_tabs";

/** Returns the words each part of the tabs is kept with, by its id, for the parts kept. */
function keptParts(
  keeps: Parameters<typeof keptTabs>[0],
): Readonly<Record<string, string>> {
  return Object.fromEntries(
    keptTabs(keeps).flatMap((tab) =>
      tab.parts.flatMap((part) =>
        part.kept === undefined ? [] : [[part.id, part.kept] as const],
      ),
    ),
  );
}

describe("keptTabs", () => {
  it("hands back the tabs as they stand where the request keeps nothing", () => {
    expect(keptTabs([])).toBe(SHELF_TABS);
  });

  it("locks the hats' shelf where the request keeps its hat", () => {
    expect(keptParts(["hat"])).toEqual({ hat: "Hat stays as is" });
  });

  it("locks each of the fur's shelves where the request keeps its fur", () => {
    expect(keptParts(["fur"])).toEqual({
      cut: "Fur stays as is",
      dye: "Fur stays as is",
      pattern: "Fur stays as is",
      charge: "Fur stays as is",
    });
  });

  it("locks the seat's shelf alone of the scene's where the request keeps its seat", () => {
    expect(keptParts(["seat"])).toEqual({ seat: "Seat stays as is" });
  });

  it("keeps each tab's name, icon and parts in their order", () => {
    expect(
      keptTabs(["glasses"]).map(({ name, icon, parts }) => [
        name,
        icon,
        parts.map(({ id }) => id),
      ]),
    ).toEqual(
      SHELF_TABS.map(({ name, icon, parts }) => [
        name,
        icon,
        parts.map(({ id }) => id),
      ]),
    );
  });
});

describe("keptPart", () => {
  it.each([
    ["pattern", ["fur"], "fur"],
    ["hat", ["hat"], "hat"],
    ["glasses", ["hat"], undefined],
    ["clingers", ["fur", "hat"], undefined],
  ] as const)("says the %s's shelf keeps %j as %s", (part, keeps, kept) => {
    expect(keptPart(part, keeps)).toBe(kept);
  });
});

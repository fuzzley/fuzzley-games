import { isRecord, listOf } from "@fz/core/json";
import { designVisits } from "../../testing/design_files";
import {
  isLookWish,
  isRoomWish,
  isVisitWish,
  readVisitWishes,
} from "./read_wishes";

/** Returns what each wish of every visit of a list in the design's files asks, in order, each as the file writes it. */
function designWishes(list: "requests" | "guests"): readonly unknown[] {
  return designVisits(list).flatMap(
    (visit) =>
      listOf(visit["wishes"], (wish) =>
        isRecord(wish) ? wish["wish"] : null,
      ) ?? [],
  );
}

/** What every wish of the design's requests asks. */
const REQUEST_WISHES = designWishes("requests");

/** What every wish of the design's guests asks. */
const GUEST_WISHES = designWishes("guests");

describe("isLookWish", () => {
  it("reads all 108 wishes of the design's requests", () => {
    const unread = REQUEST_WISHES.filter((wish) => !isLookWish(wish));

    expect([REQUEST_WISHES.length, unread]).toEqual([108, []]);
  });

  it.each([
    { kind: "pattern" },
    { kind: "pattern", id: "tips" },
    { kind: "bare", slots: ["hat", "glasses", "neck"] },
    { kind: "both", styles: ["cozy", "starry"] },
  ])("reads %j", (wish) => {
    expect(isLookWish(wish)).toBe(true);
  });

  it.each([
    ["a kind it hasn't", { kind: "plaid" }],
    ["a kind named for what every object has", { kind: "constructor" }],
    [
      "a count that isn't a number",
      { kind: "style", style: "sunny", count: "2" },
    ],
    ["a field left out", { kind: "style", style: "sunny" }],
    [
      "a field no kind of its has",
      { kind: "slot", slot: "hat", style: "sunny" },
    ],
    ["a pattern the catalog lacks", { kind: "pattern", id: "plaid" }],
    ["a slot that holds many", { kind: "bare", slots: ["clingers"] }],
    ["3 styles at once", { kind: "both", styles: ["cozy", "starry", "fancy"] }],
    ["a charge past Frizzy", { kind: "charge", is: 4 }],
    ["a room's wish", { ask: "spot", spot: "rug" }],
    ["a list", ["slot", "hat"]],
    ["nothing", null],
  ])("refuses %s", (_, wish) => {
    expect(isLookWish(wish)).toBe(false);
  });
});

describe("isRoomWish", () => {
  it("reads all 18 wishes of the design's guests", () => {
    const unread = GUEST_WISHES.filter((wish) => !isRoomWish(wish));

    expect([GUEST_WISHES.length, unread]).toEqual([18, []]);
  });

  it.each([
    ["a thing it asks that it can't", { ask: "lamp" }],
    ["an ask named for what every object has", { ask: "toString" }],
    ["a spot a room hasn't", { ask: "spot", spot: "roof" }],
    ["one spot to match", { ask: "sameDye", spots: ["walls"] }],
    ["a field no ask of its has", { ask: "full", spot: "rug" }],
    ["a look's wish", { kind: "full" }],
    ["words", "A rug"],
  ])("refuses %s", (_, wish) => {
    expect(isRoomWish(wish)).toBe(false);
  });
});

describe("isVisitWish", () => {
  it("reads a plain wish, its words and its wish", () => {
    const wish = { words: "A hat", wish: { kind: "slot", slot: "hat" } };

    expect(isVisitWish(wish, isLookWish)).toBe(true);
  });

  it("reads a secret wish, with its hint", () => {
    const wish = {
      words: "A hat",
      secret: true,
      hint: "My head is cold.",
      wish: { kind: "slot", slot: "hat" },
    };

    expect(isVisitWish(wish, isLookWish)).toBe(true);
  });

  it.each([
    ["no words", { wish: { kind: "slot", slot: "hat" } }],
    [
      "a wish its check refuses",
      { words: "A rug", wish: { ask: "spot", spot: "rug" } },
    ],
    [
      "a secret wish with no hint",
      { words: "A hat", secret: true, wish: { kind: "slot", slot: "hat" } },
    ],
    [
      "a wish marked not secret",
      {
        words: "A hat",
        secret: false,
        hint: "",
        wish: { kind: "slot", slot: "hat" },
      },
    ],
    [
      "a hint to a wish that isn't secret",
      {
        words: "A hat",
        hint: "My head is cold.",
        wish: { kind: "slot", slot: "hat" },
      },
    ],
    ["words alone", "A hat"],
  ])("refuses %s", (_, wish) => {
    expect(isVisitWish(wish, isLookWish)).toBe(false);
  });
});

describe("readVisitWishes", () => {
  /** A visit's wish of a guest, as its JSON writes it. */
  const RUG = { words: "A rug", wish: { ask: "spot", spot: "rug" } };

  it("reads a visit's 3 wishes, in their order", () => {
    const window = { words: "A window", wish: { ask: "spot", spot: "window" } };
    const full = { words: "Something in every spot", wish: { ask: "full" } };

    expect(readVisitWishes([RUG, window, full], isRoomWish)).toStrictEqual([
      RUG,
      window,
      full,
    ]);
  });

  it.each([
    ["2 wishes", [RUG, RUG]],
    ["4 wishes", [RUG, RUG, RUG, RUG]],
    ["a wish that doesn't read", [RUG, RUG, { words: "A rug" }]],
    ["a wish alone", RUG],
  ])("reads none for %s", (_, wishes) => {
    expect(readVisitWishes(wishes, isRoomWish)).toBeNull();
  });
});

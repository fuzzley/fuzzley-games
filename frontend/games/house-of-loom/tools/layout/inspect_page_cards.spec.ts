// @vitest-environment jsdom
import {
  type Box,
  CARD,
  DOOR,
  type HouseLaid,
  OPEN_CARD,
  WELCOME,
  inspected,
  resetLayoutPage,
} from "./testing/page_layout";

afterEach(resetLayoutPage);

describe("inspectPage — house card, sheets, front door, cards and welcome", () => {
  it("finds nothing wrong with the house card open whole in the window, each tile whole on it", () => {
    expect(inspected({ card: CARD })).toEqual([]);
  });

  it("says a house card that runs out of the window", () => {
    expect(inspected({ card: { ...CARD, card: [20, 100, 350, 800] } })).toEqual(
      ["The house card, 350 by 800 CSS px at 20, 100, runs out of the window."],
    );
  });

  it.each<[string, Partial<HouseLaid>, string]>([
    [
      "off the cutaway",
      { house: [50, 220, 314, 414] },
      "The Parlor tile, 80 by 96 CSS px at 40, 400, isn't whole on the card.",
    ],
    [
      "past the part of the card shown, as where it scrolls",
      { sewn: [20, 100, 350, 500] },
      "The Kitchen tile, 80 by 96 CSS px at 130, 520, isn't whole on the card.",
    ],
  ])("says a place's tile %s, as not whole on the card", (_, laid, said) => {
    expect(inspected({ card: { ...CARD, ...laid } })).toEqual([said]);
  });

  it.each<[string, Box, string]>([
    [
      "past both sides, as a name centers its words",
      [35, 480, 90, 16],
      "The Parlor tile's name runs 90 CSS px, past its 86.",
    ],
    [
      "past its start alone",
      [30, 480, 60, 16],
      "The Parlor tile's name runs 60 CSS px, past its 86.",
    ],
  ])("says a place's name whose words run %s, as cut short", (_, run, said) => {
    const [parlor, kitchen] = CARD.places;
    if (parlor === undefined || kitchen === undefined) {
      throw new Error("The card laid out has no parlor and kitchen.");
    }

    expect(
      inspected({
        card: { ...CARD, places: [{ ...parlor, words: run }, kitchen] },
      }),
    ).toEqual([said]);
  });

  it("finds nothing wrong with a visit's sheet whole in the window", () => {
    expect(inspected({ sheet: [20, 380, 350, 440] })).toEqual([]);
  });

  it("says a visit's sheet that runs out of the window", () => {
    expect(inspected({ sheet: [20, 380, 350, 480] })).toEqual([
      "The visit's sheet, 350 by 480 CSS px at 20, 380, runs out of the window.",
    ]);
  });

  it("finds nothing wrong with the front door's card whole in the window, its tiles 25 CSS px across", () => {
    expect(inspected({ door: DOOR })).toEqual([]);
  });

  it("says the front door's card that runs out of the window", () => {
    expect(
      inspected({
        door: { ...DOOR, card: [20, 100, 350, 760] },
      }),
    ).toEqual([
      "The front door's card, 350 by 760 CSS px at 20, 100, runs out of the window.",
    ]);
  });

  it("says a visit's tile that runs past the front door's card, as where 9 don't fit across it", () => {
    expect(
      inspected({ door: { ...DOOR, visits: [[360, 220, 25, 52]] } }),
    ).toEqual([
      "The Request 1 tile, 25 by 52 CSS px at 360, 220, runs past the front door's card.",
    ]);
  });

  it.each<[string, Box]>([
    ["under 24 CSS px across", [36, 220, 23, 52]],
    ["under 44 CSS px down", [36, 220, 25, 43]],
  ])("says a visit's tile %s", (_, tile) => {
    expect(
      inspected({
        door: { ...DOOR, visits: [tile] },
      }),
    ).toEqual([
      `The Request 1 tile is ${String(tile[2])} by ${String(tile[3])} CSS px, under 24 across or 44 down.`,
    ]);
  });

  describe.each([
    ["Looks", "looks"],
    ["Your picture", "picture"],
  ] as const)("with %s open", (name, open) => {
    it("finds nothing wrong with it whole in the window, scrolling what it holds inside itself", () => {
      expect(inspected({ [open]: OPEN_CARD })).toEqual([]);
    });

    it("finds nothing wrong with it showing all it holds, scrolling or not", () => {
      expect(
        inspected({ [open]: { ...OPEN_CARD, holds: 700, scrolls: false } }),
      ).toEqual([]);
    });

    it("says it runs out of the window", () => {
      expect(
        inspected({ [open]: { ...OPEN_CARD, card: [20, 40, 350, 900] } }),
      ).toEqual([
        `${name}, 350 by 900 CSS px at 20, 40, runs out of the window.`,
      ]);
    });

    it("says it holds more than it shows without scrolling inside itself", () => {
      expect(inspected({ [open]: { ...OPEN_CARD, scrolls: false } })).toEqual([
        `${name} holds 1400 CSS px in 764, and doesn't scroll inside itself.`,
      ]);
    });
  });

  describe.each([
    ["a visit's sheet", "dialog[open] .sheet", { sheet: [20, 380, 350, 440] }],
    ["the front door's card", "app-front-door .card", { door: DOOR }],
    ["Looks", "app-looks .card", { looks: OPEN_CARD }],
    ["Your picture", "app-your-picture .card", { picture: OPEN_CARD }],
    ["Liana's welcome", "app-welcome .card", { welcome: WELCOME }],
    ["Liana", "app-welcome .liana", { welcome: WELCOME }],
  ] as const)("with %s shown", (_, selector, shown) => {
    it("finds nothing wrong with it whole in the window where it comes to rest, measured before what it plays to come into place has begun", () => {
      expect(
        inspected({ ...shown, rising: [[selector, [20, 900, 350, 400]]] }),
      ).toEqual([]);
    });

    it("finds nothing wrong with it whole in the window, playing something on and on", () => {
      expect(inspected({ ...shown, playingOn: [selector] })).toEqual([]);
    });
  });

  describe("with Liana's welcome open", () => {
    it("finds nothing wrong with it whole in the window, Liana over it, scrolling what it says inside its stitch", () => {
      expect(
        inspected({
          welcome: { ...WELCOME, sewn: { ...WELCOME.sewn, holds: 700 } },
        }),
      ).toEqual([]);
    });

    it("says it runs out of the window", () => {
      expect(
        inspected({ welcome: { ...WELCOME, card: [20, 220, 350, 640] } }),
      ).toEqual([
        "Liana's welcome, 350 by 640 CSS px at 20, 220, runs out of the window.",
      ]);
    });

    it("says Liana runs out of the window over it", () => {
      expect(
        inspected({ welcome: { ...WELCOME, liana: [121, -10, 148, 148] } }),
      ).toEqual([
        "Liana, 148 by 148 CSS px at 121, -10, runs out of the window over her welcome.",
      ]);
    });

    it("says a tap on Liana's head lands beside it, on the dialog, which closes it", () => {
      expect(inspected({ welcome: { ...WELCOME, head: "dialog" } })).toEqual([
        "A tap on Liana's head, at 195, 180, lands beside her welcome, which closes it.",
      ]);
    });

    it("says Liana takes a tap over it, which should pass through her to what scrolls under her", () => {
      expect(inspected({ welcome: { ...WELCOME, body: "liana" } })).toEqual([
        "Liana takes a tap at 195, 230, over her welcome, where what scrolls under her should.",
      ]);
    });

    it("says what it says runs taller than it shows without scrolling inside its stitch", () => {
      expect(
        inspected({
          welcome: {
            ...WELCOME,
            sewn: { ...WELCOME.sewn, holds: 700, scrolls: false },
          },
        }),
      ).toEqual([
        "Liana's welcome holds 700 CSS px in 520, and doesn't scroll inside itself.",
      ]);
    });
  });
});

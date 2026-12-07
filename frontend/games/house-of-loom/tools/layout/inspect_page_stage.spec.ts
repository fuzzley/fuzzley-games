// @vitest-environment jsdom
import { inspectPage } from "./inspect_page.mjs";
import {
  ACTING,
  type Box,
  LAID,
  type Laid,
  inspected,
  lay,
  resetLayoutPage,
  row,
} from "./testing/page_layout";

afterEach(resetLayoutPage);

describe("inspectPage — shelf, stage, panel and controls", () => {
  it("finds nothing wrong with a page laid out as the check asks", () => {
    expect(inspected({})).toEqual([]);
  });

  it("says where nothing said which shelf the page shows", () => {
    expect(inspected({ kept: null })).toEqual([
      "Nothing said which shelf the page shows.",
    ]);
  });

  it("says a shelf open other than the one the game kept", () => {
    expect(inspected({ kept: { tab: "Hats", swatches: false } })).toEqual([
      "The shelves open Clingers, where the game kept Hats.",
    ]);
  });

  it("says no swatches where the shelf the game kept shows them", () => {
    expect(inspected({ swatches: [] })).toEqual([
      "The Clingers shelf shows no swatches.",
    ]);
  });

  it("finds nothing wrong with no swatches where the shelf the game kept shows none", () => {
    expect(
      inspected({
        kept: { tab: "Hats", swatches: false },
        open: "Hats",
        swatches: [],
      }),
    ).toEqual([]);
  });

  it("says a stage's canvas that draws other than its size at the window's pixel ratio", () => {
    expect(inspected({ pixels: [732, 550] })).toEqual([
      "The stage's canvas draws 732 by 550 pixels for 366 by 275 CSS px at 1×.",
    ]);
  });

  it("says a stage run out of the window and off its canvas", () => {
    expect(inspected({ stage: [-2, 144, 335, 275] })).toEqual([
      "The stage, 335 by 275 CSS px at -2, 144, runs out of the window.",
      "The stage, 335 by 275 CSS px at -2, 144, runs off its canvas.",
    ]);
  });

  it("says a stage under 160 CSS px a side", () => {
    expect(inspected({ stage: [116, 200, 159, 159], corners: [] })).toEqual([
      "The stage is 159 by 159 CSS px, under 160 a side.",
    ]);
  });

  it.each<[string, Partial<Laid>]>([
    ["bar", { bar: [0, 400, 390, 60] }],
    ["panel", { panel: [12, 12, 366, 140] }],
    ["shelves", { shelves: [12, 410, 366, 344] }],
  ])("says a stage under the %s", (name, laid) => {
    expect(inspected(laid)).toEqual([`The stage lies under the ${name}.`]);
  });

  it("says a corner button off the stage", () => {
    expect(
      inspected({
        corners: [
          [68, 154, 44, 44],
          [300, 154, 44, 44],
          [68, 365, 44, 44],
        ],
      }),
    ).toEqual(["The Surprise me button lies off the stage."]);
  });

  it.each([
    [
      "its tooltip, where it has no words",
      '<button title="Sound"></button>',
      "Sound",
    ],
    ["its label", '<button aria-label="Close"><b>x</b></button>', "Close"],
    ["its words", "<button>Shake off</button>", "Shake off"],
  ])(
    "says a button under 44 CSS px across or down, named by %s, as a screen reader does",
    (_, button, name) => {
      expect(inspected({ buttons: [[290, 792, 44, 42]], button })).toEqual([
        `The ${name} button is 44 by 42 CSS px, under 44 across or down.`,
      ]);
    },
  );

  it("finds nothing wrong with a room's spots' buttons on the stage", () => {
    expect(
      inspected({
        spots: [
          [100, 200, 44, 44],
          [200, 300, 56, 56],
        ],
      }),
    ).toEqual([]);
  });

  it("says a spot's button off the stage", () => {
    expect(inspected({ spots: [[300, 200, 44, 44]] })).toEqual([
      'The button for "Rug" lies off the stage.',
    ]);
  });

  it("says a spot's button under 44 CSS px across or down, as it says every button", () => {
    expect(inspected({ spots: [[100, 200, 44, 43]] })).toEqual([
      "The Rug button is 44 by 43 CSS px, under 44 across or down.",
    ]);
  });

  it("says a button off the top panel, as where the panel is too small for its words", () => {
    const [looks] = ACTING.buttons;
    expect(
      inspected({
        acting: { ...ACTING, buttons: [looks, [254, 124, 108, 44]] },
      }),
    ).toEqual([
      "Picture, 108 by 44 CSS px at 254, 124, lies off the top panel.",
    ]);
  });

  it("says a place's words that run off the top panel, where they run past their own box", () => {
    const [place, name, line] = ACTING.words;
    expect(
      inspected({
        acting: {
          ...ACTING,
          words: [place, [name[0], [4, 49, 105, 28]], line],
        },
      }),
    ).toEqual([
      '"Anything goes", 134 by 28 CSS px at 4, 49, lies off the top panel.',
    ]);
  });

  it("says a place's words that run under a button on the top panel", () => {
    const [place, name, line] = ACTING.words;
    expect(
      inspected({
        acting: {
          ...ACTING,
          words: [[place[0], [28, 28, 140, 17]], name, line],
        },
      }),
    ).toEqual([
      '"Dressing room" and Looks lie over one another on the top panel.',
    ]);
  });

  it("finds nothing wrong with the stage's line past its box, which it cuts short", () => {
    const [place, name, line] = ACTING.words;
    expect(
      inspected({
        acting: {
          ...ACTING,
          words: [place, name, [line[0], [28, 85, 400, 51]]],
        },
      }),
    ).toEqual([]);
  });

  it("finds nothing wrong with Done whole on the top panel", () => {
    expect(inspected({ done: [290, 24, 76, 44] })).toEqual([]);
  });

  it("says Done off the top panel, as where a request's words push it", () => {
    expect(inspected({ done: [290, 110, 76, 44] })).toEqual([
      "Done, 76 by 44 CSS px at 290, 110, lies off the top panel.",
    ]);
  });

  it("leaves a button out of sight be, as in a closed dialog", () => {
    expect(inspected({ buttons: [[0, 0, 0, 0]] })).toEqual([]);
  });

  it("leaves a page's dot be, as the arrows either side of the dots turn the pages", () => {
    expect(inspected({ dot: [180, 740, 7, 7] })).toEqual([]);
  });

  /** Each shape of window, and the least a tile is across and down on it. */
  const LEAST_TILES: readonly [string, readonly [number, number], number][] = [
    ["the design's phone", [390, 844], 84],
    ["a desk", [1280, 800], 84],
    ["a phone 320 wide", [320, 568], 72],
    ["a phone 390 wide too short for the panel over the stage", [390, 700], 72],
    ["a phone on its side", [844, 390], 44],
  ];

  // The page is laid out for the design's phone, so in another window more
  // than its tiles may be wrong.
  it.each(LEAST_TILES)(
    "says a tile under its least on %s",
    (_, window, least) => {
      const tiles = row(1, [12, 560, least - 1, least], 0);

      expect(inspected({ window, tiles })).toContainEqual(
        `The Star tile is ${String(least - 1)} by ${String(least)} CSS px, under ${String(least)} across or down.`,
      );
    },
  );

  it.each(LEAST_TILES)(
    "finds nothing wrong with a tile of its least on %s",
    (_, window, least) => {
      const tiles = row(1, [12, 560, least, least], 0);

      expect(inspected({ window, tiles })).not.toContainEqual(
        expect.stringContaining(" tile "),
      );
    },
  );

  it("says a shelf that shows no tiles", () => {
    expect(inspected({ tiles: [] })).toEqual(["The shelf shows no tiles."]);
  });

  it("says shelves that show no tabs, and so none open", () => {
    expect(inspected({ tabs: [] })).toEqual([
      "The shelves open none, where the game kept Clingers.",
      "The shelves show no tabs.",
    ]);
  });

  it("says a tab under 52 CSS px tall", () => {
    expect(inspected({ tabs: row(7, [12, 427, 52, 50], 52) })).toEqual(
      ["Fur", "Face", "Hats", "Glasses", "Neck", "Clingers", "Scene"].map(
        (word) => `The ${word} tab is 50 CSS px tall, under 52.`,
      ),
    );
  });

  it.each<[string, Box]>([
    ["past its end, as the tab cuts it short", [16, 470, 50, 14]],
    ["past its start", [14, 470, 50, 14]],
  ])("says a tab's word that runs %s, as cut short", (_, runs) => {
    expect(inspected({ tabWords: [[[16, 470, 48, 14], runs]] })).toEqual([
      "The Fur tab's word runs 50 CSS px, past its 48.",
    ]);
  });

  it("finds nothing wrong with a tab's word that runs inside it", () => {
    expect(
      inspected({
        tabWords: [
          [
            [16, 470, 48, 14],
            [20, 470, 40, 14],
          ],
        ],
      }),
    ).toEqual([]);
  });

  it("says a swatch under 44 CSS px across or down, as it says every button", () => {
    expect(inspected({ swatches: row(1, [12, 500, 43, 44], 0) })).toEqual([
      "The Pink button is 43 by 44 CSS px, under 44 across or down.",
    ]);
  });

  it("says a fuzzball's button off the fuzzball the scene drew, past its fur by more than 15% of its width", () => {
    expect(inspected({ fur: [108, 240, 136, 130] })).toEqual([
      "The fuzzball's button, 132 by 132 CSS px at 130, 243, lies off the fuzzball, whose fur is 136 by 130 CSS px at 108, 240.",
    ]);
  });

  it("says each corner of the stage the scene drew square, where its well rounds it", () => {
    expect(inspected({ drawnRound: false })).toEqual(
      ["top left", "top right", "bottom right", "bottom left"].map(
        (corner) =>
          `The stage's ${corner} corner is drawn square, where its well rounds it 12 CSS px.`,
      ),
    );
  });

  it("says each corner of the stage the scene drew square on a canvas drawing at another pixel ratio", () => {
    expect(inspected({ pixels: [732, 550], drawnRound: false })).toEqual([
      "The stage's canvas draws 732 by 550 pixels for 366 by 275 CSS px at 1×.",
      ...["top left", "top right", "bottom right", "bottom left"].map(
        (corner) =>
          `The stage's ${corner} corner is drawn square, where its well rounds it 12 CSS px.`,
      ),
    ]);
  });

  it("says nothing of the corners of a stage run off its canvas that the scene drew round", () => {
    expect(inspected({ stage: [58, 140, 275, 275] })).toEqual([
      "The stage, 275 by 275 CSS px at 58, 140, runs off its canvas.",
    ]);
  });

  it("finds nothing wrong with a stage drawn square where its well is square", () => {
    expect(inspected({ rounding: 0, drawnRound: false })).toEqual([]);
  });

  it("says a canvas that shows nothing under the fuzzball's button", () => {
    expect(inspected({ fur: null })).toEqual([
      "The stage's canvas shows nothing under the fuzzball's button.",
    ]);
  });

  it("says a page with no stage's canvas, and checks nothing of the stage", () => {
    lay(LAID);
    document.querySelector("app-stage canvas")?.remove();

    expect(inspectPage()).toEqual(["Found no stage's canvas in app-stage."]);
  });

  it("says a page with no fuzzball's button", () => {
    lay(LAID);
    document.querySelector("app-stage .fuzzball")?.remove();

    expect(inspectPage()).toEqual(["Found no fuzzball's button."]);
  });
});

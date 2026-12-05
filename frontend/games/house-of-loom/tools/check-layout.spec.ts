// @vitest-environment jsdom
import { recordingPrinter } from "@fz/dev/script";
import {
  LAYOUT_SHAPES,
  checkLayout,
  inspectPage,
  takeUp,
} from "./check-layout.mjs";

/** A rectangle, in CSS px from the window's top left: its left, top, width and height. */
type Box = readonly [left: number, top: number, width: number, height: number];

/** A color as RGB, each from 0 to 255. */
type Color = readonly [red: number, green: number, blue: number];

/** Describes a page as the inspection reads it, each rectangle as Chrome measures it. */
interface Laid {
  /** The window, across and down, in CSS px. */
  readonly window: readonly [width: number, height: number];
  /** What the check said the page shows, before its own scripts: the shelf open and whether its swatches show. */
  readonly kept: { readonly tab: string; readonly swatches: boolean } | null;
  /** The tab whose shelf is open, by its word. */
  readonly open: string;
  /** The stage's canvas, and the pixels it draws across and down. */
  readonly canvas: Box;
  readonly pixels: readonly [width: number, height: number];
  /** The stage's well, where the scene draws the stage. */
  readonly stage: Box;
  /** How round the well is, its corners' radius in CSS px. */
  readonly rounding: number;
  /** Whether the scene drew the stage's corners round, as the well rounds them, or square. */
  readonly drawnRound: boolean;
  readonly fuzzball: Box;
  /** Where the scene drew the fur, in its one color, on the stage's backdrop; none where it drew nothing. */
  readonly fur: Box | null;
  readonly corners: readonly Box[];
  readonly bar: Box;
  readonly panel: Box;
  readonly shelves: Box;
  readonly tabs: readonly Box[];
  readonly tiles: readonly Box[];
  readonly swatches: readonly Box[];
  /** The bar's buttons, each written as `button` is. */
  readonly buttons: readonly Box[];
  readonly button: string;
  /** A dot of the shelf's pages, where they show. */
  readonly dot: Box | null;
  /** In a room, each spot's button on the stage. */
  readonly spots: readonly Box[];
  /** The word of each tab, from the first, where a spec measures it, and where its words run. */
  readonly tabWords: readonly (readonly [word: Box, runs: Box])[];
  /** The house card, where it is open. */
  readonly card: HouseLaid | null;
  /** The top panel saying the place, where no request is in play. */
  readonly acting: ActingLaid | null;
  /** Done on the top panel, where a request is in play. */
  readonly done: Box | null;
  /** A visit's sheet, where one is open. */
  readonly sheet: Box | null;
  /** The front door's card, where it is open, and its visits' tiles. */
  readonly door: { readonly card: Box; readonly visits: readonly Box[] } | null;
  /** Looks, where it is open. */
  readonly looks: CardLaid | null;
  /** Your picture, where it is open. */
  readonly picture: CardLaid | null;
  /** Liana's welcome, where it is open. */
  readonly welcome: WelcomeLaid | null;
  /** What has yet to begin what it plays to come into place, by its selector, and where it stands until then. */
  readonly rising: readonly (readonly [selector: string, from: Box])[];
  /** What plays something on and on, by its selector. */
  readonly playingOn: readonly string[];
}

/** Some words on the page, their box and where they run. */
type Words = readonly [box: Box, runs: Box];

/** Describes the top panel saying the dressing room, as the inspection reads it. */
interface ActingLaid {
  /** The place, its name and the stage's line, each with where its words run. */
  readonly words: readonly [place: Words, name: Words, line: Words];
  readonly buttons: readonly [looks: Box, picture: Box];
}

/** Describes Looks or Your picture open, as the inspection reads it: the card, how tall what it holds runs, in CSS px, and whether it scrolls inside itself. */
interface CardLaid {
  readonly card: Box;
  readonly holds: number;
  readonly scrolls: boolean;
}

/** Describes Liana's welcome open, as the inspection reads it: its card, Liana over its top edge, and inside its stitch, how tall what it says runs, in CSS px, and whether it scrolls. */
interface WelcomeLaid {
  readonly card: Box;
  readonly liana: Box;
  readonly sewn: CardLaid;
  /** What a tap on Liana's head, over the card's edge, lands on, as Chrome finds it: her, or the dialog behind her, where she lets it through. */
  readonly head: "liana" | "dialog";
  /** What a tap on her over the card lands on: what scrolls under her, or her, where she takes it. */
  readonly body: "card" | "liana";
}

/** Describes the house card open, as the inspection reads it. */
interface HouseLaid {
  readonly card: Box;
  /** The cutaway the tiles lie on. */
  readonly house: Box;
  /** The part of the card shown inside its stitch, which scrolls where the window is too short. */
  readonly sewn: Box;
  /** Each place's tile, its name, and where the name's words run. */
  readonly places: readonly {
    readonly tile: Box;
    readonly name: Box;
    readonly words: Box;
  }[];
}

/** Returns so many boxes in a row, each so far from the last and so large. */
function row(
  count: number,
  [left, top, width, height]: Box,
  step: number,
): Box[] {
  return Array.from(
    { length: count },
    (_, i) => [left + i * step, top, width, height] as const,
  );
}

/** The top panel on the design's phone: the place and its name beside Looks and Picture, and the stage's line under them. */
const ACTING: ActingLaid = {
  words: [
    [
      [28, 28, 110, 17],
      [28, 28, 90, 17],
    ],
    [
      [28, 49, 110, 28],
      [28, 49, 105, 28],
    ],
    [
      [28, 85, 334, 34],
      [28, 85, 300, 17],
    ],
  ],
  buttons: [
    [150, 28, 96, 44],
    [254, 28, 108, 44],
  ],
};

/** A page laid out as the check asks, on a phone 390 by 844 held upright: the panel over the stage, the shelves under it, the bar at the foot. */
const LAID: Laid = {
  window: [390, 844],
  kept: { tab: "Clingers", swatches: true },
  open: "Clingers",
  canvas: [12, 144, 366, 275],
  pixels: [366, 275],
  stage: [58, 144, 275, 275],
  rounding: 12,
  drawnRound: true,
  fuzzball: [130, 243, 132, 132],
  fur: [128, 240, 136, 130],
  corners: [
    [68, 154, 44, 44],
    [279, 154, 44, 44],
    [68, 365, 44, 44],
  ],
  bar: [0, 784, 390, 60],
  panel: [12, 12, 366, 124],
  shelves: [12, 427, 366, 344],
  tabs: row(7, [12, 427, 52, 52], 52),
  tiles: row(4, [12, 560, 86, 86], 93),
  swatches: row(7, [12, 500, 52, 44], 52),
  buttons: [[290, 792, 44, 44]],
  button: '<button title="Sound"></button>',
  dot: null,
  spots: [],
  tabWords: [],
  card: null,
  acting: ACTING,
  done: null,
  sheet: null,
  door: null,
  looks: null,
  picture: null,
  welcome: null,
  rising: [],
  playingOn: [],
};

/** The front door's card open, whole in the window, a row of tiles 25 CSS px across and 52 down, as 9 in a row leave on the smallest phone. */
const DOOR = {
  card: [20, 100, 350, 600],
  visits: row(9, [36, 220, 25, 52], 29),
} as const;

/** The house card open on the design's phone: whole in the window, a tile for the parlor and the kitchen whole on its cutaway, their names whole. */
const CARD: HouseLaid = {
  card: [20, 100, 350, 600],
  house: [26, 220, 338, 414],
  sewn: [20, 100, 350, 600],
  places: [
    {
      tile: [40, 400, 80, 96],
      name: [37, 480, 86, 16],
      words: [50, 480, 60, 16],
    },
    {
      tile: [130, 520, 80, 96],
      name: [127, 600, 86, 16],
      words: [135, 600, 70, 16],
    },
  ],
};

/** The words on each place's tile in the house card laid out. */
const PLACE_NAMES = ["Parlor", "Kitchen"];

/** The color the scene draws the stage's backdrop in, and the fur's, as RGB. */
const BACKDROP: Color = [27, 42, 74];
const FUR: Color = [139, 85, 210];

/** Looks open on the design's phone, whole in the window, its 24 looks kept running past it, which it scrolls inside itself. */
const OPEN_CARD: CardLaid = {
  card: [20, 40, 350, 764],
  holds: 1400,
  scrolls: true,
};

/** Liana's welcome open on the design's phone, as it comes to rest: whole in the window, Liana over its top edge, and what it says shown whole inside its stitch, which scrolls. */
const WELCOME: WelcomeLaid = {
  card: [20, 220, 350, 520],
  liana: [121, 136, 148, 148],
  sewn: { card: [20, 220, 350, 520], holds: 520, scrolls: true },
  head: "liana",
  body: "card",
};

/** Returns Looks or Your picture, open as laid out, as the page has it: a card in its host's open dialog, which scrolls what it holds where laid out to. */
function cardIn(host: string, laid: CardLaid | null): string {
  return laid === null
    ? ""
    : `<${host}><dialog open><div class="card" style="overflow-y: ${laid.scrolls ? "auto" : "visible"}"></div></dialog></${host}>`;
}

/** Has what scrolls a card, by its selector, hold so much, as Chrome measures what it holds, and show its own height of it. */
function holding(selector: string, laid: CardLaid | null): void {
  const card = document.querySelector(selector);
  if (card === null || laid === null) return;
  Object.defineProperty(card, "scrollHeight", { value: laid.holds });
  Object.defineProperty(card, "clientHeight", { value: laid.card[3] });
}

/** Has the element a selector matches stand where it rises from until its rise is finished, then where it was laid out to rest, as Chrome measures one whose rise has yet to begin. */
function rising(selector: string, from: Box): void {
  const element = document.querySelector(selector);
  if (element === null)
    throw new Error(`Nothing laid out to rise: ${selector}.`);
  const { left, top, width, height } = element.getBoundingClientRect();
  measure(element, from);
  const rise = {
    effect: { getComputedTiming: () => ({ endTime: 320 }) },
    finish: () => {
      measure(element, [left, top, width, height]);
    },
  };
  Object.defineProperty(element, "getAnimations", { value: () => [rise] });
}

/** Has the element a selector matches play something on and on, which Chrome refuses to finish. */
function playingOn(selector: string): void {
  const element = document.querySelector(selector);
  if (element === null)
    throw new Error(`Nothing laid out to play: ${selector}.`);
  const onAndOn = {
    effect: { getComputedTiming: () => ({ endTime: Infinity }) },
    finish: () => {
      throw new DOMException("It plays on and on.", "InvalidStateError");
    },
  };
  Object.defineProperty(element, "getAnimations", { value: () => [onAndOn] });
}

/** Has a tap on Liana land where laid out, on her head over the card's edge or on her over the card, as Chrome finds what lies at a point. */
function tapping(laid: WelcomeLaid | null): void {
  if (laid === null) return;
  const liana = document.querySelector("app-welcome .liana");
  const head =
    laid.head === "liana"
      ? liana
      : document.querySelector("app-welcome dialog");
  const body =
    laid.body === "liana" ? liana : document.querySelector("app-welcome .sewn");
  const [, cardTop] = laid.card;
  // jsdom finds nothing at a point: this stands in for Chrome's hit test.
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: (_: number, y: number) => (y < cardTop ? head : body),
  });
}

/** Measures an element as Chrome would. */
function measure(
  element: Element | null,
  [left, top, width, height]: Box,
): void {
  if (element === null) throw new Error("Nothing to measure.");
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue(
    new DOMRect(left, top, width, height),
  );
}

/** Returns whether a point of the window lies outside a box whose corners are rounded by a radius. */
function outsideRounded(
  x: number,
  y: number,
  [left, top, across, down]: Box,
  radius: number,
): boolean {
  const nearestX = Math.min(Math.max(x, left + radius), left + across - radius);
  const nearestY = Math.min(Math.max(y, top + radius), top + down - radius);
  return (x - nearestX) ** 2 + (y - nearestY) ** 2 > radius ** 2;
}

/** The pixels of each stage drawn, by what it was drawn from: most specs lay out the same stage, and drawing its 100,000 pixels or more again for each is slow. */
const STAGES_DRAWN = new Map<string, Uint8ClampedArray>();

/**
 * Returns the pixels the stage's canvas drew, as Chrome's does: the
 * backdrop over the stage, its corners rounded where the scene drew them
 * so, and the fur where the scene drew it, opaque, and nothing past the
 * stage.
 *
 * The array is kept for every spec that lays out the same stage: copy it
 * before anything may write to it.
 */
function stagePixels(laid: Laid): Uint8ClampedArray {
  const key = JSON.stringify([
    laid.pixels,
    laid.canvas,
    laid.stage,
    laid.rounding,
    laid.drawnRound,
    laid.fur,
  ]);
  const drawn = STAGES_DRAWN.get(key);
  if (drawn !== undefined) return drawn;
  const [width, height] = laid.pixels;
  const scale = width / laid.canvas[2];
  const data = new Uint8ClampedArray(width * height * 4);
  const rounding = laid.drawnRound ? laid.rounding : 0;
  /** Paints a box of the window, as the canvas lies in it, in a color, only inside the stage, its corners rounded where the scene drew them so. */
  const paint = (
    [left, top, across, down]: Box,
    [red, green, blue]: Color,
  ): void => {
    const x0 = Math.round((left - laid.canvas[0]) * scale);
    const y0 = Math.round((top - laid.canvas[1]) * scale);
    for (
      let y = Math.max(0, y0);
      y < Math.min(height, y0 + down * scale);
      y++
    ) {
      for (
        let x = Math.max(0, x0);
        x < Math.min(width, x0 + across * scale);
        x++
      ) {
        const atX = laid.canvas[0] + (x + 0.5) / scale;
        const atY = laid.canvas[1] + (y + 0.5) / scale;
        if (outsideRounded(atX, atY, laid.stage, rounding)) continue;
        const at = (y * width + x) * 4;
        data[at] = red;
        data[at + 1] = green;
        data[at + 2] = blue;
        data[at + 3] = 255;
      }
    }
  };
  if (laid.fur !== null) {
    paint(laid.stage, BACKDROP);
    paint(laid.fur, FUR);
  }
  STAGES_DRAWN.set(key, data);
  return data;
}

/** Has a canvas copy what the stage's canvas drew, as Chrome's does. */
function drawStage(laid: Laid): void {
  const data = stagePixels(laid);
  const context = {
    drawImage: (): void => undefined,
    getImageData: (): { data: Uint8ClampedArray } => ({ data: data.slice() }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
    // jsdom draws nothing on a canvas: this stands in for Chrome's 2D
    // context, giving a copy of the pixels the stage's canvas drew, as
    // Chrome's does, so the drawing kept for the next spec stays as drawn.
    context as unknown as CanvasRenderingContext2D,
  );
}

/** Lays a page out in the document, the window its size, and says which shelf the check kept, as the check says it before the page loads. */
function lay(laid: Laid): void {
  const [innerWidth, innerHeight] = laid.window;
  vi.stubGlobal("innerWidth", innerWidth);
  vi.stubGlobal("innerHeight", innerHeight);
  const words = ["Fur", "Face", "Hats", "Glasses", "Neck", "Clingers", "Scene"];
  document.body.innerHTML = `
    <fz-game-bar>${laid.buttons.map(() => laid.button).join("")}</fz-game-bar>
    <app-panel>
      ${
        laid.acting === null
          ? ""
          : `<div class="words acting">
              <p class="place">Dressing room</p>
              <h2 class="name">Anything goes</h2>
              <p class="line" style="overflow: hidden">A blue fuzzball.</p>
              <div class="actions">
                <button class="fz-button fz-button-secondary"><span class="label">Looks</span></button>
                <button class="fz-button fz-button-primary"><span class="label">Picture</span></button>
              </div>
            </div>`
      }
      ${laid.done === null ? "" : '<div class="side"><button class="fz-button">Done</button></div>'}
    </app-panel>
    <app-stage>
      <fz-phaser-canvas>
        <canvas width="${String(laid.pixels[0])}" height="${String(laid.pixels[1])}"></canvas>
        <div class="placeholder"><div class="well" style="border-radius: ${String(laid.rounding)}px"></div></div>
      </fz-phaser-canvas>
      <button class="fuzzball" aria-label="Fuzzball"></button>
      ${["Undo", "Surprise me", "Restart"].map((title) => `<button class="corner" title="${title}"></button>`).join("")}
      ${laid.spots.map(() => '<button class="spot" aria-label="Rug"></button>').join("")}
    </app-stage>
    <app-shelves>
      ${laid.tabs.map((_, i) => `<button class="tab" aria-selected="${String(words[i] === laid.open)}"><span class="word">${words[i] ?? ""}</span></button>`).join("")}
      ${laid.swatches.map(() => '<button class="swatch" title="Pink"></button>').join("")}
      ${laid.tiles.map(() => '<button class="tile"><span class="name">Star</span></button>').join("")}
      ${laid.dot === null ? "" : '<button class="dot" aria-label="Page 1 of 2"></button>'}
    </app-shelves>
    <app-house-card>
      ${
        laid.card === null
          ? ""
          : `<dialog open><div class="card"><div class="sewn"><div class="house">
              ${laid.card.places.map((_, i) => `<button class="place"><span class="name">${PLACE_NAMES[i] ?? ""}</span></button>`).join("")}
            </div></div></div></dialog>`
      }
    </app-house-card>
    ${laid.sheet === null ? "" : '<app-visit-result-sheet><dialog open><div class="sheet"></div></dialog></app-visit-result-sheet>'}
    ${
      laid.door === null
        ? ""
        : `<app-front-door><dialog open><div class="card">
            ${laid.door.visits.map((_, i) => `<button class="visit">Request ${String(i + 1)}</button>`).join("")}
          </div></dialog></app-front-door>`
    }
    ${cardIn("app-looks", laid.looks)}
    ${cardIn("app-your-picture", laid.picture)}
    ${
      laid.welcome === null
        ? ""
        : `<app-welcome><dialog open><div class="card">
            <span class="liana"><img alt="" /></span>
            <div class="sewn" style="overflow-y: ${laid.welcome.sewn.scrolls ? "auto" : "visible"}"></div>
          </div></dialog></app-welcome>`
    }`;
  const pairs: [string, readonly Box[]][] = [
    ["fz-game-bar button", laid.buttons],
    ["fz-game-bar", [laid.bar]],
    ["app-panel", [laid.panel]],
    ["app-stage canvas", [laid.canvas]],
    ["app-stage .well", [laid.stage]],
    ["app-stage .fuzzball", [laid.fuzzball]],
    ["app-stage .corner", laid.corners],
    ["app-shelves", [laid.shelves]],
    ["app-shelves .tab", laid.tabs],
    ["app-shelves .swatch", laid.swatches],
    ["app-shelves .tile", laid.tiles],
    ["app-shelves .dot", laid.dot === null ? [] : [laid.dot]],
    ["app-stage .spot", laid.spots],
    ["app-shelves .tab .word", laid.tabWords.map(([word]) => word)],
    ["app-house-card .card", laid.card === null ? [] : [laid.card.card]],
    ["app-house-card .house", laid.card === null ? [] : [laid.card.house]],
    ["app-house-card .sewn", laid.card === null ? [] : [laid.card.sewn]],
    ["app-house-card .place", laid.card?.places.map(({ tile }) => tile) ?? []],
    ["app-house-card .name", laid.card?.places.map(({ name }) => name) ?? []],
    [
      "app-panel .acting > :is(.place, .name, .line)",
      laid.acting?.words.map(([box]) => box) ?? [],
    ],
    ["app-panel .actions .fz-button", laid.acting?.buttons ?? []],
    ["app-panel .side .fz-button", laid.done === null ? [] : [laid.done]],
    ["dialog[open] .sheet", laid.sheet === null ? [] : [laid.sheet]],
    ["app-front-door .card", laid.door === null ? [] : [laid.door.card]],
    ["app-front-door .visit", laid.door?.visits ?? []],
    ["app-looks .card", laid.looks === null ? [] : [laid.looks.card]],
    [
      "app-your-picture .card",
      laid.picture === null ? [] : [laid.picture.card],
    ],
    ["app-welcome .card", laid.welcome === null ? [] : [laid.welcome.card]],
    ["app-welcome .liana", laid.welcome === null ? [] : [laid.welcome.liana]],
    [
      "app-welcome .sewn",
      laid.welcome === null ? [] : [laid.welcome.sewn.card],
    ],
  ];
  for (const [selector, boxes] of pairs) {
    document.querySelectorAll(selector).forEach((element, index) => {
      measure(element, boxes[index] ?? [0, 0, 0, 0]);
    });
  }
  const runs = new Map<Node, Box>();
  document.querySelectorAll("app-house-card .name").forEach((name, index) => {
    runs.set(name, laid.card?.places[index]?.words ?? [0, 0, 0, 0]);
  });
  document.querySelectorAll("app-shelves .tab .word").forEach((word, index) => {
    runs.set(word, laid.tabWords[index]?.[1] ?? [0, 0, 0, 0]);
  });
  document
    .querySelectorAll("app-panel .acting > :is(.place, .name, .line)")
    .forEach((words, index) => {
      runs.set(words, laid.acting?.words[index]?.[1] ?? [0, 0, 0, 0]);
    });
  // jsdom measures no range: this stands in for Chrome's measure of the
  // words of a name the range holds.
  Object.defineProperty(Range.prototype, "getBoundingClientRect", {
    configurable: true,
    value(this: Range): DOMRect {
      const [left, top, width, height] = runs.get(this.startContainer) ?? [
        0, 0, 0, 0,
      ];
      return new DOMRect(left, top, width, height);
    },
  });
  holding("app-looks .card", laid.looks);
  holding("app-your-picture .card", laid.picture);
  holding("app-welcome .sewn", laid.welcome?.sewn ?? null);
  // jsdom animates nothing: nothing plays but what is laid out to.
  Object.defineProperty(Element.prototype, "getAnimations", {
    configurable: true,
    value: () => [],
  });
  for (const [selector, from] of laid.rising) rising(selector, from);
  for (const selector of laid.playingOn) playingOn(selector);
  tapping(laid.welcome);
  drawStage(laid);
  Reflect.set(window, "keptShelf", laid.kept);
}

/** Returns what the inspection finds wrong with a page laid out as given. */
function inspected(laid: Partial<Laid>): string[] {
  lay({ ...LAID, ...laid });
  return inspectPage();
}

afterEach(() => {
  Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
  Reflect.deleteProperty(Element.prototype, "getAnimations");
  Reflect.deleteProperty(document, "elementFromPoint");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, "keptShelf");
  document.body.innerHTML = "";
});

describe("inspectPage", () => {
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

describe("takeUp", () => {
  /** How a canvas makes its context before `takeUp()` has it keep what it drew. */
  const getContext = Object.getOwnPropertyDescriptor(
    HTMLCanvasElement.prototype,
    "getContext",
  );

  // `takeUp()` presses on an interval, which on real timers would run on
  // after a spec, and after the file's page is gone.
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    document.body.innerHTML = "";
    if (getContext) {
      Object.defineProperty(
        HTMLCanvasElement.prototype,
        "getContext",
        getContext,
      );
    }
    localStorage.clear();
    document.documentElement.removeAttribute("data-taken");
  });

  it("keeps each entry storage keeps of the game, and says which shelf the page shows", () => {
    takeUp(
      { "house-of-loom-game": "{}", "house-of-loom-progress": "[]" },
      { tab: "Clingers", swatches: true },
    );

    expect({
      game: localStorage.getItem("house-of-loom-game"),
      progress: localStorage.getItem("house-of-loom-progress"),
      shelf: Reflect.get(window, "keptShelf") as unknown,
    }).toEqual({
      game: "{}",
      progress: "[]",
      shelf: { tab: "Clingers", swatches: true },
    });
  });

  /** Has the page show buttons by their ids, and returns the ids of those pressed, in the order pressed. */
  function pressesOf(...ids: readonly string[]): () => readonly string[] {
    const pressed: string[] = [];
    for (const id of ids) {
      document.body.insertAdjacentHTML(
        "beforeend",
        `<button id="${id}">${id}</button>`,
      );
      document.querySelector(`#${id}`)?.addEventListener("click", () => {
        pressed.push(id);
      });
    }
    return () => pressed;
  }

  /** What the specs press: Done, once the stage is drawn. */
  const DONE_ONCE_DRAWN = { button: "#done", once: "#drawn" } as const;

  /** Returns whether the page's root is marked taken. */
  const taken = (): boolean =>
    document.documentElement.hasAttribute("data-taken");

  it("presses no button given before the page shows what it waits for, and marks nothing taken", () => {
    const presses = pressesOf("done");

    takeUp({}, { tab: "Hats", swatches: false }, [DONE_ONCE_DRAWN]);
    vi.advanceTimersByTime(1000);

    expect({ pressed: presses(), taken: taken() }).toEqual({
      pressed: [],
      taken: false,
    });
  });

  it("presses the button given once, once the page shows later what it waits for, then marks the page taken", () => {
    const presses = pressesOf("done");
    takeUp({}, { tab: "Hats", swatches: false }, [DONE_ONCE_DRAWN]);
    vi.advanceTimersByTime(300);
    document.body.insertAdjacentHTML("beforeend", '<div id="drawn"></div>');

    vi.advanceTimersByTime(1000);

    expect({ pressed: presses(), taken: taken() }).toEqual({
      pressed: ["done"],
      taken: true,
    });
  });

  it("presses each button given once, in turn, where it is given nothing else to wait for", () => {
    const presses = pressesOf("done", "hat", "start");
    takeUp({}, { tab: "Hats", swatches: false }, [
      { button: "#start" },
      { button: "#hat" },
      { button: "#done" },
    ]);

    vi.advanceTimersByTime(1000);

    expect(presses()).toEqual(["start", "hat", "done"]);
  });

  it("presses the button it turns with while the button given isn't there, and the button once it is", () => {
    const presses = pressesOf("next");
    document.querySelector("#next")?.addEventListener("click", () => {
      if (presses().length === 2) {
        document.body.insertAdjacentHTML(
          "beforeend",
          '<button id="star">star</button>',
        );
        document.querySelector("#star")?.addEventListener("click", () => {
          document.body.dataset["pressed"] = "star";
        });
      }
    });
    takeUp({}, { tab: "Rug", swatches: true }, [
      { button: "#star", turn: "#next" },
    ]);

    vi.advanceTimersByTime(1000);

    expect({
      turned: presses().length,
      pressed: document.body.dataset["pressed"],
      taken: taken(),
    }).toEqual({ turned: 2, pressed: "star", taken: true });
  });

  it("waits, pressing nothing, while neither the button given nor the one it turns with is there", () => {
    const presses = pressesOf("done");
    takeUp({}, { tab: "Rug", swatches: true }, [
      { button: "#star", turn: "#next" },
      { button: "#done" },
    ]);

    vi.advanceTimersByTime(1000);

    expect({ pressed: presses(), taken: taken() }).toEqual({
      pressed: [],
      taken: false,
    });
  });

  it("marks the page taken at once where it is given no button to press", () => {
    takeUp({}, { tab: "Hats", swatches: false });

    vi.advanceTimersByTime(100);

    expect(taken()).toBe(true);
  });

  it("has a canvas drawn with WebGL keep what it drew, and leaves any other's options as they were", () => {
    const asked = vi
      .spyOn(HTMLCanvasElement.prototype, "getContext")
      .mockReturnValue(null);
    takeUp({}, { tab: "Hats", swatches: false });
    const canvas = document.createElement("canvas");

    canvas.getContext("webgl2", { antialias: true });
    canvas.getContext("webgl");
    canvas.getContext("2d", { alpha: false });

    expect(asked.mock.calls).toEqual([
      ["webgl2", { antialias: true, preserveDrawingBuffer: true }],
      ["webgl", { preserveDrawingBuffer: true }],
      ["2d", { alpha: false }],
    ]);
  });
});

describe("LAYOUT_SHAPES", () => {
  it("are the shapes the shelves were laid out for, each at twice the pixels", () => {
    expect(
      LAYOUT_SHAPES.map(
        ({ viewport: { width, height, deviceScaleFactor } }) =>
          `${String(width)} by ${String(height)} at ${String(deviceScaleFactor)}×`,
      ),
    ).toEqual([
      "1280 by 800 at 2×",
      "390 by 844 at 2×",
      "844 by 390 at 2×",
      "375 by 553 at 2×",
      "568 by 320 at 2×",
      "320 by 480 at 2×",
      "320 by 568 at 2×",
      "360 by 640 at 2×",
      "375 by 667 at 2×",
      "412 by 915 at 2×",
      "667 by 375 at 2×",
    ]);
  });
});

describe("checkLayout", () => {
  it("prints the usage asked for, naming the game, and exits with 0", async () => {
    const printer = recordingPrinter();

    const code = await checkLayout(["--help"], printer);

    expect({ code, out: printer.out, err: printer.err }).toEqual({
      code: 0,
      out: [
        expect.stringMatching(
          /^Usage: yarn check:layout[^]*Checks Liana's House of Loom's layout/,
        ) as unknown,
      ],
      err: [],
    });
  });

  it("prints what is wrong with a command line and the usage as an error, and exits with 2, before Chrome starts", async () => {
    const printer = recordingPrinter();

    const code = await checkLayout(["--pages", "0"], printer);

    expect({ code, out: printer.out, err: printer.err }).toEqual({
      code: 2,
      out: [],
      err: [
        expect.stringMatching(
          /^--pages takes a whole number from 1, not "0"\.\n\nUsage: yarn check:layout/,
        ) as unknown,
      ],
    });
  });
});

// DOM layout harness for jsdom specs of `inspectPage()`: builds a fake page
// matching Chrome's layout geometry, animations, range measurements, and hit
// tests so `inspectPage()` can be exercised without launching Chrome.

import { inspectPage } from "../inspect_page.mjs";
import { type Box, drawStage } from "./stage_pixels";

export type { Box } from "./stage_pixels";

/** Some words on the page, their box and where they run. */
export type Words = readonly [box: Box, runs: Box];

/** Describes the top panel saying the dressing room, as the inspection reads it. */
export interface ActingLaid {
  /** The place, its name and the stage's line, each with where its words run. */
  readonly words: readonly [place: Words, name: Words, line: Words];
  readonly buttons: readonly [looks: Box, picture: Box];
}

/** Describes Looks or Your picture open, as the inspection reads it: the card, how tall what it holds runs, in CSS px, and whether it scrolls inside itself. */
export interface CardLaid {
  readonly card: Box;
  readonly holds: number;
  readonly scrolls: boolean;
}

/** Describes Liana's welcome open, as the inspection reads it: its card, Liana over its top edge, and inside its stitch, how tall what it says runs, in CSS px, and whether it scrolls. */
export interface WelcomeLaid {
  readonly card: Box;
  readonly liana: Box;
  readonly sewn: CardLaid;
  /** What a tap on Liana's head, over the card's edge, lands on, as Chrome finds it: her, or the dialog behind her, where she lets it through. */
  readonly head: "liana" | "dialog";
  /** What a tap on her over the card lands on: what scrolls under her, or her, where she takes it. */
  readonly body: "card" | "liana";
}

/** Describes the house card open, as the inspection reads it. */
export interface HouseLaid {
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

/** Describes a page as the inspection reads it, each rectangle as Chrome measures it. */
export interface Laid {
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

/** Returns so many boxes in a row, each so far from the last and so large. */
export function row(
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
export const ACTING: ActingLaid = {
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
export const LAID: Laid = {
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
export const DOOR = {
  card: [20, 100, 350, 600],
  visits: row(9, [36, 220, 25, 52], 29),
} as const;

/** The house card open on the design's phone: whole in the window, a tile for the parlor and the kitchen whole on its cutaway, their names whole. */
export const CARD: HouseLaid = {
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

/** Looks open on the design's phone, whole in the window, its 24 looks kept running past it, which it scrolls inside itself. */
export const OPEN_CARD: CardLaid = {
  card: [20, 40, 350, 764],
  holds: 1400,
  scrolls: true,
};

/** Liana's welcome open on the design's phone, as it comes to rest: whole in the window, Liana over its top edge, and what it says shown whole inside its stitch, which scrolls. */
export const WELCOME: WelcomeLaid = {
  card: [20, 220, 350, 520],
  liana: [121, 136, 148, 148],
  sewn: { card: [20, 220, 350, 520], holds: 520, scrolls: true },
  head: "liana",
  body: "card",
};

/** The words on each place's tile in the house card laid out. */
const PLACE_NAMES = ["Parlor", "Kitchen"];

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

/** Lays a page out in the document, the window its size, and says which shelf the check kept, as the check says it before the page loads. */
export function lay(laid: Laid): void {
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
export function inspected(laid: Partial<Laid>): string[] {
  lay({ ...LAID, ...laid });
  return inspectPage();
}

/** Cleans up every global, DOM patch, and spy set up by `lay()`. */
export function resetLayoutPage(): void {
  Reflect.deleteProperty(Range.prototype, "getBoundingClientRect");
  Reflect.deleteProperty(Element.prototype, "getAnimations");
  Reflect.deleteProperty(document, "elementFromPoint");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(window, "keptShelf");
  document.body.innerHTML = "";
}

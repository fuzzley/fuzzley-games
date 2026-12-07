// Browser-evaluated layout inspection function. Runs inside headless Chrome
// via `page.evaluateWith()`, so every helper MUST remain nested inside
// `inspectPage()` with zero external imports or module-scope references.

/**
 * Returns what is wrong with the page beside what `@fz/dev/layout` checks of
 * every game: the shelf open not the one the game kept, or no swatches where
 * it shows them; the stage's canvas not drawn at the window's pixel ratio;
 * the stage out of the window or off the canvas, under 160 CSS px a side, or
 * over the bar, the panel or the shelves; a corner button or a spot's off
 * it; the house card, where it is open, out of the window, a place's tile
 * not whole on it or its name cut short; a place's words or a button on the
 * top panel off it, or over one another; Done off the top panel; a visit's
 * sheet out of the window; the front door's card out of the window, or a
 * visit's tile on it past it either side, or under 24 CSS px across or 44
 * down; Looks or Your picture, where one is open, out of the window, or
 * holding more than it shows without scrolling; Liana's welcome, where it is
 * open, or Liana over it, out of the window, a tap on her head falling
 * through to the dialog, or one on her over the card taken, or what it says
 * running taller than it shows without scrolling; a button shown under 44
 * CSS px across or down, a swatch and a spot's among them, but a page's dot
 * and a visit's tile; a tile under the least the window's shape asks; a tab
 * under 52 CSS px tall or its word cut short; a corner of the stage the
 * scene drew square; and the fuzzball's button off the fuzzball the scene
 * drew. It runs in the page, so it uses nothing from this module.
 *
 * @returns {string[]}
 */
export function inspectPage() {
  /** @type {string[]} */
  const problems = [];
  const leastButton = 44;
  const leastStage = 160;
  const leastTab = 52;
  // The plan's tile: 84 on the design's phone, 390 wide and tall enough for
  // the panel over the stage, and on a desk; 72 on a phone held upright
  // shorter or narrower than that, as on one 320 wide; and a finger's 44 on
  // a phone on its side, whose tiles shrink with its height.
  const onItsSide = innerWidth > innerHeight && innerHeight < 720;
  const designs = innerWidth >= 390 && innerHeight >= 720;
  const leastTile = onItsSide ? leastButton : designs ? 84 : 72;
  // How far the fur under the fuzzball's button may run from its edges, as
  // a share of its width: the fuzzball breathes, and its fluff and a seat
  // move it a little in its box.
  const furSlack = 0.15;

  /**
   * Returns whether a rectangle lies inside another, to half a pixel.
   *
   * @param {DOMRect} inner
   * @param {DOMRect} outer
   * @returns {boolean}
   */
  const inside = (inner, outer) =>
    inner.left >= outer.left - 0.5 &&
    inner.top >= outer.top - 0.5 &&
    inner.right <= outer.right + 0.5 &&
    inner.bottom <= outer.bottom + 0.5;

  /**
   * Returns whether two rectangles share more than half a pixel's width.
   *
   * @param {DOMRect} a
   * @param {DOMRect} b
   * @returns {boolean}
   */
  const overlaps = (a, b) =>
    a.left < b.right - 0.5 &&
    b.left < a.right - 0.5 &&
    a.top < b.bottom - 0.5 &&
    b.top < a.bottom - 0.5;

  /**
   * Returns the window's bounding rectangle.
   *
   * @returns {DOMRect}
   */
  const windowRect = () => new DOMRect(0, 0, innerWidth, innerHeight);

  /**
   * Returns where an element's words run and where it lies, where they run
   * past it either side by more than half a pixel, or null.
   *
   * The words are measured themselves, as an element's scroll width leaves
   * out what runs past its start, as where it centers them.
   *
   * @param {Element} element
   * @returns {{ run: DOMRect, box: DOMRect } | null}
   */
  const runPast = (element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const run = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();
    return run.left < box.left - 0.5 || run.right > box.right + 0.5
      ? { run, box }
      : null;
  };

  /**
   * Returns where an element's words show: its box, widened to where they
   * run past it either side, unless it clips them.
   *
   * @param {Element} element
   * @returns {DOMRect}
   */
  const wordsAt = (element) => {
    const box = element.getBoundingClientRect();
    if (getComputedStyle(element).overflowX !== "visible") return box;
    const range = document.createRange();
    range.selectNodeContents(element);
    const run = range.getBoundingClientRect();
    const left = Math.min(box.left, run.left);
    const right = Math.max(box.right, run.right);
    return new DOMRect(left, box.top, right - left, box.height);
  };

  /**
   * Returns a rectangle as the problems say it.
   *
   * @param {{ left: number, top: number, width: number, height: number }} at
   * @returns {string}
   */
  const said = ({ left, top, width, height }) =>
    `${width} by ${height} CSS px at ${left}, ${top}`;

  /**
   * Returns a button's name, as a screen reader says it: its label, its
   * words, its tooltip.
   *
   * @param {Element} button
   * @returns {string}
   */
  const nameOf = (button) =>
    button.getAttribute("aria-label") ??
    (button.textContent.trim() || (button.getAttribute("title") ?? ""));

  /**
   * Returns the buttons a selector matches that the page shows, out of
   * sight as in a closed dialog taking no room, each with where it lies.
   *
   * @param {string} selector
   * @returns {[Element, DOMRect][]}
   */
  const shown = (selector) =>
    [...document.querySelectorAll(selector)]
      .map(
        (element) =>
          /** @type {[Element, DOMRect]} */ ([
            element,
            element.getBoundingClientRect(),
          ]),
      )
      .filter(([, at]) => at.width > 0 && at.height > 0);

  /**
   * Returns what a selector matches that the page shows, each with where it
   * lies once what it plays to come into place, such as a card's rise as it
   * opens, has finished.
   *
   * It finishes what plays even with Less motion on, as a Chrome drawing
   * slowly may not have begun it. Anything it plays on and on is left
   * playing: a browser refuses to finish it, which would stop the check.
   *
   * @param {string} selector
   * @returns {[Element, DOMRect][]}
   */
  const atRest = (selector) => {
    for (const element of document.querySelectorAll(selector)) {
      for (const playing of element.getAnimations()) {
        if (playing.effect?.getComputedTiming().endTime !== Infinity) {
          playing.finish();
        }
      }
    }
    return shown(selector);
  };

  /** Checks the shelf open is the one the game kept, and its swatches show where it shows them. */
  const checkShelf = () => {
    /** @type {unknown} */
    const kept = Reflect.get(window, "keptShelf");
    if (
      typeof kept !== "object" ||
      kept === null ||
      typeof Reflect.get(kept, "tab") !== "string"
    ) {
      problems.push("Nothing said which shelf the page shows.");
      return;
    }
    const tab = String(Reflect.get(kept, "tab"));
    const open = document
      .querySelector('app-shelves .tab[aria-selected="true"]')
      ?.textContent.trim();
    if (open !== tab) {
      problems.push(
        `The shelves open ${open ?? "none"}, where the game kept ${tab}.`,
      );
    }
    if (
      Reflect.get(kept, "swatches") === true &&
      shown("app-shelves .swatch").length === 0
    ) {
      problems.push(`The ${tab} shelf shows no swatches.`);
    }
  };

  /**
   * Checks the stage, where the well its placeholder lays out lies, which
   * the scene draws over: its canvas drawn at the window's pixel ratio, the
   * stage whole on the canvas and in the window, at least `leastStage` CSS
   * px a side, and clear of the bar, the panel and the shelves; its corner
   * buttons on it; and in a room each spot's button on it too, a finger's
   * size as every button is.
   *
   * @param {Element} well
   * @param {HTMLCanvasElement} canvas
   * @returns {{ stage: DOMRect, drawn: DOMRect }} Where the stage and its
   *   canvas lie.
   */
  const checkStage = (well, canvas) => {
    const stage = well.getBoundingClientRect();
    const drawn = canvas.getBoundingClientRect();
    if (
      Math.abs(canvas.width - drawn.width * devicePixelRatio) > 1 ||
      Math.abs(canvas.height - drawn.height * devicePixelRatio) > 1
    ) {
      problems.push(
        `The stage's canvas draws ${canvas.width} by ${canvas.height} pixels for ${drawn.width} by ${drawn.height} CSS px at ${devicePixelRatio}×.`,
      );
    }
    if (!inside(stage, windowRect())) {
      problems.push(`The stage, ${said(stage)}, runs out of the window.`);
    }
    if (!inside(stage, drawn)) {
      problems.push(`The stage, ${said(stage)}, runs off its canvas.`);
    }
    if (stage.width < leastStage - 0.5 || stage.height < leastStage - 0.5) {
      problems.push(
        `The stage is ${stage.width} by ${stage.height} CSS px, under ${leastStage} a side.`,
      );
    }
    /** @type {[name: string, selector: string][]} */
    const others = [
      ["bar", "fz-game-bar"],
      ["panel", "app-panel"],
      ["shelves", "app-shelves"],
    ];
    for (const [name, selector] of others) {
      const other = document.querySelector(selector)?.getBoundingClientRect();
      if (other && overlaps(stage, other)) {
        problems.push(`The stage lies under the ${name}.`);
      }
    }
    for (const [corner, at] of shown("app-stage .corner")) {
      if (!inside(at, stage)) {
        problems.push(`The ${nameOf(corner)} button lies off the stage.`);
      }
    }
    for (const [spot, at] of shown("app-stage .spot")) {
      if (!inside(at, stage)) {
        problems.push(`The button for "${nameOf(spot)}" lies off the stage.`);
      }
    }
    return { stage, drawn };
  };

  /**
   * Checks the house card, where it is open: whole in the window, and each
   * place's tile whole on the cutaway and in the part of the card shown, and
   * so in the window too, its name's words not past it either side.
   */
  const checkHouseCard = () => {
    const card = document.querySelector("app-house-card dialog[open] .card");
    if (!card) return;
    const cardAt = card.getBoundingClientRect();
    if (!inside(cardAt, windowRect())) {
      problems.push(`The house card, ${said(cardAt)}, runs out of the window.`);
    }
    const house = card.querySelector(".house")?.getBoundingClientRect();
    const sewn = card.querySelector(".sewn")?.getBoundingClientRect();
    for (const place of card.querySelectorAll(".place")) {
      const at = place.getBoundingClientRect();
      const name = place.querySelector(".name");
      const words = name?.textContent.trim() ?? "";
      if ((house && !inside(at, house)) || (sewn && !inside(at, sewn))) {
        problems.push(
          `The ${words} tile, ${said(at)}, isn't whole on the card.`,
        );
      }
      const past = name && runPast(name);
      if (past) {
        problems.push(
          `The ${words} tile's name runs ${past.run.width} CSS px, past its ${past.box.width}.`,
        );
      }
    }
  };

  /**
   * Checks the top panel: Done, with a visit in play, whole on it, as the
   * panel may scroll a request's words inside itself, never push Done off;
   * and a place's words, where they run, and its buttons, each whole on it
   * and none over another.
   */
  const checkPanel = () => {
    const panel = document.querySelector("app-panel")?.getBoundingClientRect();
    for (const [done, at] of shown("app-panel .side .fz-button")) {
      if (panel && !inside(at, panel)) {
        problems.push(`${nameOf(done)}, ${said(at)}, lies off the top panel.`);
      }
    }
    const acting = [
      ...shown("app-panel .acting > :is(.place, .name, .line)").map(
        ([words]) =>
          /** @type {[string, DOMRect]} */ ([
            `"${words.textContent.trim()}"`,
            wordsAt(words),
          ]),
      ),
      ...shown("app-panel .acting .actions .fz-button").map(
        ([button, at]) =>
          /** @type {[string, DOMRect]} */ ([nameOf(button), at]),
      ),
    ];
    acting.forEach(([name, at], index) => {
      if (panel && !inside(at, panel)) {
        problems.push(`${name}, ${said(at)}, lies off the top panel.`);
      }
      for (const [other, otherAt] of acting.slice(index + 1)) {
        if (overlaps(at, otherAt)) {
          problems.push(
            `${name} and ${other} lie over one another on the top panel.`,
          );
        }
      }
    });
  };

  /**
   * Checks a visit's sheet, where one is open, the one it arrives with or the
   * one its Done brings: whole in the window, which it may scroll inside.
   */
  const checkVisitSheets = () => {
    for (const [, at] of atRest("dialog[open] .sheet")) {
      if (!inside(at, windowRect())) {
        problems.push(
          `The visit's sheet, ${said(at)}, runs out of the window.`,
        );
      }
    }
  };

  /**
   * Checks the front door's card, where it is open: whole in the window,
   * which it scrolls inside, never the page; and each visit's tile, 9 in a
   * row as the design's mock lays them, whole across the card, a finger's
   * tap tall and the least WCAG asks across.
   */
  const checkFrontDoor = () => {
    const leastVisitAcross = 24;
    const [door] = atRest("app-front-door dialog[open] .card");
    if (!door) return;
    const [, doorAt] = door;
    if (!inside(doorAt, windowRect())) {
      problems.push(
        `The front door's card, ${said(doorAt)}, runs out of the window.`,
      );
    }
    for (const [visit, at] of shown("app-front-door dialog[open] .visit")) {
      if (at.left < doorAt.left - 0.5 || at.right > doorAt.right + 0.5) {
        problems.push(
          `The ${nameOf(visit)} tile, ${said(at)}, runs past the front door's card.`,
        );
      }
      if (at.width < leastVisitAcross - 0.5 || at.height < leastButton - 0.5) {
        problems.push(
          `The ${nameOf(visit)} tile is ${at.width} by ${at.height} CSS px, under ${leastVisitAcross} across or ${leastButton} down.`,
        );
      }
    }
  };

  /**
   * Checks Looks and Your picture, where one is open: whole in the window,
   * and where what it holds runs taller than it stands, scrolling inside
   * itself, never the page.
   */
  const checkScrollCards = () => {
    /** @type {[name: string, selector: string][]} */
    const cards = [
      ["Looks", "app-looks dialog[open] .card"],
      ["Your picture", "app-your-picture dialog[open] .card"],
    ];
    for (const [name, selector] of cards) {
      for (const [card, at] of atRest(selector)) {
        if (!inside(at, windowRect())) {
          problems.push(`${name}, ${said(at)}, runs out of the window.`);
        }
        const { overflowY } = getComputedStyle(card);
        if (
          card.scrollHeight > card.clientHeight &&
          overflowY !== "auto" &&
          overflowY !== "scroll"
        ) {
          problems.push(
            `${name} holds ${card.scrollHeight} CSS px in ${card.clientHeight}, and doesn't scroll inside itself.`,
          );
        }
      }
    }
  };

  /**
   * Checks Liana's welcome, where it is open: its card whole in the window,
   * and Liana over its top edge, taking a tap on her head and letting one
   * over the card through, and what it says scrolling inside its stitch
   * where it runs taller, never the page.
   */
  const checkWelcome = () => {
    const [welcome] = atRest("app-welcome dialog[open] .card");
    if (!welcome) return;
    const [card, at] = welcome;
    if (!inside(at, windowRect())) {
      problems.push(`Liana's welcome, ${said(at)}, runs out of the window.`);
    }
    for (const [liana, lianaAt] of atRest("app-welcome dialog[open] .liana")) {
      if (!inside(lianaAt, windowRect())) {
        problems.push(
          `Liana, ${said(lianaAt)}, runs out of the window over her welcome.`,
        );
      }
      // A tap on her head, over the card's top edge, lands on her, not on
      // the dialog beside the card, which a tap closes.
      const x = Math.round(lianaAt.left + lianaAt.width / 2);
      const y = Math.round(lianaAt.top + lianaAt.height * 0.3);
      const tapped = document.elementFromPoint(x, y);
      if (tapped === null || !liana.contains(tapped)) {
        problems.push(
          `A tap on Liana's head, at ${x}, ${y}, lands beside her welcome, which closes it.`,
        );
      }
      // One on her over the card passes through her to what scrolls under
      // her there.
      const overCard = Math.round(at.top + 10);
      const under = document.elementFromPoint(x, overCard);
      if (under !== null && liana.contains(under)) {
        problems.push(
          `Liana takes a tap at ${x}, ${overCard}, over her welcome, where what scrolls under her should.`,
        );
      }
    }
    const sewn = card.querySelector(".sewn");
    const { overflowY } = sewn ? getComputedStyle(sewn) : { overflowY: "" };
    if (
      sewn &&
      sewn.scrollHeight > sewn.clientHeight &&
      overflowY !== "auto" &&
      overflowY !== "scroll"
    ) {
      problems.push(
        `Liana's welcome holds ${sewn.scrollHeight} CSS px in ${sewn.clientHeight}, and doesn't scroll inside itself.`,
      );
    }
  };

  /**
   * Checks a finger's sizes: every button, a swatch among them, but a page's
   * dots, as the arrows either side of them turn the pages, and the front
   * door's tiles, checked with their card; the tiles; and the tabs, a tab's
   * word not cut short.
   */
  const checkControls = () => {
    for (const [button, at] of shown(
      "button:not(.dot):not(app-front-door .visit)",
    )) {
      if (at.width < leastButton - 0.5 || at.height < leastButton - 0.5) {
        problems.push(
          `The ${nameOf(button)} button is ${at.width} by ${at.height} CSS px, under ${leastButton} across or down.`,
        );
      }
    }
    const tiles = shown("app-shelves .tile");
    if (tiles.length === 0) problems.push("The shelf shows no tiles.");
    for (const [tile, at] of tiles) {
      if (at.width < leastTile - 0.5 || at.height < leastTile - 0.5) {
        problems.push(
          `The ${nameOf(tile)} tile is ${at.width} by ${at.height} CSS px, under ${leastTile} across or down.`,
        );
      }
    }
    const tabs = shown("app-shelves .tab");
    if (tabs.length === 0) problems.push("The shelves show no tabs.");
    for (const [tab, at] of tabs) {
      if (at.height < leastTab - 0.5) {
        problems.push(
          `The ${nameOf(tab)} tab is ${at.height} CSS px tall, under ${leastTab}.`,
        );
      }
      const word = tab.querySelector(".word");
      const past = word && runPast(word);
      if (past) {
        problems.push(
          `The ${nameOf(tab)} tab's word runs ${past.run.width} CSS px, past its ${past.box.width}.`,
        );
      }
    }
  };

  /**
   * Returns what the scene drew, copied off the stage's canvas, with its
   * pixels and the canvas's pixels to a CSS px.
   *
   * The canvas keeps what it drew past the frame only as the page was set up
   * to, by `takeUp()`.
   *
   * @param {HTMLCanvasElement} canvas
   * @param {DOMRect} drawn
   * @returns {{ copy: HTMLCanvasElement, pixels: Uint8ClampedArray | undefined, scale: number }}
   */
  const readCanvasPixels = (canvas, drawn) => {
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    const context = copy.getContext("2d");
    context?.drawImage(canvas, 0, 0);
    const pixels = context?.getImageData(0, 0, copy.width, copy.height).data;
    const scale = canvas.width / drawn.width;
    return { copy, pixels, scale };
  };

  /**
   * Checks the stage's corners are drawn round, as its well rounds them: a
   * sixth of the way along the radius in from each corner lies past the
   * curve, where the canvas shows the page through it, and a stage drawn
   * square its backdrop.
   *
   * A corner off the canvas, which `checkStage()` says, isn't looked at.
   *
   * @param {Element} well
   * @param {DOMRect} stage
   * @param {DOMRect} drawn
   * @param {HTMLCanvasElement} copy
   * @param {Uint8ClampedArray | undefined} pixels
   * @param {number} scale
   */
  const checkStageCorners = (well, stage, drawn, copy, pixels, scale) => {
    const radius = parseFloat(getComputedStyle(well).borderTopLeftRadius) || 0;
    const inset = radius / 6;
    /** @type {readonly (readonly [name: string, x: number, y: number])[]} */
    const stageCorners = [
      ["top left", stage.left + inset, stage.top + inset],
      ["top right", stage.right - inset, stage.top + inset],
      ["bottom right", stage.right - inset, stage.bottom - inset],
      ["bottom left", stage.left + inset, stage.bottom - inset],
    ];
    if (radius <= 0 || !pixels) return;
    for (const [name, x, y] of stageCorners) {
      const pixelX = Math.floor((x - drawn.left) * scale);
      const pixelY = Math.floor((y - drawn.top) * scale);
      const onCanvas =
        pixelX >= 0 &&
        pixelX < copy.width &&
        pixelY >= 0 &&
        pixelY < copy.height;
      if (onCanvas && pixels[(pixelY * copy.width + pixelX) * 4 + 3] !== 0) {
        problems.push(
          `The stage's ${name} corner is drawn square, where its well rounds it ${radius} CSS px.`,
        );
      }
    }
  };

  /**
   * Checks the fuzzball's button lies over the fuzzball the scene drew: the
   * color most of the button's middle shows is the fur's, and the pixels of
   * that color on the canvas reach the button's edges and no further, to
   * within `furSlack` of its width.
   *
   * @param {DOMRect} drawn
   * @param {HTMLCanvasElement} copy
   * @param {Uint8ClampedArray | undefined} pixels
   * @param {number} scale
   */
  const checkFuzzballButton = (drawn, copy, pixels, scale) => {
    const fuzzball = document.querySelector("app-stage .fuzzball");
    if (!fuzzball) {
      problems.push("Found no fuzzball's button.");
      return;
    }
    const button = fuzzball.getBoundingClientRect();
    // The button's middle, and half its radius, in the canvas's pixels.
    const middleX = (button.left + button.width / 2 - drawn.left) * scale;
    const middleY = (button.top + button.height / 2 - drawn.top) * scale;
    const reach = (button.width / 4) * scale;
    /** @type {Map<number, number>} */
    const counts = new Map();
    for (
      let y = Math.max(0, Math.floor(middleY - reach));
      y < Math.min(copy.height, Math.ceil(middleY + reach));
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(middleX - reach));
        x < Math.min(copy.width, Math.ceil(middleX + reach));
        x++
      ) {
        const i = (y * copy.width + x) * 4;
        if (
          !pixels ||
          pixels[i + 3] !== 255 ||
          (x + 0.5 - middleX) ** 2 + (y + 0.5 - middleY) ** 2 > reach ** 2
        ) {
          continue;
        }
        const color =
          ((pixels[i] ?? 0) << 16) |
          ((pixels[i + 1] ?? 0) << 8) |
          (pixels[i + 2] ?? 0);
        counts.set(color, (counts.get(color) ?? 0) + 1);
      }
    }
    const [fur] = [...counts].reduce(
      (most, each) => (each[1] > most[1] ? each : most),
      [-1, 0],
    );
    if (!pixels || fur < 0) {
      problems.push(
        "The stage's canvas shows nothing under the fuzzball's button.",
      );
      return;
    }
    /** @type {number[]} */
    const furChannels = [fur >> 16, (fur >> 8) & 255, fur & 255];
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let y = 0; y < copy.height; y++) {
      for (let x = 0; x < copy.width; x++) {
        const i = (y * copy.width + x) * 4;
        if (pixels[i + 3] !== 255) continue;
        const near = furChannels.every(
          (channel, c) => Math.abs((pixels[i + c] ?? 0) - channel) <= 12,
        );
        if (!near) continue;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = Math.max(bottom, y + 1);
      }
    }
    const furAt = new DOMRect(
      drawn.left + left / scale,
      drawn.top + top / scale,
      (right - left) / scale,
      (bottom - top) / scale,
    );
    const slack = button.width * furSlack;
    if (
      Math.max(
        Math.abs(furAt.left - button.left),
        Math.abs(furAt.top - button.top),
        Math.abs(furAt.right - button.right),
        Math.abs(furAt.bottom - button.bottom),
      ) > slack
    ) {
      problems.push(
        `The fuzzball's button, ${said(button)}, lies off the fuzzball, whose fur is ${said(furAt)}.`,
      );
    }
  };

  checkShelf();
  const well = document.querySelector("app-stage .well");
  const canvas = document.querySelector("app-stage fz-phaser-canvas canvas");
  if (!well || !(canvas instanceof HTMLCanvasElement)) {
    problems.push("Found no stage's canvas in app-stage.");
    return problems;
  }
  const { stage, drawn } = checkStage(well, canvas);
  checkHouseCard();
  checkPanel();
  checkVisitSheets();
  checkFrontDoor();
  checkScrollCards();
  checkWelcome();
  checkControls();
  const { copy, pixels, scale } = readCanvasPixels(canvas, drawn);
  checkStageCorners(well, stage, drawn, copy, pixels, scale);
  checkFuzzballButton(drawn, copy, pixels, scale);
  return problems;
}

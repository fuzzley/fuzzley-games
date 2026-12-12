import { describe, it, expect, vi } from "vitest";
import { ErrorHandler } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { GameBrowserService } from "./game_browser.service";
import { GameDocumentationService } from "../help/game_documentation.service";
import {
  type GameDocumentationRegistry,
  LOAD_GAME_DOCUMENTATION,
} from "../catalog/load_game_documentation";
import { TEST_DOCUMENTATION } from "../../../testing/ui/documentation_mock";
import { type Deferred, deferred } from "../../../testing/deferred";

/** Returns a fresh service. */
function service(): GameBrowserService {
  return TestBed.inject(GameBrowserService);
}

/** Returns a cancelable key press, as the document would receive it. */
function keydown(key: string, modifiers: KeyboardEventInit = {}) {
  return new KeyboardEvent("keydown", { key, cancelable: true, ...modifiers });
}

describe("GameBrowserService", () => {
  it("starts closed", () => {
    expect(service().isOpen()).toBe(false);
  });

  it("opens", async () => {
    const browser = service();

    await browser.open();

    expect(browser.isOpen()).toBe(true);
  });

  it("closes", async () => {
    const browser = service();
    await browser.open();

    browser.close();

    expect(browser.isOpen()).toBe(false);
  });

  it.each([
    ["Ctrl", { ctrlKey: true }],
    ["Command", { metaKey: true }],
  ])("opens on %s and K", async (_name, modifiers) => {
    const browser = service();

    await browser.openOnShortcut(keydown("k", modifiers));

    expect(browser.isOpen()).toBe(true);
  });

  it("opens on the shortcut with Caps Lock on", async () => {
    const browser = service();

    await browser.openOnShortcut(keydown("K", { ctrlKey: true }));

    expect(browser.isOpen()).toBe(true);
  });

  it("keeps the shortcut from the web browser's own use of it", async () => {
    const event = keydown("k", { ctrlKey: true });

    await service().openOnShortcut(event);

    expect(event.defaultPrevented).toBe(true);
  });

  it.each([
    ["K alone", keydown("k")],
    ["Ctrl, Shift and K", keydown("k", { ctrlKey: true, shiftKey: true })],
    ["Ctrl, Alt and K", keydown("k", { ctrlKey: true, altKey: true })],
    ["Ctrl and another key", keydown("j", { ctrlKey: true })],
  ])("ignores %s", async (_name, event) => {
    const browser = service();

    await browser.openOnShortcut(event);

    expect([browser.isOpen(), event.defaultPrevented]).toEqual([false, false]);
  });

  it("recognises its shortcut", () => {
    expect(service().opensBrowser(keydown("k", { metaKey: true }))).toBe(true);
  });

  it("does not take another key press for its shortcut", () => {
    expect(service().opensBrowser(keydown("k", { altKey: true }))).toBe(false);
  });

  it("writes the shortcut as it reads off a keyboard that is not a Mac's", () => {
    expect(service().shortcutLabel).toBe("Ctrl K");
  });
});

describe("GameBrowserService, waiting for the rules pages", () => {
  /** The load the browser waits on, settled by the spec. */
  let load: Deferred<GameDocumentationRegistry>;

  /** Returns the browser, over rules pages that load when the spec says. */
  function browserOverSlowPages(): GameBrowserService {
    load = deferred<GameDocumentationRegistry>();
    TestBed.configureTestingModule({
      providers: [
        { provide: LOAD_GAME_DOCUMENTATION, useValue: () => load.promise },
      ],
    });
    return TestBed.inject(GameBrowserService);
  }

  it("stays closed while the pages its previews quote load", () => {
    const browser = browserOverSlowPages();

    void browser.open();

    expect(browser.isOpen()).toBe(false);
  });

  it("opens with the pages there to quote", async () => {
    const browser = browserOverSlowPages();
    const opening = browser.open();

    load.resolve(TEST_DOCUMENTATION);
    await opening;

    expect([
      browser.isOpen(),
      TestBed.inject(GameDocumentationService).getDocumentation("klondike")
        ?.title,
    ]).toEqual([true, "Test Klondike"]);
  });

  it("opens alone when asked for after the rules, while the pages load", async () => {
    const browser = browserOverSlowPages();
    const docs = TestBed.inject(GameDocumentationService);
    const asked = [docs.openHelp(), browser.open()];

    load.resolve(TEST_DOCUMENTATION);
    await Promise.all(asked);

    expect([docs.isOpen(), browser.isOpen()]).toEqual([false, true]);
  });

  it("opens all the same when the pages can't be loaded", async () => {
    const browser = browserOverSlowPages();
    vi.spyOn(TestBed.inject(ErrorHandler), "handleError").mockImplementation(
      () => undefined,
    );
    const opening = browser.open();

    load.reject(new Error("The rules pages couldn't be fetched."));
    await opening;

    expect(browser.isOpen()).toBe(true);
  });
});

import {
  type MockInstance,
  describe,
  it,
  expect,
  beforeEach,
  vi,
} from "vitest";
import { ApplicationRef, ErrorHandler } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, withHashLocation } from "@angular/router";
import { HELP_FAILED_WORDS } from "@fz/game-ui/help_dialog";
import { AnnouncerService } from "@fz/ui/announcer";
import { GameDocumentationService } from "./game_documentation.service";
import { GameCatalogService } from "@/ui/app/catalog/game_catalog.service";
import { GAME_CATALOG } from "@/ui/app/catalog/game_catalog";
import {
  type GameDocumentationRegistry,
  LOAD_GAME_DOCUMENTATION,
} from "@/ui/app/catalog/load_game_documentation";
import { TEST_DOCUMENTATION } from "../../../testing/ui/documentation_mock";
import { type Deferred, deferred } from "../../../testing/deferred";

/*
 * The real documentation, deliberately: this spec is about whether the shipped
 * rules cover the shipped games, so a fake registry would have nothing to say.
 * The component that renders it uses a fake — see src/testing/ui.
 */
describe("GameDocumentationService", () => {
  let service: GameDocumentationService;
  let catalog: GameCatalogService;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        // A route per game, so selecting one has somewhere to navigate.
        provideRouter(
          GAME_CATALOG.map((entry) => ({ path: entry.id, children: [] })),
          withHashLocation(),
        ),
      ],
    });

    service = TestBed.inject(GameDocumentationService);
    catalog = TestBed.inject(GameCatalogService);
    await service.loadDocumentation();
  });

  it("initializes with isOpen = false", () => {
    expect(service.isOpen()).toBe(false);
  });

  it("sets isOpen to true on openHelp()", async () => {
    await service.openHelp();
    expect(service.isOpen()).toBe(true);
  });

  it("sets isOpen to false on closeHelp()", async () => {
    await service.openHelp();
    service.closeHelp();
    expect(service.isOpen()).toBe(false);
  });

  it("shows the rules of the game it is opened for", async () => {
    await service.openHelp("spider");

    expect(service.shownGameId()).toBe("spider");
  });

  it("shows the game on the table when opened for none", async () => {
    await service.openHelp();

    expect(service.shownGameId()).toBe(catalog.selectedId());
  });

  it("goes back to the game on the table once closed", async () => {
    await service.openHelp("spider");

    service.closeHelp();

    expect(service.shownGameId()).toBe(catalog.selectedId());
  });

  it("provides documentation for every game entry defined in GAME_CATALOG", () => {
    for (const gameEntry of GAME_CATALOG) {
      const doc = service.getDocumentation(gameEntry.id);
      expect(
        doc,
        `Missing documentation entry for ${gameEntry.id}`,
      ).toBeDefined();
      expect(doc?.title.length).toBeGreaterThan(0);
    }
  });

  it("gives every game in GAME_CATALOG a goal", () => {
    for (const gameEntry of GAME_CATALOG) {
      const goal = service.getDocumentation(gameEntry.id)?.summary.goal;

      expect(goal?.trim(), `No goal for ${gameEntry.id}`).toBeTruthy();
    }
  });

  it("gives every game in GAME_CATALOG a fact line", () => {
    for (const gameEntry of GAME_CATALOG) {
      const facts = service.getDocumentation(gameEntry.id)?.summary.facts;

      expect(facts?.trim(), `No fact line for ${gameEntry.id}`).toBeTruthy();
    }
  });

  it("updates activeGameDoc signal dynamically when catalog selection changes", () => {
    catalog.select("spider");
    expect(service.activeGameDoc()?.title).toContain("Spider");
  });

  it("includes documentation explanations for all GameOptionSpecs defined in catalog", () => {
    for (const gameEntry of GAME_CATALOG) {
      const doc = service.getDocumentation(gameEntry.id);
      for (const optionSpec of gameEntry.options) {
        if (optionSpec.debugOnly) continue;
        const optionDoc = doc?.settingsAndVariants.find(
          (opt) => opt.optionId === optionSpec.id,
        );
        expect(
          optionDoc,
          `Game ${gameEntry.id} option ${optionSpec.id} missing explanation`,
        ).toBeDefined();
      }
    }
  });

  it("matches every documented choice value to a valid option choice in GAME_CATALOG", () => {
    for (const gameEntry of GAME_CATALOG) {
      const doc = service.getDocumentation(gameEntry.id);
      if (!doc) continue;

      for (const optionDoc of doc.settingsAndVariants) {
        const optionSpec = gameEntry.options.find(
          (opt) => opt.id === optionDoc.optionId,
        );
        expect(
          optionSpec,
          `Documented option ${optionDoc.optionId} does not exist in catalog for ${gameEntry.id}`,
        ).toBeDefined();

        for (const choiceDoc of optionDoc.choicesExplanation) {
          const choiceSpec = optionSpec?.choices.find(
            (c) => c.value === choiceDoc.value,
          );
          expect(
            choiceSpec,
            `Documented choice value ${choiceDoc.value} for ${optionDoc.optionId} does not exist in catalog for ${gameEntry.id}`,
          ).toBeDefined();
        }
      }
    }
  });
});

describe("GameDocumentationService, loading the rules pages", () => {
  /** The loads asked for, each settled by the spec. */
  let loads: Deferred<GameDocumentationRegistry>[];
  let service: GameDocumentationService;

  beforeEach(() => {
    loads = [];
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: LOAD_GAME_DOCUMENTATION,
          useValue: () => {
            const load = deferred<GameDocumentationRegistry>();
            loads.push(load);
            return load.promise;
          },
        },
      ],
    });
    service = TestBed.inject(GameDocumentationService);
  });

  /**
   * Fails the load under way, as a lost connection would, and returns the
   * error and the spy the error handler is.
   */
  function failLoad(): { problem: Error; handled: MockInstance } {
    const problem = new Error("The rules pages couldn't be fetched.");
    const handled = vi
      .spyOn(TestBed.inject(ErrorHandler), "handleError")
      .mockImplementation(() => undefined);
    loads.at(-1)?.reject(problem);
    return { problem, handled };
  }

  it("has no rules page before the pages load", () => {
    expect(service.getDocumentation("klondike")).toBeUndefined();
  });

  it("stays closed while the pages load, so it never shows an empty page", () => {
    void service.openHelp();

    expect([service.isOpen(), loads.length]).toEqual([false, 1]);
  });

  it("opens on the game's page once the pages arrive", async () => {
    const opening = service.openHelp();

    loads[0]?.resolve(TEST_DOCUMENTATION);
    await opening;

    expect([service.isOpen(), service.activeGameDoc()?.title]).toEqual([
      true,
      "Test Klondike",
    ]);
  });

  it("stays closed when closed while the pages load", async () => {
    const opening = service.openHelp();
    service.closeHelp();

    loads[0]?.resolve(TEST_DOCUMENTATION);
    await opening;

    expect(service.isOpen()).toBe(false);
  });

  it("keeps the app from settling while the pages load", async () => {
    void service.openHelp();
    let settled = false;
    void TestBed.inject(ApplicationRef)
      .whenStable()
      .then(() => (settled = true));

    await new Promise((resolve) => setTimeout(resolve));

    expect(settled).toBe(false);
  });

  it("loads the pages once, however often it is opened", async () => {
    const first = service.openHelp();
    loads[0]?.resolve(TEST_DOCUMENTATION);
    await first;
    service.closeHelp();

    await service.openHelp();

    expect(loads.length).toBe(1);
  });

  it("says the pages couldn't be loaded, and stays closed", async () => {
    const opening = service.openHelp();

    failLoad();
    await opening;

    expect([
      service.isOpen(),
      TestBed.inject(AnnouncerService).message(),
    ]).toEqual([false, HELP_FAILED_WORDS]);
  });

  it("reports why the pages couldn't be loaded", async () => {
    const opening = service.openHelp();

    const { problem, handled } = failLoad();
    await opening;

    expect(handled).toHaveBeenCalledWith(problem);
  });

  it("tries the pages again after a load that failed", async () => {
    const failed = service.openHelp();
    failLoad();
    await failed;

    const retried = service.openHelp();
    loads[1]?.resolve(TEST_DOCUMENTATION);
    await retried;

    expect([loads.length, service.isOpen()]).toEqual([2, true]);
  });
});

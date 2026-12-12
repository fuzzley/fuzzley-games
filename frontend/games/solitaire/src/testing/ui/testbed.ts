import { TestBed } from "@angular/core/testing";
import type { Type } from "@angular/core";
import { provideRouter } from "@angular/router";
import { provideFakePhaserCanvas } from "@fz/phaser/testing";
import { provideSolitaireReports } from "@/ui/app/bug_report/solitaire_report_source";
import { provideSolitaireHistory } from "@/ui/app/history/solitaire_history";
import { GameCatalogService } from "@/ui/app/catalog/game_catalog.service";
import { PresentationSettingsService } from "@/ui/app/settings/presentation_settings.service";
import { LOAD_GAME_DOCUMENTATION } from "@/ui/app/catalog/load_game_documentation";
import { GAME_PROFILES } from "@/ui/app/catalog/game_profile_data";
import { TEST_DOCUMENTATION } from "./documentation_mock";
import { TEST_PROFILES } from "./profile_mock";
import {
  createMockGameModel,
  type MockGameModel,
  type MockGameModelOverrides,
} from "./game_mock";
import {
  asCatalog,
  createMockCatalog,
  type MockCatalogHarness,
} from "./catalog_mock";
import {
  asPresentation,
  createMockPresentation,
  type MockPresentation,
} from "./presentation_mock";

/** Holds everything a UI spec needs to drive the component it just built. */
export interface UiHarness {
  readonly model: MockGameModel;
  readonly catalog: MockCatalogHarness;
  readonly presentation: MockPresentation;
}

/**
 * Configures a TestBed with the mock catalog and presentation the UI layer
 * expects, and returns the handles for driving them.
 *
 * @param component The component under test, added to `imports`.
 * @param options Starting readings for the dealt game.
 */
export async function configureUiTestBed(
  component: Type<unknown>,
  options: MockGameModelOverrides = {},
): Promise<UiHarness> {
  const model = createMockGameModel(options);
  const catalog = createMockCatalog(model);
  const presentation = createMockPresentation();

  await TestBed.configureTestingModule({
    imports: [component],
    providers: [
      // No routes: the catalog is mocked, so nothing under test navigates.
      // The router is here because the shell renders an outlet.
      provideRouter([]),
      { provide: GameCatalogService, useValue: asCatalog(catalog.catalog) },
      {
        provide: PresentationSettingsService,
        useValue: asPresentation(presentation),
      },
      // Test prose, so a spec never fails because a rules page was reworded.
      {
        provide: LOAD_GAME_DOCUMENTATION,
        useValue: () => Promise.resolve(TEST_DOCUMENTATION),
      },
      { provide: GAME_PROFILES, useValue: TEST_PROFILES },
      // A canvas that loads no Phaser.
      provideFakePhaserCanvas(),
      // As main.ts provides them, so Report a bug reports the mock's game,
      // and Clear history forgets the mock's recent games.
      provideSolitaireReports(),
      provideSolitaireHistory(),
    ],
  }).compileComponents();

  return { model, catalog, presentation };
}

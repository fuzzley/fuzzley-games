import path from "node:path";
import { angularTests } from "@fz/dev/vitest";
import { type TestProjectConfiguration, defineConfig } from "vitest/config";

/** Resolves `@/`, which the code imports `src/` through, as the build does. */
const SRC_ALIAS = {
  find: /^@\//,
  replacement: path.resolve(import.meta.dirname, "src") + "/",
};

/**
 * The setup file that seeds `Math.random` before each test, in both
 * projects, so a game built without a source of its own deals the same cards
 * on every run, and a deal a test fails on is dealt again when it is run
 * again.
 */
const RANDOM_SETUP = "src/random-setup.ts";

const config = angularTests({
  include: ["src/**/*.ts", "tools/**/*.mjs"],
  exclude: [RANDOM_SETUP, "src/**/testing/**"],
  // Floors a little under the suite's real figures; raise them as they rise.
  thresholds: {
    "src/**": {
      statements: 95,
      branches: 88,
      functions: 96,
      lines: 96,
    },
    // Low, since of the scripts only the layout check and the screenshots'
    // board finder have specs: the card atlas's build, and what runs in
    // Chrome, are left to the scripts' own runs.
    "tools/**": {
      statements: 10,
      branches: 19,
      functions: 9,
      lines: 10,
    },
  },
  projects: {
    root: import.meta.dirname,
    // The engine and the games touch no page, but for the Phaser adapter and
    // the board it builds, whose specs run real Phaser in `dom`; nor do the
    // stylesheets' contrast checks. The specs named alone touch none either,
    // though each shares its folder with specs that need a page.
    pure: [
      "src/engine/core",
      "src/engine/render/deck",
      "src/engine/render/input",
      "src/engine/render/layout",
      "src/engine/render/view",
      "src/engine/tableau",
      "src/games",
      "src/ui/app/styles",
      "tools",
      "src/engine/render/phaser/deck/card_deck_atlas.spec.ts",
      "src/engine/render/phaser/deck/card_deck_vectors.spec.ts",
      "src/engine/render/phaser/deck/drawn_card_deck.spec.ts",
      "src/testing/expect_defined.spec.ts",
      "src/testing/game_scenarios.spec.ts",
      "src/ui/app/browser/game_browser_item.spec.ts",
      "src/ui/app/browser/game_browser_view.spec.ts",
      "src/ui/app/browser/game_search.spec.ts",
      "src/ui/app/catalog/game_documentation.spec.ts",
      "src/ui/app/catalog/game_profile.model.spec.ts",
      "src/ui/app/catalog/game_profile.spec.ts",
      "src/ui/app/play/skeleton_slots.spec.ts",
      "src/ui/index_html.spec.ts",
    ],
    // The code those specs, and the contrast checks, import from outside
    // `pure`'s folders, which specs in `dom` run too. It follows their
    // imports by hand: a module they come to import that isn't here is
    // compiled two ways, and coverage counts its functions twice.
    shared: [
      "src/engine/render/phaser/deck/card_deck_atlas.ts",
      "src/engine/render/phaser/deck/card_deck_vectors.ts",
      "src/engine/render/phaser/deck/drawn_card_deck.ts",
      "src/ui/app/browser/game_browser_item.ts",
      "src/ui/app/browser/game_browser_view.ts",
      "src/ui/app/browser/game_search.ts",
      "src/ui/app/catalog/families",
      "src/ui/app/catalog/catalog_entry.ts",
      "src/ui/app/catalog/game_catalog.ts",
      "src/ui/app/catalog/game_documentation_data.ts",
      "src/ui/app/catalog/game_profile_data.ts",
      "src/ui/app/catalog/game_profile.model.ts",
      "src/ui/app/play/skeleton_slots.ts",
      "src/ui/app/settings/table_felt.ts",
    ],
  },
});

export default defineConfig({
  ...config,
  test: {
    ...config.test,
    // Each project is declared apart from this config, so takes no alias
    // from it, and `pure` has no setup file of its own to seed in.
    projects: (config.test?.projects ?? []).map(withAliasAndSeed),
  },
});

/**
 * Returns a project that resolves `@/` as the build does, and seeds
 * `Math.random` after its own setup.
 */
function withAliasAndSeed(
  project: TestProjectConfiguration,
): TestProjectConfiguration {
  if (typeof project !== "object" || project instanceof Promise) {
    return project;
  }
  return {
    ...project,
    resolve: { ...project.resolve, alias: [SRC_ALIAS] },
    test: {
      ...project.test,
      setupFiles: [project.test?.setupFiles ?? [], RANDOM_SETUP].flat(),
    },
  };
}

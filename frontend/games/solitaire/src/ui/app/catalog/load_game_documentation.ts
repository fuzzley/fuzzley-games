import { InjectionToken } from "@angular/core";
import type { GameDocumentation } from "./game_documentation.model";
import type { GameId } from "./game_catalog";

/**
 * Maps a game id to its documentation, as a consumer receives it.
 *
 * Loose in its keys so a spec can document only the games it offers; what
 * ships is held to {@link CompleteGameDocumentation}.
 */
export type GameDocumentationRegistry = Readonly<
  Record<string, GameDocumentation>
>;

/**
 * Maps every game in the catalog to its documentation, so a game without a
 * rules page does not compile.
 */
export type CompleteGameDocumentation = Readonly<
  Record<GameId, GameDocumentation>
>;

/**
 * Loads the documentation the application shows, as a token a spec can
 * replace.
 *
 * The rules pages load apart from the first download, the first time a page
 * that quotes them opens, so only that page waits for them.
 */
export const LOAD_GAME_DOCUMENTATION = new InjectionToken<
  () => Promise<GameDocumentationRegistry>
>("LOAD_GAME_DOCUMENTATION", {
  providedIn: "root",
  factory: () => async () =>
    (await import("./game_documentation_data")).GAME_DOCUMENTATION_REGISTRY,
});

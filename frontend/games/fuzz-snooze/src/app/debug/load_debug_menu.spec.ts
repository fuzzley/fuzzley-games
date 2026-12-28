import { TestBed } from "@angular/core/testing";
import { DebugMenuComponent } from "./debug_menu.component";
import { LOAD_DEBUG_MENU } from "./load_debug_menu";

describe("LOAD_DEBUG_MENU", () => {
  it("loads the debug menu", async () => {
    await expect(TestBed.inject(LOAD_DEBUG_MENU)()).resolves.toBe(
      DebugMenuComponent,
    );
  });
});

import { TestBed } from "@angular/core/testing";
import { HelpComponent } from "./help.component";
import { LOAD_HELP } from "./load_help";

describe("LOAD_HELP", () => {
  it("loads How to play", async () => {
    await expect(TestBed.inject(LOAD_HELP)()).resolves.toBe(HelpComponent);
  });
});

import { TestBed } from "@angular/core/testing";
import { LOAD_VIEW_KIT } from "../tokens";
import { VIEW_KIT } from "./view_kit";
import { ViewKitService } from "./view_kit.service";

/** Returns the service, loading the view's parts as a spec's loader does, or as the game does where none is given. */
function viewsLoadedBy(load?: () => Promise<never>): ViewKitService {
  if (load !== undefined) {
    TestBed.configureTestingModule({
      providers: [{ provide: LOAD_VIEW_KIT, useValue: load }],
    });
  }
  return TestBed.inject(ViewKitService);
}

describe("ViewKitService", () => {
  it("holds no parts while they load", () => {
    const views = viewsLoadedBy();

    expect(views.kit()).toBeNull();
  });

  it("holds the view's parts once their chunk has arrived", async () => {
    const views = viewsLoadedBy();

    await views.arrived;

    expect(views.kit()).toBe(VIEW_KIT);
  });

  it("holds none where they can't be loaded", async () => {
    const views = viewsLoadedBy(() => Promise.reject(new Error("offline")));

    await views.arrived.catch(() => undefined);

    expect(views.kit()).toBeNull();
  });
});

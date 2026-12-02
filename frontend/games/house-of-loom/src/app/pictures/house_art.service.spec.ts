import { TestBed } from "@angular/core/testing";
import type { RoomPictures } from "../../scene/parts";
import { HOUSE_ART } from "./house_art";
import { LOAD_HOUSE_ART } from "../tokens";
import { HouseArtService } from "./house_art.service";

/** Returns the service, loading the house's drawings as a spec's loader does, or as the game does where none is given. */
function houseLoadedBy(load?: () => Promise<RoomPictures>): HouseArtService {
  if (load !== undefined) {
    TestBed.configureTestingModule({
      providers: [{ provide: LOAD_HOUSE_ART, useValue: load }],
    });
  }
  return TestBed.inject(HouseArtService);
}

describe("HouseArtService", () => {
  it("loads nothing until a room shows", () => {
    const load = vi.fn(() => Promise.resolve(HOUSE_ART));
    const house = houseLoadedBy(load);

    expect([house.art(), load.mock.calls.length]).toEqual([null, 0]);
  });

  it("holds the house's drawings once their chunk has arrived", async () => {
    const house = houseLoadedBy();

    house.need();

    await vi.waitFor(() => {
      expect(house.art()).toBe(HOUSE_ART);
    });
  });

  it("loads them once, however often a room asks", () => {
    const load = vi.fn(() => Promise.resolve(HOUSE_ART));
    const house = houseLoadedBy(load);

    house.need();
    house.need();

    expect(load).toHaveBeenCalledOnce();
  });

  it("holds none where they can't be loaded", async () => {
    const failed = Promise.reject(new Error("offline"));
    const house = houseLoadedBy(() => failed);

    house.need();
    await failed.catch(() => undefined);

    expect(house.art()).toBeNull();
  });
});

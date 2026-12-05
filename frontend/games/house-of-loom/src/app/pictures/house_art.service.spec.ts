import { TestBed } from "@angular/core/testing";
import { collectErrors } from "@fz/phaser/testing";
import { CHUNK_WAIT } from "../../testing/chunk_wait";
import { ROOM_ART } from "../../view/art/room/room_art";
import type { RoomArt } from "../../view/stage/stage_drawing";
import { LOAD_HOUSE_ART } from "../tokens";
import { HouseArtService } from "./house_art.service";

/** Returns the service, loading the house's drawings as a spec's loader does, or as the game does where none is given. */
function houseLoadedBy(load?: () => Promise<RoomArt>): HouseArtService {
  if (load !== undefined) {
    TestBed.configureTestingModule({
      providers: [{ provide: LOAD_HOUSE_ART, useValue: load }],
    });
  }
  return TestBed.inject(HouseArtService);
}

describe("HouseArtService", () => {
  it("loads nothing until a room shows", () => {
    const load = vi.fn(() => Promise.resolve(ROOM_ART));
    const house = houseLoadedBy(load);

    expect([house.art(), load.mock.calls.length]).toEqual([null, 0]);
  });

  it("holds the house's drawings once their chunk has arrived", async () => {
    const house = houseLoadedBy();

    house.need();

    await vi.waitFor(() => {
      expect(house.art()).toBe(ROOM_ART);
    }, CHUNK_WAIT);
  });

  it("loads them once, however often a room asks", () => {
    const load = vi.fn(() => Promise.resolve(ROOM_ART));
    const house = houseLoadedBy(load);

    house.need();
    house.need();

    expect(load).toHaveBeenCalledOnce();
  });

  it("loads them again at the next ask once a load has failed", async () => {
    collectErrors();
    const failed = Promise.reject(new Error("offline"));
    const load = vi
      .fn<() => Promise<RoomArt>>()
      .mockReturnValueOnce(failed)
      .mockResolvedValue(ROOM_ART);
    const house = houseLoadedBy(load);
    house.need();
    await failed.catch(() => undefined);

    house.need();

    await vi.waitFor(() => {
      expect(house.art()).toBe(ROOM_ART);
    });
  });

  it("holds none where they can't be loaded, and hands on why", async () => {
    const errors = collectErrors();
    const offline = new Error("offline");
    const failed = Promise.reject(offline);
    const house = houseLoadedBy(() => failed);

    house.need();
    await failed.catch(() => undefined);

    expect([house.art(), errors]).toEqual([null, [offline]]);
  });

  it("hands its drawings to an ask once they have arrived", async () => {
    const house = houseLoadedBy();

    expect(await house.drawings()).toBe(ROOM_ART);
  });

  it("hands an ask the load a room's ask began, starting none", async () => {
    const load = vi.fn(() => Promise.resolve(ROOM_ART));
    const house = houseLoadedBy(load);
    house.need();

    const art = await house.drawings();

    expect([art, load.mock.calls.length]).toEqual([ROOM_ART, 1]);
  });

  it("hands an ask none where they can't be loaded, as the app's error handler is told", async () => {
    const errors = collectErrors();
    const offline = new Error("offline");
    const house = houseLoadedBy(() => Promise.reject(offline));

    const art = await house.drawings();

    expect([art, errors]).toEqual([null, [offline]]);
  });
});

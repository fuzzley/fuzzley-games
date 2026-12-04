import { TestBed } from "@angular/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { SettingsService } from "./settings.service";

/** Where the settings are kept, in their own words, so a rename fails. */
const SETTINGS_KEY = "house-of-loom-settings";

/** Returns the settings, kept in a store. */
function settingsIn(storage = new MemoryStorage()): SettingsService {
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
  return TestBed.inject(SettingsService);
}

/** Returns a store holding the settings a visit before kept. */
function stored(settings: Readonly<Record<string, unknown>>): MemoryStorage {
  const storage = new MemoryStorage();
  storage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, version: 1 }));
  return storage;
}

describe("SettingsService", () => {
  it("plays with sound, Less motion following the system and no hints, at first", () => {
    expect(settingsIn().settings()).toEqual({
      lessMotion: null,
      sound: true,
      hints: false,
    });
  });

  it("reads the settings as a visit before kept them", () => {
    const kept = { lessMotion: true, sound: false, hints: true };

    expect(settingsIn(stored(kept)).settings()).toEqual(kept);
  });

  it("reads the settings a visit kept before Hint came with no hints", () => {
    const kept = { lessMotion: true, sound: false };

    expect(settingsIn(stored(kept)).hints()).toBe(false);
  });

  it("reads each setting that makes no sense as its default", () => {
    const kept = { lessMotion: "yes", sound: 1, hints: "on" };

    expect(settingsIn(stored(kept)).settings()).toEqual({
      lessMotion: null,
      sound: true,
      hints: false,
    });
  });

  it("keeps a change for the next visit", () => {
    const storage = new MemoryStorage();
    settingsIn(storage).update({ sound: false });
    TestBed.resetTestingModule();

    expect(settingsIn(storage).sound()).toBe(false);
  });

  describe("Less motion", () => {
    it.each([
      ["allows motion", false, false],
      ["asks for less", true, true],
    ])(
      "follows the system until the player sets it: where it %s, %s",
      (_, reduced, lessMotion) => {
        installFakeViewport(390, 844).setReducedMotion(reduced);

        expect(settingsIn().lessMotion()).toBe(lessMotion);
      },
    );

    it("is the player's once set, whatever the system asks", () => {
      installFakeViewport(390, 844).setReducedMotion(true);
      const settings = settingsIn();

      settings.update({ lessMotion: false });

      expect(settings.lessMotion()).toBe(false);
    });
  });
});

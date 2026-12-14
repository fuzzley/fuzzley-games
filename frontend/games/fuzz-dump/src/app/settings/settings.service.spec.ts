import { TestBed } from "@angular/core/testing";
import { installFakeViewport } from "@fz/game-ui/testing";
import { ConfirmService } from "@fz/ui/confirm";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import {
  DEFAULT_SETTINGS,
  RELAXED_QUESTION,
  SETTINGS,
  type Settings,
  type SettingsChange,
  SettingsService,
} from "./settings.service";

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
});

/** Stores settings as a player's browser would hold them. */
function store(value: unknown): void {
  storage.setItem(SETTINGS.key, JSON.stringify(value));
}

describe("SettingsService", () => {
  it("starts a new player with sound, Relaxed off, swipes and flicks, and Less motion left to the device", () => {
    const settings = TestBed.inject(SettingsService);

    expect(settings.settings()).toEqual({
      sound: true,
      lessMotion: null,
      relaxed: false,
      touch: "swipe",
      flickToDrop: true,
    });
  });

  it("keeps the settings for the next visit", () => {
    TestBed.inject(SettingsService).update({ sound: false, touch: "tap" });

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideMemoryStorage(storage)],
    });

    expect(TestBed.inject(SettingsService).settings()).toEqual({
      ...DEFAULT_SETTINGS,
      sound: false,
      touch: "tap",
    });
  });

  it("takes each setting as stored", () => {
    const kept = {
      sound: false,
      lessMotion: true,
      relaxed: true,
      touch: "buttons",
      flickToDrop: false,
    };
    store({ version: SETTINGS.version, ...kept });

    const settings = TestBed.inject(SettingsService);

    expect(settings.settings()).toEqual(kept);
  });

  it("gives the settings offered since an entry was kept their defaults", () => {
    store({ version: SETTINGS.version, sound: false });

    const settings = TestBed.inject(SettingsService);

    expect(settings.settings()).toEqual({ ...DEFAULT_SETTINGS, sound: false });
  });

  it("takes the default for each setting kept as something it can't be", () => {
    store({
      version: SETTINGS.version,
      sound: "off",
      lessMotion: "yes",
      relaxed: 1,
      touch: "tilt",
      flickToDrop: "on",
    });

    const settings = TestBed.inject(SettingsService);

    expect(settings.settings()).toEqual(DEFAULT_SETTINGS);
  });

  describe("Less motion", () => {
    it.each([
      ["allows motion", false, false],
      ["asks for less", true, true],
    ])(
      "follows the device until the player sets it: where it %s, %s",
      (_, reduced, lessMotion) => {
        installFakeViewport(390, 844).setReducedMotion(reduced);

        expect(TestBed.inject(SettingsService).lessMotion()).toBe(lessMotion);
      },
    );

    it("is the player's once set, whatever the device asks", () => {
      installFakeViewport(390, 844).setReducedMotion(true);
      const settings = TestBed.inject(SettingsService);

      settings.update({ lessMotion: false });

      expect(settings.lessMotion()).toBe(false);
    });
  });

  describe("Relaxed", () => {
    it("is left alone by a change to the other settings", () => {
      expectTypeOf<{ relaxed: boolean }>().not.toExtend<SettingsChange>();
      expectTypeOf<Settings>().not.toExtend<SettingsChange>();
    });

    it("asks before it turns on during a game", () => {
      const settings = TestBed.inject(SettingsService);

      void settings.setRelaxed(true, true);

      expect(TestBed.inject(ConfirmService).prompt()).toMatchObject(
        RELAXED_QUESTION,
      );
    });

    it("turns on during a game once the player says yes", async () => {
      const settings = TestBed.inject(SettingsService);
      const turning = settings.setRelaxed(true, true);

      TestBed.inject(ConfirmService).accept();

      expect({
        turned: await turning,
        relaxed: settings.settings().relaxed,
      }).toEqual({ turned: true, relaxed: true });
    });

    it("stays off where the player cancels", async () => {
      const settings = TestBed.inject(SettingsService);
      const turning = settings.setRelaxed(true, true);

      TestBed.inject(ConfirmService).cancel();

      expect({
        turned: await turning,
        relaxed: settings.settings().relaxed,
      }).toEqual({ turned: false, relaxed: false });
    });

    it.each([
      ["turns on with no game under way", true, false, false],
      ["turns off during a game", false, true, true],
    ])("%s without asking", async (_, relaxed, duringGame, wasRelaxed) => {
      const settings = TestBed.inject(SettingsService);
      await settings.setRelaxed(wasRelaxed, false);

      const turned = await settings.setRelaxed(relaxed, duringGame);

      expect({
        turned,
        relaxed: settings.settings().relaxed,
        asked: TestBed.inject(ConfirmService).isOpen(),
      }).toEqual({ turned: true, relaxed, asked: false });
    });
  });
});

import { TestBed } from "@angular/core/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import { SETTINGS, SettingsService } from "./settings.service";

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
  it("starts a new player with sound", () => {
    const settings = TestBed.inject(SettingsService);

    expect(settings.settings()).toEqual({ sound: true });
  });

  it("keeps the settings for the next visit", () => {
    TestBed.inject(SettingsService).update({ sound: false });

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideMemoryStorage(storage)],
    });

    expect(TestBed.inject(SettingsService).settings()).toEqual({
      sound: false,
    });
  });

  it("takes the sound as stored", () => {
    store({ version: SETTINGS.version, sound: false });

    const settings = TestBed.inject(SettingsService);

    expect(settings.settings()).toEqual({ sound: false });
  });

  it("takes the default for a sound kept as neither on nor off", () => {
    store({ version: SETTINGS.version, sound: "off" });

    const settings = TestBed.inject(SettingsService);

    expect(settings.settings()).toEqual({ sound: true });
  });
});

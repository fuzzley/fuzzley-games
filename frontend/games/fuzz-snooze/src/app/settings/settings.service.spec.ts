import { TestBed } from "@angular/core/testing";
import { MemoryStorage, provideMemoryStorage } from "@fz/ui/testing";
import {
  DEFAULT_SETTINGS,
  SETTINGS,
  type Settings,
  SettingsService,
} from "./settings.service";

/** Settings the player changed, every one of them. */
const CHANGED: Settings = {
  sound: false,
  way: "tap",
  dragSpeed: "fast",
  alwaysSpark: true,
};

/** What the player's browser keeps, empty for each test. */
let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  TestBed.configureTestingModule({
    providers: [provideMemoryStorage(storage)],
  });
});

/** Returns the settings of a player whose browser holds an entry. */
function settingsOf(stored: Record<string, unknown>): Settings {
  storage.setItem(
    SETTINGS.key,
    JSON.stringify({ version: SETTINGS.version, ...stored }),
  );
  return TestBed.inject(SettingsService).settings();
}

describe("SettingsService", () => {
  it("starts a new player with sound, sliding by drag, sparking as they ask", () => {
    const settings = TestBed.inject(SettingsService).settings();

    expect(settings).toEqual({
      sound: true,
      way: "drag",
      dragSpeed: "normal",
      alwaysSpark: false,
    });
  });

  it("changes only the settings named", () => {
    const settings = TestBed.inject(SettingsService);

    settings.update({ way: "buttons" });

    expect(settings.settings()).toEqual({
      ...DEFAULT_SETTINGS,
      way: "buttons",
    });
  });

  it("keeps the settings for the next visit", () => {
    TestBed.inject(SettingsService).update(CHANGED);

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideMemoryStorage(storage)],
    });

    expect(TestBed.inject(SettingsService).settings()).toEqual(CHANGED);
  });

  it("takes the default for each setting an older entry lacks", () => {
    expect(settingsOf({ sound: false })).toEqual({
      ...DEFAULT_SETTINGS,
      sound: false,
    });
  });

  it.each([
    ["sound", "off"],
    ["way", "swipe"],
    ["dragSpeed", "fastest"],
    ["alwaysSpark", 1],
  ])(
    "takes the default for a %s kept as what it never offers, and the rest as kept",
    (name, value) => {
      expect(settingsOf({ ...CHANGED, [name]: value })).toEqual({
        ...CHANGED,
        [name]: DEFAULT_SETTINGS[name as keyof Settings],
      });
    },
  );
});

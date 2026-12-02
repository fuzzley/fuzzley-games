import { dyeInks } from "./dyes";
import { STAGE_INKS } from "./inks";
import { STAGE_ROLES, type StageRoles, stagePalette } from "./palette";
import { rimmed } from "./rim";

// Each role differs from the others, so a color drawn from the wrong one
// shows.
const ROLES: StageRoles = {
  page: "#fafafa",
  panel: "#f0f0f0",
  panelRaised: "#ffffff",
  line: "#e0e0e0",
  text: "#101010",
  muted: "#707070",
  accent: "#2060c0",
  onAccent: "#fffff0",
  warning: "#c07000",
};

describe("STAGE_ROLES", () => {
  it("reads each of the stage's roles by the page's name for it", () => {
    expect(STAGE_ROLES).toEqual({
      page: "page",
      panel: "panel",
      panelRaised: "panel-raised",
      line: "line",
      text: "text",
      muted: "muted",
      accent: "accent",
      onAccent: "on-accent",
      warning: "warning",
    });
  });
});

describe("stagePalette", () => {
  it("draws the stage, a tile's plate and the Plain backdrop in the panel, a well on the page", () => {
    const { page, well } = stagePalette(ROLES, "light");

    expect({ page, well }).toEqual({ page: 0xfafafa, well: 0xf0f0f0 });
  });

  it("draws a card in the raised panel, and a tile or a button on it 5% of the way toward the text", () => {
    const { panel, raised } = stagePalette(ROLES, "light");

    expect({ panel, raised }).toEqual({ panel: 0xffffff, raised: 0xf3f3f3 });
  });

  it("draws a tile or a button on a card a step lighter than it in a dark palette, its text lighter", () => {
    const dark = { ...ROLES, panelRaised: "#202020", text: "#f0f0f0" };

    expect(stagePalette(dark, "dark").raised).toBe(0x2a2a2a);
  });

  it("takes its edges, its text and its dimmer text from the page's line, text and muted text", () => {
    const { edge, text, dim } = stagePalette(ROLES, "dark");

    expect({ edge, text, dim }).toEqual({
      edge: 0xe0e0e0,
      text: 0x101010,
      dim: 0x707070,
    });
  });

  it("takes the accent, what lies on it and the warning from the page's", () => {
    const { accent, onAccent, warning } = stagePalette(ROLES, "dark");

    expect({ accent, onAccent, warning }).toEqual({
      accent: 0x2060c0,
      onAccent: 0xfffff0,
      warning: 0xc07000,
    });
  });

  it.each(["dark", "light"] as const)(
    "takes the eyes, their glint, the spark and the felts of a %s palette",
    (mode) => {
      const { eye, glint, spark, felt } = stagePalette(ROLES, mode);

      expect({ eye, glint, spark, felt }).toEqual(STAGE_INKS[mode]);
    },
  );

  it.each(["dark", "light"] as const)(
    "takes the dyes of a %s palette, rimmed against its Plain backdrop, and says its mode",
    (mode) => {
      const palette = stagePalette(ROLES, mode);

      expect({ mode: palette.mode, dyes: palette.dyes }).toEqual({
        mode,
        dyes: rimmed(dyeInks(mode), 0xf0f0f0),
      });
    },
  );

  it.each(["dark", "light"] as const)(
    "rings a granted wish in a %s palette's Green dye, as the design's good is",
    (mode) => {
      expect(stagePalette(ROLES, mode).good).toBe(dyeInks(mode).green.main);
    },
  );
});

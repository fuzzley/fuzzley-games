import {
  FIELD_ROLES,
  type PaletteRoles,
  wallPalette,
} from "../view/colors/palette";
import { ART_PALETTE } from "./art_frames";
import { PALETTES } from "./roles";

describe("ART_PALETTE", () => {
  it("matches Classic felt's roles in Rickashay's stylesheet, with Soft pastel's page, in light mode", () => {
    const stylesheet: PaletteRoles = {
      ...PALETTES.rolesIn("classic", FIELD_ROLES),
      page: PALETTES.role("pastel", FIELD_ROLES.page),
    };

    expect(ART_PALETTE).toEqual(wallPalette(stylesheet, "light"));
  });
});

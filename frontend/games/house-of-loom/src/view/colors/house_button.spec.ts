import { houseButtonInks } from "./house_button";

describe("houseButtonInks", () => {
  it.each([
    ["dark", 0xea2066, 0xb11e57],
    ["light", 0xc51648, 0x98173d],
  ] as const)(
    "draws House in Liana's berry in the %s mode, its edge her berry's shade and its icon white",
    (mode, face, edge) => {
      expect(houseButtonInks(mode)).toEqual({
        face,
        edge,
        icon: 0xffffff,
      });
    },
  );
});

import { lay, rockField } from "./rock_field";

describe("lay", () => {
  it("throws when no rock slot is free", () => {
    const field = rockField({ cap: 1 });
    lay(field, "stone", "large");

    expect(() => lay(field, "stone", "large")).toThrow(
      "No slot was free for the rock.",
    );
  });
});

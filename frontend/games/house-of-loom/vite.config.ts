import { gameConfig } from "@fz/dev/vite";
import { defineConfig } from "vite";

export default defineConfig(
  gameConfig({
    port: 9009,
    name: "Liana's House of Loom",
    soundLab: true,
  }),
);

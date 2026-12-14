import { gameConfig } from "@fz/dev/vite";
import { defineConfig } from "vite";

export default defineConfig(
  gameConfig({ port: 9010, name: "Fuzz Dump", soundLab: true }),
);

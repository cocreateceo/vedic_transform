import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@domain": path.resolve(__dirname, "shared/journey-domain"),
    },
  },
  test: {
    environment: "node",
    include: [
      "src/**/*.test.ts",
      "functions/**/*.test.ts",
      "shared/**/*.test.ts",
    ],
    globals: false,
  },
});

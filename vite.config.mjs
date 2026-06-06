import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "vendor-charts",
              test: /node_modules[\\/]chart\.js/,
              priority: 30,
            },
            {
              name: "vendor-sql",
              test: /node_modules[\\/]sql\.js/,
              priority: 30,
            },
            {
              name: "vendor-zip",
              test: /node_modules[\\/](?:jszip|pako)/,
              priority: 30,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/tests/setup.ts",
    coverage: {
      provider: "v8",
      reporter: ["text", "lcov", "html"],
      include: ["src/utils/**/*.ts", "src/hooks/**/*.ts"],
      exclude: ["src/utils/parser.worker.ts"],
      thresholds: {
        lines: 100,
        functions: 100,
        branches: 100,
        statements: 100
      }
    }
  }
});

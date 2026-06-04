import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({
    base: "./",
    plugins: [react()],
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

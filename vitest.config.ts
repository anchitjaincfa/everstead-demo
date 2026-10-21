import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@everstead/domain-core": fileURLToPath(
        new URL("./packages/domain-core/src/index.ts", import.meta.url),
      ),
      "@everstead/seed": fileURLToPath(
        new URL("./packages/seed/src/index.ts", import.meta.url),
      ),
    },
  },
  test: { environment: "node", coverage: { reporter: ["text", "json"] } },
});

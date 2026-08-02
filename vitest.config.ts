import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "node",
  },
  resolve: {
    alias: {
      "@ca-debt/shared": path.resolve(__dirname, "packages/shared/src/index.ts"),
      "@ca-debt/database": path.resolve(__dirname, "packages/database/src/index.ts"),
      "@ca-debt/integrations": path.resolve(__dirname, "packages/integrations/src/index.ts"),
      "@ca-debt/invoice-parser": path.resolve(__dirname, "packages/invoice-parser/src/index.ts"),
      "@ca-debt/document-generator": path.resolve(__dirname, "packages/document-generator/src/index.ts"),
      "@ca-debt/scheduler": path.resolve(__dirname, "packages/scheduler/src/index.ts"),
    },
  },
});

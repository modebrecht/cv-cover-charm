import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import pagination from "./playwright.pagination.config";

// Requires the Writer adapter documented in docx-writer.ts. The suite
// intentionally fails rather than skipping Word checks without an adapter.
export default defineConfig({
  ...pagination,
  testMatch: ["cv-page-parity.qa.ts", "cv-forty-page-parity.qa.ts"],
  outputDir: resolve("test-results/cv-page-parity"),
  reporter: [["line"]],
});

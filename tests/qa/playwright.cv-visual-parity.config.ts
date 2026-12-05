import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import pagination from "./playwright.pagination.config";

// Generate the two page renders; scripts/cv-docx-visual-parity.py applies the
// visual acceptance gate separately so a failed download remains diagnosable.
export default defineConfig({
  ...pagination,
  testMatch: ["cv-sixty-visual.qa.ts"],
  outputDir: resolve("test-results/cv-visual"),
  reporter: [["line"]],
});

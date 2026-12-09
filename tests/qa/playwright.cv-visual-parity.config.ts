import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";
import pagination from "./playwright.pagination.config";

// Generate the page renders (and optionally a live preview); scripts/cv-docx-visual-parity.py applies the
// visual acceptance gate separately so a failed download remains diagnosable.
export default defineConfig({
  ...pagination,
  testMatch: ["cv-sixty-visual.qa.ts"],
  use: { ...pagination.use, ...(process.env.CV_QA_TRIPLE === "1" ? { deviceScaleFactor: 2 } : {}) },
  outputDir: resolve("test-results/cv-visual"),
  reporter: [["line"]],
});

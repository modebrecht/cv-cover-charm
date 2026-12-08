import { defineConfig } from "@playwright/test";
import pagination from "./playwright.pagination.config";

export default defineConfig({
  ...pagination,
  testDir: "../e2e",
  testMatch: ["dossier-docx-open-layouts.spec.ts", "dossier-docx-trebuchet-matrix.spec.ts"],
  use: { ...pagination.use, baseURL: "http://127.0.0.1:4173" },
  reporter: [["line"]],
});

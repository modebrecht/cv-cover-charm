import {defineConfig} from "@playwright/test";
import pagination from "./playwright.pagination.config";
export default defineConfig({...pagination,testMatch:"cv-raster-dossier.qa.ts",workers:1,reporter:[["line"]]});

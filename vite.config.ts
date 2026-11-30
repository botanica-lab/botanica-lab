import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A relative base lets the same build run locally and on GitHub Pages.
export default defineConfig({
  base: "./",
  plugins: [react()],
});

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/form_builder/",
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    css: true,
  },
});

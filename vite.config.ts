import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Mobile-first dev: proxy API calls to the Express backend so the
// Anthropic key never reaches the browser bundle.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});

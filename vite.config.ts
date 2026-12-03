import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // The 3D room viewer (three.js) is its own chunk, loaded only when someone opens a 3D model.
  build: { chunkSizeWarningLimit: 700 },
  server: {
    port: 5173,
    // When running the frontend alone (npm run dev:web) against the local test API server.
    proxy: process.env.API_PROXY ? { "/api": process.env.API_PROXY } : undefined,
  },
});

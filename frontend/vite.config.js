import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev:  npm run dev  -> http://localhost:5173  (proxies /api to Django on :8000)
// Prod: npm run build -> dist/, served by Django at http://127.0.0.1:8000/app/
export default defineConfig(({ command }) => ({
  plugins: [react()],
  base: command === "build" ? "/static/app/" : "/",
  server: {
    port: 5173,
    proxy: {
      "/api": "http://127.0.0.1:8000",
      "/media": "http://127.0.0.1:8000",
    },
  },
}));

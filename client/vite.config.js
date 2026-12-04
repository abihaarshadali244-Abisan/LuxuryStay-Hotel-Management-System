import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The Express backend runs on 127.0.0.1:5000.
// Proxying /api keeps browser requests same-origin, so the API's CORS
// origin (http://localhost:5173) and httpOnly cookie both keep working.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
  },
});

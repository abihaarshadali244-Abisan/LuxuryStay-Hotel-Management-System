import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import * as fs from "fs";
import * as path from "path";

// The Express backend runs on 127.0.0.1:5000.
// Proxying /api keeps browser requests same-origin, so the API's CORS
// origin (http://localhost:5173) and httpOnly cookie both keep working.
export default defineConfig({
  plugins: [react()],
  server: {
    host: "luxurystayww.com",
    port: 5173,
    https: {
      key: fs.readFileSync(path.resolve("../luxurystayww.com-key.pem")),
      cert: fs.readFileSync(path.resolve("../luxurystayww.com.pem")),
    },
    proxy: {
      "/api": {
        target: "http://127.0.0.1:5000",
        changeOrigin: true,
      },
    },
  },
});

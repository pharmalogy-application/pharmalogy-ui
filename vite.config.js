import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const local = "http://localhost:5000";
const dev = "https://api.pharmalogy.co.in";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        target: local,
        changeOrigin: true,
        secure: false,
      },
    },
  },
});

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const local = "http://localhost:5000";
// const dev = "https://api.pharmalogy.co.in";
const dev = "https://pharmacy-inventory-io79.onrender.com";

// https://vite.dev/config/
// export default defineConfig({
//   plugins: [react(), tailwindcss()],
//   server: {
//     proxy: {
//       "/api": {
//         target: dev,
//         // changeOrigin: true,
//         secure: false,
//       },
//     },
//   },
// });

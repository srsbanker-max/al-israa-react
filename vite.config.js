import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5178,
    strictPort: true,
    // السماح بالوصول عبر النفق العام (Cloudflare) وأي نطاق خارجي
    allowedHosts: true,
  },
  preview: {
    host: true,
    port: 5178,
    strictPort: true,
    allowedHosts: true,
  },
});

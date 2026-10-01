import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/** اسم مجلد المشروع داخل C:\laragon\www (مثل al-israa-react-2) */
const projectDir = path.basename(path.dirname(fileURLToPath(import.meta.url)));

const apiProxy = {
  "/API": {
    target: "http://127.0.0.1",
    changeOrigin: true,
    secure: false,
    rewrite: (p) => `/${projectDir}${p}`,
  },
  "/uploads": {
    target: "http://127.0.0.1",
    changeOrigin: true,
    secure: false,
    rewrite: (p) => `/${projectDir}${p}`,
  },
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: "strip-crossorigin",
      transformIndexHtml(html) {
        return html.replace(/\s+crossorigin(?:="[^"]*")?/g, "");
      },
    },
  ],
  server: {
    host: true,
    port: 5178,
    strictPort: true,
    allowedHosts: true,
    proxy: apiProxy,
  },
  preview: {
    host: true,
    port: 5178,
    strictPort: true,
    allowedHosts: true,
    proxy: apiProxy,
  },
});

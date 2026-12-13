import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // "prompt": a new deploy waits for the user's reload, never mid-edit.
      registerType: "prompt",
      includeAssets: ["favicon.png", "apple-touch-icon.png"],
      manifest: {
        name: "Parts Manager",
        short_name: "Parts Manager",
        description: "Products, orders, inventory and channels in one place.",
        start_url: "/",
        scope: "/",
        display: "standalone",
        // Literal hex: manifests can't read CSS vars; matches light --bg.
        background_color: "#ffffff",
        theme_color: "#ffffff",
        icons: [
          { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "/icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      // PWA_DEV=true npm run dev:fe tests push locally; off so dev never caches.
      devOptions: { enabled: process.env.PWA_DEV === "true" },
      workbox: {
        // Push alerts: workbox has no handler of its own.
        importScripts: ["/push-sw.js"],
        // App shell only; help screenshots (14 MB) stay on nginx's own cache.
        globPatterns: ["**/*.{js,css,html,woff2}"],
        // The main chunk is ~3.2 MB, over Workbox's 2 MB default.
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: "/index.html",
        // Uploads and API downloads opened in a tab must reach the server.
        navigateFallbackDenylist: [/^\/api\//, /^\/uploads\//, /^\/help\//],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});

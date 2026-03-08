import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@shooptrax/shared": path.resolve(__dirname, "../../packages/shared/src/index.ts"),
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,svg,webmanifest}"],
        runtimeCaching: [
          {
            urlPattern: /\/collection$/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "api-collection" },
          },
          {
            urlPattern: /\/plays/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "api-plays" },
          },
          {
            urlPattern: /\/players$/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "api-players" },
          },
          {
            urlPattern: /\/stats$/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "api-stats" },
          },
          {
            urlPattern: /\/games\/browse/,
            handler: "StaleWhileRevalidate",
            options: { cacheName: "api-games-browse" },
          },
          {
            urlPattern: /\/bgg\/game\//,
            handler: "CacheFirst",
            options: {
              cacheName: "api-bgg-game",
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 7 },
            },
          },
        ],
      },
      manifest: {
        name: "Shooptrax",
        short_name: "Shooptrax",
        description: "Personal board game tracker",
        theme_color: "#2563EB",
        background_color: "#111827",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
    }),
  ],
  server: {
    proxy: {
      "/collection": "http://localhost:3000",
      "/plays": "http://localhost:3000",
      "/players": "http://localhost:3000",
      "/stats": "http://localhost:3000",
      "/games": "http://localhost:3000",
      "/bgg": "http://localhost:3000",
      "/sync": "http://localhost:3000",
      "/backup": "http://localhost:3000",
      "/health": "http://localhost:3000",
    },
  },
});

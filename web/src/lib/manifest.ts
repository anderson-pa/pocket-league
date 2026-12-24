import type { MetadataRoute } from "next";

export const appManifest = (name: string, startUrl: string): MetadataRoute.Manifest => ({
  id: startUrl,
  name,
  start_url: startUrl,
  scope: startUrl,
  display: "standalone",
  background_color: "#ffffff",
  theme_color: "#d40000",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
});

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Maison",
    short_name: "Maison",
    description: "Görevler, takvim, projeler ve günlük tek yerde.",
    lang: "tr",
    start_url: "/",
    display: "standalone",
    background_color: "#f1f3f1",
    theme_color: "#f1f3f1",
    icons: [
      { src: "/api/pwa-icon-192", sizes: "192x192", type: "image/png" },
      { src: "/icon", sizes: "512x512", type: "image/png" },
    ],
  };
}

import type { MetadataRoute } from "next";
import { messages } from "@/i18n";

const t = messages();

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: t.app.title,
    short_name: t.app.title,
    description: t.app.description,
    lang: "es",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#110f0e",
    theme_color: "#110f0e",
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
  };
}

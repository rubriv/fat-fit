import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FatFit — Repostería",
    short_name: "FatFit",
    description: "Pedidos, recetas, inventario y finanzas de tu repostería.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#fbf6ee",
    theme_color: "#fbf6ee",
    lang: "es-MX",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

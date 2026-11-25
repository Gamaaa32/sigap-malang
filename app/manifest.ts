import type { MetadataRoute } from "next";

/** Manifest PWA. /masuk mengalihkan pengguna yang sudah masuk ke beranda sesuai role. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SIGAP Malang",
    short_name: "SIGAP",
    description: "Koordinasi ambulans dan polisi untuk kecelakaan lalu lintas di Kota Malang.",
    lang: "id",
    start_url: "/masuk",
    scope: "/",
    display: "standalone",
    background_color: "#F5F4EF",
    theme_color: "#14181F",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

import type { NextConfig } from "next";

const HEADER_KEAMANAN = [
  // Dashboard tidak boleh dipasang di iframe situs lain (clickjacking).
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Tile OpenStreetMap mewajibkan Referer, jadi origin tetap dikirim.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "geolocation=(self), camera=(), microphone=(), payment=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // forbidden() untuk halaman 403 saat role tidak sesuai.
    authInterrupts: true,
  },
  async headers() {
    return [
      { source: "/:path*", headers: HEADER_KEAMANAN },
      {
        // Service worker harus selalu versi terbaru.
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

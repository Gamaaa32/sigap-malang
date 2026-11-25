import { ImageResponse } from "next/og";
import { GambarIkon } from "@/lib/ikon-sigap";

// Ikon PWA dan notifikasi, dibuat saat build: /icon/192, /icon/512, /icon/maskable, /icon/badge.
const IKON = {
  "192": { ukuran: 192, porsi: 0.86 },
  "512": { ukuran: 512, porsi: 0.86 },
  // Zona aman maskable: logo di dalam 80% tengah.
  maskable: { ukuran: 512, porsi: 0.62 },
  badge: { ukuran: 96, porsi: 1 },
} as const;

export function generateImageMetadata() {
  return Object.entries(IKON).map(([id, { ukuran }]) => ({
    id,
    alt: "SIGAP Malang",
    contentType: "image/png",
    size: { width: ukuran, height: ukuran },
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const kunci = String(await id);
  const { ukuran, porsi } = IKON[kunci as keyof typeof IKON] ?? IKON["192"];
  if (kunci === "badge") {
    // Badge Android memakai alpha saja: siluet putih di atas latar transparan.
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex" }}>
          <svg width={ukuran} height={ukuran} viewBox="0 0 44 44">
            <rect x="7" y="7" width="30" height="30" rx="4" transform="rotate(45 22 22)" fill="#fff" />
          </svg>
        </div>
      ),
      { width: ukuran, height: ukuran },
    );
  }
  return new ImageResponse(<GambarIkon ukuran={ukuran} porsi={porsi} />, { width: ukuran, height: ukuran });
}

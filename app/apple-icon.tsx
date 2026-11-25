import { ImageResponse } from "next/og";
import { GambarIkon } from "@/lib/ikon-sigap";

// Ikon layar utama iPhone.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(<GambarIkon ukuran={180} porsi={0.8} />, size);
}

import type { Metadata } from "next";
import { HalamanAuth } from "@/components/auth/HalamanAuth";

export const metadata: Metadata = { title: "Daftar | SIGAP Malang" };

export default function DaftarPage() {
  return <HalamanAuth mode="daftar" />;
}

import type { Metadata } from "next";
import { HalamanAuth } from "@/components/auth/HalamanAuth";

export const metadata: Metadata = { title: "Masuk | SIGAP Malang" };

export default function MasukPage() {
  return <HalamanAuth mode="masuk" />;
}

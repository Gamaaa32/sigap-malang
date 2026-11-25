"use client";

import { useRouter } from "next/navigation";
import { FormGantiSandi } from "@/components/FormGantiSandi";

/** Form di halaman /ganti-sandi: setelah berhasil langsung ke beranda sesuai role. */
export function GantiSandiHalaman({ email, sementara }: { email: string; sementara: boolean }) {
  const router = useRouter();
  return (
    <FormGantiSandi
      email={email}
      sementara={sementara}
      onBerhasil={(tujuan) => {
        router.replace(tujuan);
        router.refresh();
      }}
    />
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormGantiSandi } from "@/components/FormGantiSandi";

/** Ganti kata sandi dari halaman Akun petugas (form yang sama dengan /ganti-sandi). */
export function GantiSandi({ email }: { email: string }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [berhasil, setBerhasil] = useState(false);

  if (buka) {
    return (
      <div className="rounded-2xl border-[1.5px] border-garis-lembut p-3.5">
        <FormGantiSandi
          email={email}
          onBatal={() => setBuka(false)}
          onBerhasil={(tujuan) => {
            // Sesi baru gagal dibuat: kata sandi sudah berganti, jadi masuk ulang.
            if (tujuan === "/masuk") return router.replace("/masuk");
            setBuka(false);
            setBerhasil(true);
            router.refresh();
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {berhasil && (
        <p role="status" className="rounded-[10px] bg-tersedia-latar px-3.5 py-3 text-sm text-tersedia">
          Kata sandi berhasil diganti.
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          setBerhasil(false);
          setBuka(true);
        }}
        className="min-h-12 rounded-xl border-[1.5px] border-garis bg-permukaan font-bold text-ink hover:border-ink"
      >
        Ganti kata sandi
      </button>
    </div>
  );
}

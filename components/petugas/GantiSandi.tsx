"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormGantiSandi } from "@/components/FormGantiSandi";
import { Ikon } from "@/components/ui";

/** Ganti kata sandi dari halaman Akun petugas (form yang sama dengan /ganti-sandi). */
export function GantiSandi({ email }: { email: string }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [berhasil, setBerhasil] = useState(false);

  if (buka) {
    return (
      <div className="rounded-md border border-garis-lembut bg-permukaan-2 p-4">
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
        <p role="status" className="pesan pesan-sukses">
          Kata sandi berhasil diganti.
        </p>
      )}
      <button
        type="button"
        onClick={() => {
          setBerhasil(false);
          setBuka(true);
        }}
        className="btn btn-44 w-full"
      >
        <Ikon nama="kunci" ukuran={16} />
        Ganti kata sandi
      </button>
    </div>
  );
}

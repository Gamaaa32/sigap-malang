import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PanelTugas } from "@/components/petugas/PanelTugas";
import { requireRole } from "@/lib/auth";
import { ambilRsTerdekat, ambilTugasAktif, ambilTugasBaruSelesai, ambilUnit } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Tugas · SIGAP Malang" };

async function Isi() {
  const petugas = await requireRole("polisi", "ambulans");
  const unitId = petugas.unit_id!;
  const [unit, tugas] = await Promise.all([ambilUnit(unitId), ambilTugasAktif(unitId)]);
  if (!unit) return null;

  if (tugas) {
    const rs = unit.jenis === "ambulans" ? await ambilRsTerdekat(tugas.lat, tugas.lng) : [];
    return (
      <PanelTugas
        key={`${tugas.penugasan_id}-${tugas.status}`}
        tugas={tugas}
        jenis={unit.jenis}
        posisiUnit={unit.lat !== null && unit.lng !== null ? [unit.lat, unit.lng] : null}
        pilihanRs={rs}
      />
    );
  }

  const selesai = await ambilTugasBaruSelesai(unitId);
  return (
    <main className="flex flex-col gap-3.5 px-4 py-4">
      <div role="status" className="flex flex-col gap-1.5 rounded-2xl bg-tersedia-latar p-4 text-[#054F31]">
        <strong className="font-judul text-[24px] leading-tight uppercase [font-stretch:80%]">Tidak ada tugas aktif</strong>
        <span className="text-[15px]">
          {selesai
            ? `${selesai.kode_insiden} selesai${selesai.rumah_sakit ? `. Pasien diserahkan ke ${selesai.rumah_sakit}` : " dan lokasi sudah aman"}. Unit kembali tersedia untuk ditugaskan.`
            : "Tugas baru akan muncul di sini setelah admin menugaskan unitmu."}
        </span>
      </div>
      <Link href="/petugas/riwayat" className="flex min-h-12 items-center justify-center rounded-xl border-[1.5px] border-garis bg-permukaan font-bold text-ink no-underline">
        Lihat riwayat tugas
      </Link>
    </main>
  );
}

export default function TugasPage() {
  return (
    <Suspense fallback={<p className="px-4 py-5 text-redup">Memuat tugas…</p>}>
      <Isi />
    </Suspense>
  );
}

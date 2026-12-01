import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PanelTugas } from "@/components/petugas/PanelTugas";
import { requireRole } from "@/lib/auth";
import { cctvTerdekat } from "@/lib/queries/cctv";
import { ambilRsTerdekat, ambilTugasAktif, ambilTugasBaruSelesai, ambilUnit } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Tugas | SIGAP Malang" };

async function Isi() {
  const petugas = await requireRole("polisi", "ambulans");
  const unitId = petugas.unit_id!;
  const [unit, tugas] = await Promise.all([ambilUnit(unitId), ambilTugasAktif(unitId)]);
  if (!unit) return null;

  if (tugas) {
    const [rs, cctv] = await Promise.all([
      unit.jenis === "ambulans" ? ambilRsTerdekat(tugas.lat, tugas.lng) : [],
      cctvTerdekat(tugas.lat, tugas.lng).catch(() => []),
    ]);
    return (
      <PanelTugas
        key={`${tugas.penugasan_id}-${tugas.status}`}
        tugas={tugas}
        jenis={unit.jenis}
        posisiUnit={unit.lat !== null && unit.lng !== null ? [unit.lat, unit.lng] : null}
        pilihanRs={rs}
        cctv={cctv}
      />
    );
  }

  const selesai = await ambilTugasBaruSelesai(unitId);
  return (
    <main className="flex flex-col gap-3 p-4">
      <h1 className="t-title mt-1">Tugas</h1>
      <div role="status" className="pesan pesan-sukses">
        <span>
          <strong className="block">Tidak ada tugas aktif</strong>
          {selesai
            ? `${selesai.kode_insiden} selesai${selesai.rumah_sakit ? `. Pasien diserahkan ke ${selesai.rumah_sakit}` : " dan lokasi sudah aman"}. Unit kembali tersedia untuk ditugaskan.`
            : "Tugas baru akan muncul di sini setelah admin menugaskan unitmu."}
        </span>
      </div>
      <Link href="/petugas/riwayat" className="btn btn-44 w-full">
        Lihat riwayat tugas
      </Link>
    </main>
  );
}

export default function TugasPage() {
  return (
    <Suspense fallback={<p className="p-4 text-redup">Memuat tugas…</p>}>
      <Isi />
    </Suspense>
  );
}

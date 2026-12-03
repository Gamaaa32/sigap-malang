import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KartuLokasi, SakelarSiap } from "@/components/petugas/BerandaKlien";
import { KartuNotifikasi, KartuPasang } from "@/components/petugas/KartuNotifikasi";
import { CHIP_KEPARAHAN, LABEL_KEPARAHAN, LABEL_STATUS_TUGAS } from "@/components/petugas/tema";
import { Ikon } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { ambilRingkasanBulan, ambilTugasAktif, ambilUnit } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Beranda petugas | SIGAP Malang" };

async function Isi() {
  const petugas = await requireRole("polisi", "ambulans");
  const unitId = petugas.unit_id!;
  const [unit, tugas, bulan] = await Promise.all([ambilUnit(unitId), ambilTugasAktif(unitId), ambilRingkasanBulan(unitId)]);
  if (!unit) return null;
  const median = bulan.median_menit_tempuh === null ? "Belum ada" : `${Math.round(bulan.median_menit_tempuh)} mnt`;

  return (
    <main className="flex flex-col gap-3 p-4">
      <h1 className="sr-only">Beranda petugas {unit.kode_unit}</h1>
      {tugas ? (
        <section aria-labelledby="judul-tugas" className="kartu overflow-hidden">
          <div aria-hidden="true" className="h-1 bg-kuning" />
          <div className="flex flex-col gap-2 px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-teks-2">Tugas aktif</span>
              <span className={`badge ${CHIP_KEPARAHAN[tugas.tingkat_keparahan]}`}>{LABEL_KEPARAHAN[tugas.tingkat_keparahan]}</span>
            </div>
            <h2 id="judul-tugas" className="t-subtitle">
              {tugas.jenis_kejadian}
            </h2>
            <p className="text-xs text-redup">
              <span className="font-mono">{tugas.kode_insiden}</span>, {tugas.alamat ? `${tugas.alamat}, ` : ""}
              {tugas.kelurahan}
            </p>
            <p className="text-xs">
              Status: <strong>{LABEL_STATUS_TUGAS[tugas.status]}</strong>
            </p>
            <Link href="/petugas/tugas" className="btn btn-primer btn-lg btn-44 mt-2 w-full">
              Buka tugas
              <Ikon nama="panah" ukuran={16} />
            </Link>
          </div>
        </section>
      ) : (
        <section className="kartu px-5 py-4">
          <h2 className="font-semibold">Tidak ada tugas aktif</h2>
          <p className="text-xs text-redup">Tugas baru akan muncul di sini. Halaman disegarkan otomatis tiap 20 detik selama terbuka.</p>
        </section>
      )}

      <SakelarSiap nama={petugas.nama} status={unit.status} adaTugas={tugas !== null} />
      <div className="kartu muncul-gulir divide-y divide-garis-lembut">
        <KartuNotifikasi />
        <KartuLokasi terakhirDiServer={unit.lokasi_diperbarui_at ? unit.lokasi_diperbarui_at.toISOString() : null} />
        <KartuPasang />
      </div>

      <section aria-labelledby="judul-bulan" className="kartu muncul-gulir flex flex-col gap-2 px-5 py-4">
        <h2 id="judul-bulan" className="t-section">
          Bulan ini
        </h2>
        <dl className="grid grid-cols-2 gap-2">
          <div className="rounded-md bg-permukaan-2 px-3 py-2.5">
            <dt className="text-xs text-redup">Tugas selesai</dt>
            <dd className="t-title tabular-nums">{bulan.tugas_selesai}</dd>
          </div>
          <div className="rounded-md bg-permukaan-2 px-3 py-2.5">
            <dt className="text-xs text-redup">Median sampai lokasi</dt>
            <dd className="t-title tabular-nums">{median}</dd>
          </div>
        </dl>
      </section>
    </main>
  );
}

export default function BerandaPetugas() {
  return (
    <Suspense fallback={<p className="p-4 text-redup">Memuat beranda…</p>}>
      <Isi />
    </Suspense>
  );
}

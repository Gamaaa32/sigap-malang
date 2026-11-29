import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KartuLokasi, SakelarSiap } from "@/components/petugas/BerandaKlien";
import { KartuNotifikasi, KartuPasang } from "@/components/petugas/KartuNotifikasi";
import { CHIP_KEPARAHAN, LABEL_STATUS_TUGAS, TEMA } from "@/components/petugas/tema";
import { requireRole } from "@/lib/auth";
import { ambilRingkasanBulan, ambilTugasAktif, ambilUnit } from "@/lib/queries/petugas";

export const metadata: Metadata = { title: "Beranda petugas · SIGAP Malang" };

async function Isi() {
  const petugas = await requireRole("polisi", "ambulans");
  const unitId = petugas.unit_id!;
  const [unit, tugas, bulan] = await Promise.all([ambilUnit(unitId), ambilTugasAktif(unitId), ambilRingkasanBulan(unitId)]);
  if (!unit) return null;
  const tema = TEMA[unit.jenis];

  return (
    <main className="flex flex-col gap-3.5 px-4 py-4">
      <h1 className="sr-only">Beranda petugas {unit.kode_unit}</h1>
      {tugas ? (
        <Link href="/petugas/tugas" className="flex flex-col gap-1.5 rounded-2xl bg-ink p-4 text-permukaan no-underline">
          <span className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold tracking-[0.08em] text-kuning">TUGAS AKTIF</span>
            <span className={`rounded-md px-2 py-0.5 text-xs font-extrabold uppercase ${CHIP_KEPARAHAN[tugas.tingkat_keparahan]}`}>
              {tugas.tingkat_keparahan}
            </span>
          </span>
          <strong className="font-judul text-[26px] leading-tight [font-stretch:85%]">{tugas.jenis_kejadian}</strong>
          <span className="text-sm text-[#C9CED6]">
            <span className="font-mono">{tugas.kode_insiden}</span> · {tugas.alamat ? `${tugas.alamat}, ` : ""}
            {tugas.kelurahan} · status: {LABEL_STATUS_TUGAS[tugas.status].toLowerCase()}
          </span>
          <span className="mt-1 inline-flex min-h-12 items-center justify-center rounded-xl bg-kuning font-judul text-lg font-extrabold text-ink uppercase [font-stretch:85%]">
            Buka tugas
          </span>
        </Link>
      ) : (
        <div className="flex flex-col gap-1 rounded-2xl bg-permukaan p-4">
          <strong>Tidak ada tugas aktif</strong>
          <span className="text-sm text-redup">
            Tugas baru akan muncul di sini. Halaman disegarkan otomatis tiap 20 detik selama terbuka.
          </span>
        </div>
      )}

      <SakelarSiap status={unit.status} adaTugas={tugas !== null} />
      <KartuNotifikasi />
      <KartuPasang />
      <KartuLokasi terakhirDiServer={unit.lokasi_diperbarui_at ? unit.lokasi_diperbarui_at.toISOString() : null} />

      <section aria-labelledby="judul-bulan" className="muncul-gulir flex flex-col gap-2 rounded-2xl bg-permukaan p-4">
        <h2 id="judul-bulan" className="text-xs font-extrabold tracking-[0.08em] text-redup">
          BULAN INI
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col rounded-xl bg-latar p-3">
            <span className="text-[13px] text-redup">Tugas selesai</span>
            <strong className={`font-judul text-[30px] leading-tight [font-stretch:85%] ${tema.teks}`}>{bulan.tugas_selesai}</strong>
          </div>
          <div className="flex flex-col rounded-xl bg-latar p-3">
            <span className="text-[13px] text-redup">Median sampai lokasi</span>
            <strong className={`font-judul text-[30px] leading-tight [font-stretch:85%] ${tema.teks}`}>
              {bulan.median_menit_tempuh === null ? "—" : `${Math.round(bulan.median_menit_tempuh)} mnt`}
            </strong>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function BerandaPetugas() {
  return (
    <Suspense fallback={<p className="px-4 py-5 text-redup">Memuat beranda…</p>}>
      <Isi />
    </Suspense>
  );
}

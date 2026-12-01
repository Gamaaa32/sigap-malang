import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Ikon } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { laporanMilik, type LaporanSaya, type StatusWarga } from "@/lib/queries/laporan";

export const metadata: Metadata = { title: "Laporanku | SIGAP Malang" };

const CHIP: Record<StatusWarga, { label: string; kelas: string }> = {
  diterima: { label: "Diterima", kelas: "badge-kuning" },
  diverifikasi: { label: "Diverifikasi", kelas: "badge-teal" },
  ditangani: { label: "Ditangani", kelas: "badge-peringatan" },
  selesai: { label: "Selesai", kelas: "badge-ok" },
  digabung: { label: "Digabung", kelas: "" },
  ditolak: { label: "Ditolak", kelas: "badge-bahaya" },
};

const fmtJam = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });
const fmtTgl = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
const fmtHari = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" });

function waktu(d: Date) {
  const hariIni = fmtHari.format(new Date()) === fmtHari.format(d);
  return `${hariIni ? "Hari ini" : fmtTgl.format(d)} ${fmtJam.format(d)}`;
}

function selisihMenit(a: Date, b: Date) {
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 60000));
}

function keterangan(l: LaporanSaya): string {
  switch (l.status_warga) {
    case "diterima":
      return "Menunggu verifikasi operator.";
    case "diverifikasi":
      return "Sudah diverifikasi operator. Unit sedang disiapkan.";
    case "ditangani":
      return l.waktu_unit_tiba
        ? `Unit ${l.unit.join(", ")} sudah di lokasi, ${selisihMenit(l.waktu_masuk, l.waktu_unit_tiba)} menit setelah laporan masuk.`
        : `Unit ${l.unit.join(", ")} sudah dikirim ke lokasi.`;
    case "selesai":
      return l.waktu_unit_tiba
        ? `Penanganan selesai. Unit pertama tiba ${selisihMenit(l.waktu_masuk, l.waktu_unit_tiba)} menit setelah laporan masuk.`
        : "Penanganan selesai.";
    case "digabung":
      return "Kejadian yang sama sudah dilaporkan warga lain. Terima kasih.";
    case "ditolak":
      return "Laporan tidak dapat diverifikasi operator.";
  }
}

function judul(l: LaporanSaya) {
  const d = l.deskripsi.trim();
  return d.length > 70 ? `${d.slice(0, 67)}…` : d;
}

async function Daftar() {
  const user = await requireRole("user");
  const laporan = await laporanMilik(user.id);

  if (laporan.length === 0) {
    return (
      <div className="kartu flex flex-col items-start gap-3 px-5 py-6">
        <p>Kamu belum pernah mengirim laporan.</p>
        <Link href="/lapor" className="btn btn-primer btn-44">
          <Ikon nama="tambah" ukuran={16} />
          Kirim laporan pertama
        </Link>
      </div>
    );
  }

  return (
    <>
      <p className="-mt-3 mb-4 text-redup">{laporan.length} laporan, terbaru di atas</p>
      <ul className="kartu overflow-hidden">
        {laporan.map((l) => {
          const chip = CHIP[l.status_warga];
          const rincian = [waktu(l.waktu_masuk), l.kelurahan ?? "Lokasi menunggu verifikasi", l.jenis].filter(Boolean).join(", ");
          return (
            <li key={l.id} className="border-t border-garis-lembut first:border-t-0">
              <article className="muncul-gulir flex flex-col gap-1 px-5 py-4" aria-labelledby={`lpr-${l.id}`}>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[13px] text-redup">{l.kode}</span>
                  <span className={`badge ${chip.kelas}`}>{chip.label}</span>
                </div>
                <h2 id={`lpr-${l.id}`} className="font-semibold">
                  {judul(l)}
                </h2>
                <span className="text-xs text-redup">{rincian}</span>
                <span className="text-xs">{keterangan(l)}</span>
              </article>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export default function LaporankuPage() {
  return (
    <main className="mx-auto w-full max-w-[800px]">
      <div className="flex items-end justify-between gap-4 pt-5 pb-5 sm:pt-7">
        <h1 className="t-display">Laporanku</h1>
        <Link href="/lapor" className="btn btn-primer btn-44">
          <Ikon nama="tambah" ukuran={16} />
          Laporan baru
        </Link>
      </div>
      <Suspense fallback={<p className="text-redup">Memuat laporan…</p>}>
        <Daftar />
      </Suspense>
    </main>
  );
}

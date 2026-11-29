import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { laporanMilik, type LaporanSaya, type StatusWarga } from "@/lib/queries/laporan";

export const metadata: Metadata = { title: "Laporanku · SIGAP Malang" };

const CHIP: Record<StatusWarga, { label: string; kelas: string }> = {
  diterima: { label: "Diterima", kelas: "bg-polisi-latar text-polisi" },
  diverifikasi: { label: "Diverifikasi", kelas: "bg-ambulans-latar text-ambulans" },
  ditangani: { label: "Ditangani", kelas: "bg-sedang-latar text-sedang" },
  selesai: { label: "Selesai", kelas: "bg-tersedia-latar text-tersedia" },
  digabung: { label: "Digabung", kelas: "bg-[#E7E5DD] text-[#3A404A]" },
  ditolak: { label: "Ditolak", kelas: "bg-berat-latar text-berat" },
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
      <div className="flex flex-col gap-3 rounded-[14px] bg-permukaan p-5">
        <p>Kamu belum pernah mengirim laporan.</p>
        <Link href="/lapor" className="font-bold">
          Kirim laporan pertama
        </Link>
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {laporan.map((l) => {
        const chip = CHIP[l.status_warga];
        return (
          <li key={l.id}>
            <article className="muncul-gulir flex flex-col gap-1.5 rounded-[14px] bg-permukaan p-3.5" aria-labelledby={`lpr-${l.id}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[13px] font-bold text-redup">{l.kode}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${chip.kelas}`}>{chip.label}</span>
              </div>
              <strong id={`lpr-${l.id}`} className="text-[15px]">
                {judul(l)}
              </strong>
              <span className="text-[13px] text-redup">
                {waktu(l.waktu_masuk)} · {l.kelurahan ?? "Lokasi menunggu verifikasi"}
                {l.jenis ? ` · ${l.jenis}` : ""}
              </span>
              <span className="text-[13px] text-[#3A404A]">{keterangan(l)}</span>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

export default function LaporankuPage() {
  return (
    <main className="flex w-full flex-col gap-3 px-4 py-5 lg:mx-auto lg:max-w-[640px]">
      <h1 className="mb-1 font-judul text-[34px] leading-none font-black uppercase [font-stretch:78%]">Laporanku</h1>
      <Suspense fallback={<p className="text-redup">Memuat laporan…</p>}>
        <Daftar />
      </Suspense>
    </main>
  );
}

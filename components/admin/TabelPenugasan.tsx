"use client";

import { useState } from "react";
import { kirimJson, menitSejak } from "@/components/admin/kirim";
import type { PenugasanAktif } from "@/lib/queries/dispatch";

const STATUS: Record<PenugasanAktif["status"], { label: string; kelas: string }> = {
  ditugaskan: { label: "Ditugaskan", kelas: "badge-kuning" },
  berangkat: { label: "Berangkat", kelas: "badge-peringatan" },
  di_lokasi: { label: "Di lokasi", kelas: "badge-teal" },
};

/** 75 menit jadi "1 jam 15 mnt", 3 hari lebih jadi "3 hari 2 jam". */
function durasi(menit: number) {
  if (menit < 60) return `${menit} mnt`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam ${menit % 60} mnt`;
  return `${Math.floor(jam / 24)} hari ${jam % 24} jam`;
}

export function TabelPenugasan({
  daftar,
  sekarang,
  onBerubah,
}: {
  daftar: PenugasanAktif[];
  sekarang: number;
  onBerubah: (pesan: string) => void;
}) {
  const [konfirmasi, setKonfirmasi] = useState<number | null>(null);
  const [sibuk, setSibuk] = useState<number | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  async function batalkan(p: PenugasanAktif) {
    setSibuk(p.penugasan_id);
    setGalat(null);
    try {
      await kirimJson(`/api/admin/penugasan/${p.penugasan_id}/batal`);
      setKonfirmasi(null);
      onBerubah(`Penugasan ${p.kode_unit} dibatalkan. Unit kembali tersedia.`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal membatalkan.");
    } finally {
      setSibuk(null);
    }
  }

  return (
    <section aria-labelledby="judul-aktif" className="kartu min-w-0">
      <div className="kartu-kepala">
        <h2 id="judul-aktif" className="t-section">
          Penugasan aktif
        </h2>
        <span className="badge tabular-nums">{daftar.length}</span>
      </div>
      {galat && (
        <p role="alert" className="px-5 pt-3 text-xs text-berat">
          {galat}
        </p>
      )}
      {daftar.length === 0 ? (
        <p className="px-5 py-4 text-redup">Tidak ada unit yang sedang bertugas.</p>
      ) : (
        <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel penugasan aktif, geser ke samping">
          <table className="tabel min-w-[680px]">
            <thead>
              <tr>
                <th scope="col" className="pl-5!">Unit</th>
                <th scope="col">Insiden</th>
                <th scope="col">Status</th>
                <th scope="col">Sejak ditugaskan</th>
                <th scope="col">Rumah sakit</th>
                <th scope="col"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((p) => {
                const st = STATUS[p.status];
                return (
                  <tr key={p.penugasan_id}>
                    <td className="pl-5! font-mono whitespace-nowrap">{p.kode_unit}</td>
                    <td>
                      <span className="font-mono">INS-{String(p.insiden_id).padStart(4, "0")}</span>
                      <span className="block text-xs text-redup">
                        {p.jenis_kejadian}, {p.tingkat_keparahan}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${st.kelas}`}>{st.label}</span>
                    </td>
                    <td className="whitespace-nowrap tabular-nums">{durasi(menitSejak(p.waktu_ditugaskan, sekarang))}</td>
                    <td className={p.rumah_sakit_tujuan ? "" : "text-redup"}>{p.rumah_sakit_tujuan ?? "Belum ada"}</td>
                    <td className="pr-3! text-right whitespace-nowrap">
                      {konfirmasi === p.penugasan_id ? (
                        <span className="inline-flex gap-1">
                          <button
                            type="button"
                            disabled={sibuk !== null}
                            onClick={() => batalkan(p)}
                            className="btn btn-44 border-transparent bg-berat text-white hover:bg-[#a50d1a] hover:text-white"
                          >
                            {sibuk === p.penugasan_id ? "Memproses…" : "Ya, batalkan"}
                          </button>
                          <button type="button" onClick={() => setKonfirmasi(null)} className="btn btn-44">
                            Tidak
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setKonfirmasi(p.penugasan_id)}
                          aria-label={`Batalkan penugasan ${p.kode_unit}`}
                          className="btn btn-bahaya btn-44"
                        >
                          Batalkan
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

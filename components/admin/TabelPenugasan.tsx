"use client";

import { useState } from "react";
import { kirimJson, menitSejak } from "@/components/admin/kirim";
import type { PenugasanAktif } from "@/lib/queries/dispatch";

const STATUS: Record<PenugasanAktif["status"], { label: string; kelas: string }> = {
  ditugaskan: { label: "Ditugaskan", kelas: "bg-polisi-latar text-polisi" },
  berangkat: { label: "Berangkat", kelas: "bg-sedang-latar text-sedang" },
  di_lokasi: { label: "Di lokasi", kelas: "bg-tersedia-latar text-tersedia" },
};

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
    <section aria-labelledby="judul-aktif" className="flex min-w-0 flex-col gap-3 rounded-[18px] bg-permukaan p-4">
      <h2 id="judul-aktif" className="font-judul text-xl font-extrabold uppercase [font-stretch:85%]">
        Penugasan aktif
      </h2>
      {galat && (
        <p role="alert" className="text-sm text-berat">
          {galat}
        </p>
      )}
      {daftar.length === 0 ? (
        <p className="text-redup">Tidak ada unit yang sedang bertugas.</p>
      ) : (
        <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel penugasan aktif, geser ke samping">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-garis-lembut text-xs tracking-[0.06em] text-redup">
                <th scope="col" className="py-2 pr-3 font-extrabold">UNIT</th>
                <th scope="col" className="py-2 pr-3 font-extrabold">INSIDEN</th>
                <th scope="col" className="py-2 pr-3 font-extrabold">STATUS</th>
                <th scope="col" className="py-2 pr-3 font-extrabold">SEJAK DITUGASKAN</th>
                <th scope="col" className="py-2 pr-3 font-extrabold">RUMAH SAKIT</th>
                <th scope="col" className="py-2 font-extrabold"><span className="sr-only">Aksi</span></th>
              </tr>
            </thead>
            <tbody>
              {daftar.map((p) => {
                const st = STATUS[p.status];
                return (
                  <tr key={p.penugasan_id} className="border-b border-garis-lembut last:border-0">
                    <td className="py-2 pr-3 font-mono font-bold">{p.kode_unit}</td>
                    <td className="py-2 pr-3">
                      <span className="font-mono">INS-{String(p.insiden_id).padStart(4, "0")}</span>
                      <span className="block text-xs text-redup">
                        {p.jenis_kejadian} · {p.tingkat_keparahan}
                      </span>
                    </td>
                    <td className="py-2 pr-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${st.kelas}`}>{st.label}</span>
                    </td>
                    <td className="py-2 pr-3 font-mono">{menitSejak(p.waktu_ditugaskan, sekarang)} mnt</td>
                    <td className="py-2 pr-3">{p.rumah_sakit_tujuan ?? "—"}</td>
                    <td className="py-2 text-right">
                      {konfirmasi === p.penugasan_id ? (
                        <span className="inline-flex gap-1">
                          <button
                            type="button"
                            disabled={sibuk !== null}
                            onClick={() => batalkan(p)}
                            className="min-h-11 rounded-lg bg-berat px-3 text-xs font-bold text-permukaan disabled:opacity-60"
                          >
                            {sibuk === p.penugasan_id ? "Memproses…" : "Ya, batalkan"}
                          </button>
                          <button type="button" onClick={() => setKonfirmasi(null)} className="min-h-11 rounded-lg border border-garis px-3 text-xs font-bold">
                            Tidak
                          </button>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setKonfirmasi(p.penugasan_id)}
                          aria-label={`Batalkan penugasan ${p.kode_unit}`}
                          className="min-h-11 rounded-lg px-3 text-xs font-bold text-berat hover:underline"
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

"use client";

import { useState, type FormEvent } from "react";
import { kirimJson } from "@/components/admin/kirim";
import type { LaporanAntre, Wilayah } from "@/lib/queries/dispatch";

type Props = {
  laporan: LaporanAntre;
  jenis: { id: number; nama: string }[];
  wilayah: Wilayah[];
  onTerverifikasi: (insidenId: number, kode: string) => void;
  onSelesai: (judul: string, teks: string) => void;
};

const KEPARAHAN = [
  { nilai: "ringan", label: "Ringan", aktif: "border-ringan bg-ringan-latar text-ringan" },
  { nilai: "sedang", label: "Sedang", aktif: "border-sedang bg-sedang-latar text-sedang" },
  { nilai: "berat", label: "Berat", aktif: "border-berat bg-berat-latar text-berat" },
] as const;

const kelasInput = "input input-44 font-normal";

export function PanelVerifikasi({ laporan, jenis, wilayah, onTerverifikasi, onSelesai }: Props) {
  const [jenisId, setJenisId] = useState<number | "">(laporan.jenis_kejadian_id ?? "");
  const [keparahan, setKeparahan] = useState<"ringan" | "sedang" | "berat" | null>(null);
  const [korban, setKorban] = useState(String(laporan.perkiraan_korban ?? 0));
  const [wilayahId, setWilayahId] = useState<number | "">("");
  const [alamat, setAlamat] = useState("");
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [konfirmasiTolak, setKonfirmasiTolak] = useState(false);
  const dup = laporan.duplikat[0];

  const perKecamatan = wilayah.reduce<Record<string, Wilayah[]>>((acc, w) => {
    (acc[w.kecamatan] ??= []).push(w);
    return acc;
  }, {});

  async function jalankan(nama: string, aksi: () => Promise<void>) {
    setGalat(null);
    setSibuk(nama);
    try {
      await aksi();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSibuk(null);
    }
  }

  function verifikasi(e: FormEvent) {
    e.preventDefault();
    if (jenisId === "") return setGalat("Pilih jenis kejadian.");
    if (!keparahan) return setGalat("Pilih tingkat keparahan.");
    if (wilayahId === "") return setGalat("Pilih kelurahan lokasi kejadian.");
    const n = Number(korban);
    if (!Number.isInteger(n) || n < 0) return setGalat("Jumlah korban harus bilangan bulat 0 atau lebih.");
    void jalankan("verifikasi", async () => {
      const r = await kirimJson<{ insiden_id: number; kode: string }>(`/api/admin/laporan/${laporan.id}/verifikasi`, "POST", {
        jenis_kejadian_id: jenisId,
        tingkat_keparahan: keparahan,
        jumlah_korban: n,
        wilayah_id: wilayahId,
        alamat: alamat.trim() || null,
      });
      onTerverifikasi(r.insiden_id, r.kode);
    });
  }

  return (
    <form className="flex flex-col gap-3.5" onSubmit={verifikasi} noValidate>
      <p className="rounded-md bg-permukaan-2 px-3 py-2.5">
        “{laporan.deskripsi}”
        <br />
        <span className="text-xs text-redup">
          {laporan.sumber === "112" ? `Panggilan 112${laporan.no_hp_pelapor ? ` dari ${laporan.no_hp_pelapor}` : ""}` : laporan.pelapor}
          {", "}
          <span className="font-mono">
            {laporan.lat.toFixed(5)}, {laporan.lng.toFixed(5)}
          </span>
          {laporan.perkiraan_korban !== null && `, perkiraan korban ${laporan.perkiraan_korban}`}
        </span>
      </p>

      {dup && (
        <p className="pesan pesan-peringatan">
          Kemungkinan sama dengan <strong className="font-mono">{dup.kode}</strong> (sekitar {Math.round(dup.jarak_km * 1000)} m).
          Periksa sebelum membuat insiden baru.
        </p>
      )}

      <label className="label flex flex-col gap-1">
        Jenis kejadian
        <select value={jenisId} onChange={(e) => setJenisId(e.target.value ? Number(e.target.value) : "")} className={kelasInput}>
          <option value="">Pilih jenis kejadian</option>
          {jenis.map((j) => (
            <option key={j.id} value={j.id}>
              {j.nama}
            </option>
          ))}
        </select>
      </label>

      <fieldset className="flex flex-col gap-1.5">
        <legend className="label mb-1.5">Tingkat keparahan</legend>
        <div className="grid grid-cols-3 gap-2">
          {KEPARAHAN.map((k) => (
            <label key={k.nilai}>
              <input
                type="radio"
                name={`keparahan-${laporan.id}`}
                className="peer sr-only"
                checked={keparahan === k.nilai}
                onChange={() => setKeparahan(k.nilai)}
              />
              <span
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded border peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-fokus ${
                  keparahan === k.nilai ? k.aktif : "border-garis bg-permukaan text-ink"
                }`}
              >
                {k.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-[110px_minmax(0,1fr)] gap-2">
        <label className="label flex flex-col gap-1">
          Jumlah korban
          <input type="number" min={0} inputMode="numeric" value={korban} onChange={(e) => setKorban(e.target.value)} className={kelasInput} />
        </label>
        <label className="label flex flex-col gap-1">
          Kelurahan
          <select value={wilayahId} onChange={(e) => setWilayahId(e.target.value ? Number(e.target.value) : "")} className={kelasInput}>
            <option value="">Pilih kelurahan</option>
            {Object.entries(perKecamatan).map(([kec, daftar]) => (
              <optgroup key={kec} label={`Kecamatan ${kec}`}>
                {daftar.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.kelurahan}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      </div>

      <label className="label flex flex-col gap-1">
        Alamat atau ruas jalan (opsional)
        <input type="text" maxLength={200} value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Contoh: Jl. MT Haryono, depan kampus" className={kelasInput} />
      </label>

      {galat && (
        <p role="alert" className="pesan pesan-bahaya">
          {galat}
        </p>
      )}

      <button
        type="submit"
        disabled={sibuk !== null}
        className="btn btn-primer btn-lg btn-44 w-full"
      >
        {sibuk === "verifikasi" ? "Memproses…" : "Jadikan insiden baru"}
      </button>

      {dup && (
        <button
          type="button"
          disabled={sibuk !== null}
          onClick={() =>
            void jalankan("gabung", async () => {
              await kirimJson(`/api/admin/laporan/${laporan.id}/gabung`, "POST", { insiden_id: dup.insiden_id });
              onSelesai("Laporan digabung", `${laporan.kode} ditandai sebagai duplikat ${dup.kode}.`);
            })
          }
          className="btn btn-44 w-full"
        >
          {sibuk === "gabung" ? "Memproses…" : `Gabungkan ke ${dup.kode}`}
        </button>
      )}

      {konfirmasiTolak ? (
        <div className="flex flex-col gap-2 rounded border border-berat-garis bg-berat-latar p-3">
          <span>Tolak {laporan.kode}? Warga akan melihat status Ditolak.</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={sibuk !== null}
              onClick={() =>
                void jalankan("tolak", async () => {
                  await kirimJson(`/api/admin/laporan/${laporan.id}/tolak`);
                  onSelesai("Laporan ditolak", `${laporan.kode} ditolak.`);
                })
              }
              className="btn btn-44 border-transparent bg-berat text-white hover:bg-[#a50d1a] hover:text-white"
            >
              {sibuk === "tolak" ? "Memproses…" : "Ya, tolak"}
            </button>
            <button type="button" onClick={() => setKonfirmasiTolak(false)} className="btn btn-44">
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setKonfirmasiTolak(true)}
          className="btn btn-bahaya btn-44 self-center"
        >
          Tolak laporan
        </button>
      )}
    </form>
  );
}

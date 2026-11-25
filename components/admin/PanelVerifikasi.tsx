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

const kelasInput = "min-h-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3 text-[15px] font-normal text-ink";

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
      <p className="rounded-xl bg-latar p-3 leading-snug">
        “{laporan.deskripsi}”
        <br />
        <span className="text-[13px] text-redup">
          {laporan.sumber === "112" ? `Panggilan 112${laporan.no_hp_pelapor ? ` · ${laporan.no_hp_pelapor}` : ""}` : laporan.pelapor}
          {" · "}
          <span className="font-mono">
            {laporan.lat.toFixed(5)}, {laporan.lng.toFixed(5)}
          </span>
          {laporan.perkiraan_korban !== null && ` · perkiraan korban ${laporan.perkiraan_korban}`}
        </span>
      </p>

      {dup && (
        <p className="rounded-xl border-[1.5px] border-[#F5C26B] bg-sedang-latar p-3 text-sm text-sedang">
          Kemungkinan sama dengan <strong className="font-mono">{dup.kode}</strong> (sekitar {Math.round(dup.jarak_km * 1000)} m).
          Periksa sebelum membuat insiden baru.
        </p>
      )}

      <label className="flex flex-col gap-1.5 text-sm font-bold">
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
        <legend className="mb-1.5 text-sm font-bold">Tingkat keparahan</legend>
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
                className={`flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] border-[1.5px] text-sm font-bold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fokus ${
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
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Jumlah korban
          <input type="number" min={0} inputMode="numeric" value={korban} onChange={(e) => setKorban(e.target.value)} className={kelasInput} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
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

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Alamat atau ruas jalan (opsional)
        <input type="text" maxLength={200} value={alamat} onChange={(e) => setAlamat(e.target.value)} placeholder="Contoh: Jl. MT Haryono, depan kampus" className={kelasInput} />
      </label>

      {galat && (
        <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3 py-2.5 text-sm text-[#7A271A]">
          {galat}
        </p>
      )}

      <button
        type="submit"
        disabled={sibuk !== null}
        className="min-h-[52px] rounded-xl bg-ink font-judul text-[17px] font-extrabold text-kuning uppercase [font-stretch:85%] hover:bg-[#2A303B] disabled:opacity-60"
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
          className="min-h-12 rounded-xl border-[1.5px] border-garis bg-permukaan font-bold text-ink hover:border-ink disabled:opacity-60"
        >
          {sibuk === "gabung" ? "Memproses…" : `Gabungkan ke ${dup.kode}`}
        </button>
      )}

      {konfirmasiTolak ? (
        <div className="flex flex-col gap-2 rounded-xl border-[1.5px] border-[#F4B4AE] p-3">
          <span className="text-sm">Tolak {laporan.kode}? Warga akan melihat status Ditolak.</span>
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
              className="min-h-11 rounded-[10px] bg-berat font-bold text-permukaan disabled:opacity-60"
            >
              {sibuk === "tolak" ? "Memproses…" : "Ya, tolak"}
            </button>
            <button type="button" onClick={() => setKonfirmasiTolak(false)} className="min-h-11 rounded-[10px] border-[1.5px] border-garis font-bold">
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setKonfirmasiTolak(true)}
          className="min-h-11 self-center px-3 font-bold text-berat underline-offset-2 hover:underline"
        >
          Tolak laporan
        </button>
      )}
    </form>
  );
}

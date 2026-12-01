"use client";

import dynamic from "next/dynamic";
import { useState, type FormEvent } from "react";
import { kirimJson } from "@/components/admin/kirim";
import { dalamMalang, PUSAT_MALANG } from "@/lib/validasi-laporan";

const PetaPilihLokasi = dynamic(() => import("@/components/peta/PetaPilihLokasi"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-redup">Memuat peta…</div>,
});

const kelasInput = "input input-44 font-normal";

export function FormLaporan112({
  jenis,
  onTersimpan,
  onBatal,
}: {
  jenis: { id: number; nama: string }[];
  onTersimpan: (laporanId: number, kode: string) => void;
  onBatal: () => void;
}) {
  const [posisi, setPosisi] = useState<[number, number]>(PUSAT_MALANG);
  const [hp, setHp] = useState("");
  const [jenisId, setJenisId] = useState<number | "">("");
  const [korban, setKorban] = useState("0");
  const [deskripsi, setDeskripsi] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (!dalamMalang(posisi[0], posisi[1])) return setGalat("Lokasi berada di luar Kota Malang.");
    setGalat(null);
    setSibuk(true);
    try {
      const r = await kirimJson<{ id: number; kode: string }>("/api/admin/laporan", "POST", {
        lat: Number(posisi[0].toFixed(6)),
        lng: Number(posisi[1].toFixed(6)),
        no_hp_pelapor: hp.trim() || null,
        jenis_kejadian_id: jenisId === "" ? null : jenisId,
        perkiraan_korban: Number(korban),
        deskripsi: deskripsi.trim(),
      });
      onTersimpan(r.id, r.kode);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan laporan.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={simpan} noValidate>
      <div className="flex flex-col gap-1.5">
        <span className="label">Lokasi kejadian</span>
        <div className="h-[200px] overflow-hidden rounded-lg bg-[#eef0ec]">
          <PetaPilihLokasi posisi={posisi} bisaDiubah onUbah={(lat, lng) => setPosisi([lat, lng])} kunciPusat={0} />
        </div>
        <span className="text-xs text-redup">
          Ketuk peta atau geser penanda. <span className="font-mono">{posisi[0].toFixed(5)}, {posisi[1].toFixed(5)}</span>
        </span>
      </div>
      <label className="label flex flex-col gap-1">
        Nomor HP penelepon (opsional)
        <input type="tel" inputMode="tel" autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} placeholder="0812-3456-7890" className={kelasInput} />
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_100px] gap-2">
        <label className="label flex flex-col gap-1">
          Jenis kejadian
          <select value={jenisId} onChange={(e) => setJenisId(e.target.value ? Number(e.target.value) : "")} className={kelasInput}>
            <option value="">Belum jelas</option>
            {jenis.map((j) => (
              <option key={j.id} value={j.id}>
                {j.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="label flex flex-col gap-1">
          Korban
          <input type="number" min={0} value={korban} onChange={(e) => setKorban(e.target.value)} className={kelasInput} />
        </label>
      </div>
      <label className="label flex flex-col gap-1">
        Keterangan dari penelepon
        <textarea rows={3} maxLength={500} value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} className="input font-normal" />
      </label>
      {galat && (
        <p role="alert" className="pesan pesan-bahaya">
          {galat}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onBatal} className="btn btn-44">
          Batal
        </button>
        <button type="submit" disabled={sibuk} className="btn btn-primer btn-44">
          {sibuk ? "Menyimpan…" : "Simpan laporan 112"}
        </button>
      </div>
    </form>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useState, type FormEvent } from "react";
import { kirimJson } from "@/components/admin/kirim";
import { dalamMalang, PUSAT_MALANG } from "@/lib/validasi-laporan";

const PetaPilihLokasi = dynamic(() => import("@/components/peta/PetaPilihLokasi"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-redup">Memuat peta…</div>,
});

const kelasInput = "min-h-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3 text-[15px] font-normal text-ink";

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
        <span className="text-sm font-bold">Lokasi kejadian</span>
        <div className="h-[200px] overflow-hidden rounded-xl border border-[#D7D4CB]">
          <PetaPilihLokasi posisi={posisi} bisaDiubah onUbah={(lat, lng) => setPosisi([lat, lng])} kunciPusat={0} />
        </div>
        <span className="text-xs text-redup">
          Ketuk peta atau geser penanda. <span className="font-mono">{posisi[0].toFixed(5)}, {posisi[1].toFixed(5)}</span>
        </span>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Nomor HP penelepon (opsional)
        <input type="tel" inputMode="tel" autoComplete="off" value={hp} onChange={(e) => setHp(e.target.value)} placeholder="0812-3456-7890" className={kelasInput} />
      </label>
      <div className="grid grid-cols-[minmax(0,1fr)_100px] gap-2">
        <label className="flex flex-col gap-1.5 text-sm font-bold">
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
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Korban
          <input type="number" min={0} value={korban} onChange={(e) => setKorban(e.target.value)} className={kelasInput} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Keterangan dari penelepon
        <textarea rows={3} maxLength={500} value={deskripsi} onChange={(e) => setDeskripsi(e.target.value)} className="rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3 py-2.5 text-[15px] font-normal" />
      </label>
      {galat && (
        <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3 py-2.5 text-sm text-[#7A271A]">
          {galat}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onBatal} className="min-h-12 rounded-xl border-[1.5px] border-garis bg-permukaan font-bold">
          Batal
        </button>
        <button type="submit" disabled={sibuk} className="min-h-12 rounded-xl bg-ink font-bold text-kuning disabled:opacity-60">
          {sibuk ? "Menyimpan…" : "Simpan laporan 112"}
        </button>
      </div>
    </form>
  );
}

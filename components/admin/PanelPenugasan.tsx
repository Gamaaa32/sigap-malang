"use client";

import { useEffect, useState } from "react";
import { kirimJson } from "@/components/admin/kirim";
import type { Saran, SaranUnit } from "@/lib/queries/dispatch";

type Props = {
  insidenId: number;
  /** Berubah setiap kali data dashboard disegarkan, agar saran unit ikut diperbarui. */
  versi: number;
  onDitugaskan: (judul: string, teks: string) => void;
  onTutup: (judul: string, teks: string) => void;
  penugasanBerjalan: number;
};

/** Lokasi lebih lama dari ini dianggap usang; jaraknya belum tentu benar. */
const LOKASI_USANG_MENIT = 30;

function umurLokasi(menit: number | null) {
  if (menit === null) return "lokasi belum terkirim";
  if (menit < 1) return "lokasi baru saja";
  if (menit < 60) return `lokasi ${menit} mnt lalu`;
  return menit < 1440 ? `lokasi ${Math.floor(menit / 60)} jam lalu` : `lokasi ${Math.floor(menit / 1440)} hari lalu`;
}

const usang = (u: SaranUnit) => u.umur_lokasi_menit === null || u.umur_lokasi_menit > LOKASI_USANG_MENIT;

/** Pilihan bawaan: unit terdekat yang punya petugas dan lokasinya baru. Selebihnya keputusan operator. */
const unitSiap = (daftar: SaranUnit[]) => daftar.find((u) => u.petugas > 0 && !usang(u))?.unit_id ?? null;

function DaftarUnit({
  judul,
  daftar,
  pilihan,
  onPilih,
  warna,
  nama,
}: {
  judul: string;
  daftar: SaranUnit[];
  pilihan: number | null;
  onPilih: (id: number | null) => void;
  warna: string;
  nama: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-xs font-extrabold tracking-[0.06em] text-redup">{judul}</legend>
      {daftar.length === 0 && <p className="text-sm text-redup">Tidak ada unit tersedia.</p>}
      {[...daftar.map((u) => ({ id: u.unit_id as number | null, u })), { id: null, u: null }].map(({ id, u }) => {
        const dipilih = pilihan === id;
        return (
          <label key={id ?? "tidak"}>
            <input type="radio" name={nama} className="peer sr-only" checked={dipilih} onChange={() => onPilih(id)} />
            <span
              className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-[10px] border-[1.5px] px-3 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fokus ${
                dipilih ? "border-ink bg-[#FFF4D1]" : "border-garis-lembut bg-permukaan hover:border-garis"
              }`}
            >
              <span aria-hidden="true" className={`size-3 flex-none rounded-full ${u ? warna : "bg-[#E7E5DD]"}`} />
              {u ? (
                <>
                  <span className="flex flex-1 flex-col leading-tight">
                    <strong className="font-mono text-sm">{u.kode_unit}</strong>
                    <span className="text-xs text-redup">
                      {u.instansi} · {umurLokasi(u.umur_lokasi_menit)}
                    </span>
                    {u.petugas === 0 && <span className="text-xs font-bold text-berat">Tanpa petugas: tugas tidak akan diterima siapa pun</span>}
                    {usang(u) && <span className="text-xs font-bold text-sedang">Lokasi usang, jarak belum tentu benar</span>}
                  </span>
                  <strong className="text-sm">{u.jarak_km.toFixed(2)} km</strong>
                </>
              ) : (
                <span className="flex-1 text-sm text-redup">Tidak perlu unit ini</span>
              )}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}

export function PanelPenugasan({ insidenId, versi, onDitugaskan, onTutup, penugasanBerjalan }: Props) {
  const [saran, setSaran] = useState<Saran | null>(null);
  const [galatMuat, setGalatMuat] = useState<string | null>(null);
  const [amb, setAmb] = useState<number | null>(null);
  const [pol, setPol] = useState<number | null>(null);
  const [rs, setRs] = useState<number | "">("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    kirimJson<Saran>(`/api/admin/insiden/${insidenId}/saran`, "GET")
      .then((s) => {
        if (batal) return;
        setSaran(s);
        setGalatMuat(null);
        // Pilihan yang masih tersedia dipertahankan saat data disegarkan.
        setAmb((p) => (p && s.ambulans.some((u) => u.unit_id === p) ? p : unitSiap(s.ambulans)));
        setPol((p) => (p && s.polisi.some((u) => u.unit_id === p) ? p : unitSiap(s.polisi)));
        setRs((p) => (p !== "" ? p : (s.rumah_sakit[0]?.rumah_sakit_id ?? "")));
      })
      .catch((e: Error) => !batal && setGalatMuat(e.message));
    return () => {
      batal = true;
    };
  }, [insidenId, versi]);

  if (galatMuat) return <p role="alert" className="text-sm text-berat">{galatMuat}</p>;
  if (!saran) return <p className="text-sm text-redup" role="status">Mencari unit terdekat…</p>;

  const jumlah = (amb ? 1 : 0) + (pol ? 1 : 0);

  async function tugaskan() {
    if (jumlah === 0) return setGalat("Pilih minimal satu unit.");
    if (amb && rs === "") return setGalat("Pilih rumah sakit tujuan untuk ambulans.");
    setGalat(null);
    setSibuk(true);
    try {
      const unit = [
        ...(amb ? [{ unit_id: amb, rumah_sakit_id: rs === "" ? null : rs }] : []),
        ...(pol ? [{ unit_id: pol, rumah_sakit_id: null }] : []),
      ];
      await kirimJson("/api/admin/penugasan", "POST", { insiden_id: insidenId, unit });
      const kode = [saran!.ambulans.find((u) => u.unit_id === amb)?.kode_unit, saran!.polisi.find((u) => u.unit_id === pol)?.kode_unit]
        .filter(Boolean)
        .join(" dan ");
      onDitugaskan("Unit ditugaskan", `${kode} ditugaskan ke ${saran!.insiden.kode}. Status unit dan riwayat dicatat database.`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Penugasan gagal.");
    } finally {
      setSibuk(false);
    }
  }

  async function tutupInsiden() {
    setGalat(null);
    setSibuk(true);
    try {
      await kirimJson(`/api/admin/insiden/${insidenId}/selesai`);
      onTutup("Insiden ditutup", `${saran!.insiden.kode} ditandai selesai.`);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menutup insiden.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <div className="flex flex-col gap-3.5">
      {saran.sudah_ditugaskan.length > 0 && (
        <p className="rounded-xl bg-latar p-3 text-sm">
          Sudah ditugaskan:{" "}
          {saran.sudah_ditugaskan.map((u) => (
            <span key={u.kode_unit} className="mr-2 inline-block font-mono font-bold">
              {u.kode_unit} <span className="font-sans font-normal text-redup">({u.status.replace("_", " ")})</span>
            </span>
          ))}
        </p>
      )}

      <DaftarUnit judul="AMBULANS TERDEKAT · TERSEDIA" daftar={saran.ambulans} pilihan={amb} onPilih={setAmb} warna="bg-ambulans" nama={`amb-${insidenId}`} />
      <DaftarUnit judul="POLISI TERDEKAT · TERSEDIA" daftar={saran.polisi} pilihan={pol} onPilih={setPol} warna="bg-polisi" nama={`pol-${insidenId}`} />

      <label className="flex flex-col gap-1.5 text-sm font-bold">
        Rumah sakit tujuan (ambulans)
        <select
          value={rs}
          disabled={!amb}
          onChange={(e) => setRs(e.target.value ? Number(e.target.value) : "")}
          className="min-h-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3 text-[15px] font-normal disabled:opacity-60"
        >
          {saran.rumah_sakit.map((r) => (
            <option key={r.rumah_sakit_id} value={r.rumah_sakit_id}>
              {r.nama} · {r.jarak_km.toFixed(2)} km
            </option>
          ))}
        </select>
      </label>

      <p className="text-xs text-redup">Jarak garis lurus dari fungsi cari_unit_terdekat(). Keputusan akhir tetap di operator.</p>

      {galat && (
        <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3 py-2.5 text-sm text-[#7A271A]">
          {galat}
        </p>
      )}

      <button
        type="button"
        onClick={tugaskan}
        disabled={sibuk || jumlah === 0}
        className="min-h-[52px] rounded-xl bg-ink font-judul text-[17px] font-extrabold text-kuning uppercase [font-stretch:85%] hover:bg-[#2A303B] disabled:opacity-60"
      >
        {sibuk ? "Memproses…" : jumlah === 0 ? "Pilih unit" : `Tugaskan ${jumlah} unit`}
      </button>

      <button
        type="button"
        onClick={tutupInsiden}
        disabled={sibuk || penugasanBerjalan > 0}
        title={penugasanBerjalan > 0 ? "Masih ada unit yang bertugas" : undefined}
        className="min-h-11 rounded-xl border-[1.5px] border-garis bg-permukaan font-bold text-ink hover:border-ink disabled:cursor-not-allowed disabled:text-redup"
      >
        Tutup insiden{penugasanBerjalan > 0 ? ` (${penugasanBerjalan} unit masih bertugas)` : ""}
      </button>
    </div>
  );
}

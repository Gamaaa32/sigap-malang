"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CHIP_KEPARAHAN, CHIP_STATUS_TUGAS, LABEL_KEPARAHAN, LABEL_STATUS_TUGAS, TEMA, jam } from "@/components/petugas/tema";
import type { PilihanRs, TugasAktif } from "@/lib/queries/petugas";
import type { CctvDekat } from "@/lib/queries/cctv";
import { DaftarCctvDekat } from "@/components/cctv/DaftarCctvDekat";

const PetaTugas = dynamic(() => import("@/components/petugas/PetaTugas"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-redup">Memuat peta…</div>,
});

type Props = {
  tugas: TugasAktif;
  jenis: "ambulans" | "polisi";
  posisiUnit: [number, number] | null;
  pilihanRs: PilihanRs[];
  cctv: CctvDekat[];
};

const LANGKAH = ["ditugaskan", "berangkat", "di_lokasi", "selesai"] as const;

const AKSI = {
  ditugaskan: { ke: "berangkat", label: "Berangkat sekarang", catatan: "Mengubah status menjadi berangkat dan mencatat waktunya." },
  berangkat: { ke: "di_lokasi", label: "Tiba di lokasi", catatan: "Tekan saat unit sudah sampai di titik kejadian." },
  di_lokasi: { ke: "selesai", label: "", catatan: "Unit otomatis kembali tersedia setelah selesai." },
} as const;

export function PanelTugas({ tugas, jenis, posisiUnit, pilihanRs, cctv }: Props) {
  const router = useRouter();
  // RS pilihan admin ikut ditampilkan meski tidak termasuk tiga terdekat.
  const daftarRs =
    tugas.rumah_sakit_id && !pilihanRs.some((r) => r.rumah_sakit_id === tugas.rumah_sakit_id)
      ? [{ rumah_sakit_id: tugas.rumah_sakit_id, nama: tugas.rumah_sakit ?? "RS pilihan admin", jarak_km: NaN }, ...pilihanRs]
      : pilihanRs;
  const [rs, setRs] = useState<number | null>(tugas.rumah_sakit_id ?? daftarRs[0]?.rumah_sakit_id ?? null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  const aksi = AKSI[tugas.status];
  const labelAksi =
    tugas.status === "di_lokasi" ? (jenis === "ambulans" ? "Selesai, pasien diserahkan" : "Selesai, lokasi aman") : aksi.label;
  const perluRs = jenis === "ambulans" && tugas.status === "di_lokasi";
  const indeks = LANGKAH.indexOf(tugas.status);
  const waktu = [tugas.waktu_ditugaskan, tugas.waktu_berangkat, tugas.waktu_tiba, null];

  async function majukan() {
    if (perluRs && !rs) return setGalat("Pilih rumah sakit tujuan sebelum menandai selesai.");
    setSibuk(true);
    setGalat(null);
    try {
      const res = await fetch(`/api/petugas/penugasan/${tugas.penugasan_id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: aksi.ke, ...(perluRs ? { rumah_sakit_id: rs } : {}) }),
      });
      const d = (await res.json().catch(() => ({}))) as { pesan?: string };
      if (!res.ok) throw new Error(d.pesan ?? "Status gagal diubah.");
      router.refresh();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Status gagal diubah.");
    } finally {
      setSibuk(false);
    }
  }

  const tujuan = `${tugas.lat},${tugas.lng}`;
  const urlNavigasi = `https://www.google.com/maps/dir/?api=1&destination=${tujuan}&travelmode=driving`;

  return (
    <main className="flex flex-col gap-3 p-4">
      <article className="kartu overflow-hidden">
        <div className="relative h-[220px] bg-[#eef0ec]">
          <PetaTugas insiden={[tugas.lat, tugas.lng]} unit={posisiUnit} jenis={jenis} kodeInsiden={tugas.kode_insiden} cctv={cctv} />
          <span className="kaca-bening pointer-events-none absolute top-3 right-3 z-[500] inline-flex h-7 items-center rounded-full px-3 font-mono text-xs font-semibold">
            {tugas.jarak_km === null ? "Lokasi unit belum terkirim" : `${tugas.jarak_km.toFixed(1).replace(".", ",")} km, garis lurus`}
          </span>
        </div>
        <div className="flex flex-col gap-2 px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13px] text-redup">{tugas.kode_insiden}</span>
            <span className={`badge ${CHIP_KEPARAHAN[tugas.tingkat_keparahan]}`}>{LABEL_KEPARAHAN[tugas.tingkat_keparahan]}</span>
            <span className="badge">{tugas.jumlah_korban} korban</span>
          </div>
          <h1 className="t-title">{tugas.jenis_kejadian}</h1>
          <p className="text-redup">
            {tugas.alamat ? `${tugas.alamat}, ` : ""}
            {tugas.kelurahan}, Kec. {tugas.kecamatan}
          </p>
          {tugas.keterangan && (
            <blockquote className="my-1 rounded-r border-l-[3px] border-garis bg-permukaan-2 px-3 py-2.5">{tugas.keterangan}</blockquote>
          )}
          <a href={urlNavigasi} target="_blank" rel="noopener noreferrer" className="btn btn-lg btn-44 w-full">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m4 11 16-7-7 16-2-7z" />
            </svg>
            Buka navigasi
            <span className="sr-only">(Google Maps, tab baru)</span>
          </a>
        </div>
      </article>

      <DaftarCctvDekat daftar={cctv} id="cctv-tugas" kartu />

      {tugas.pasangan.length > 0 && (
        <section aria-label="Unit lain di insiden ini" className="kartu divide-y divide-garis-lembut">
          {tugas.pasangan.map((p) => (
            <div key={p.kode_unit} className="flex items-center gap-3 px-4 py-3">
              <span
                aria-hidden="true"
                className={`grid size-6 flex-none place-items-center rounded-full text-[11px] font-semibold text-white ${p.jenis === "ambulans" ? "bg-ambulans" : "bg-polisi"}`}
              >
                {TEMA[p.jenis].singkat}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-xs text-redup">Bersama unit {TEMA[p.jenis].label.toLowerCase()}</div>
                <div className="font-semibold">
                  <span className="font-mono">{p.kode_unit}</span>
                  {p.petugas ? `, ${p.petugas}` : ""}
                </div>
              </div>
              <span className={`badge ${CHIP_STATUS_TUGAS[p.status as keyof typeof CHIP_STATUS_TUGAS]}`}>
                {LABEL_STATUS_TUGAS[p.status as keyof typeof LABEL_STATUS_TUGAS]}
              </span>
            </div>
          ))}
        </section>
      )}

      <section aria-labelledby="judul-status" className="kartu flex flex-col gap-4 px-5 py-4">
        <h2 id="judul-status" className="t-section">
          Status penugasan
        </h2>
        <ol className="grid grid-cols-4 gap-1">
          {LANGKAH.map((l, i) => {
            const sudah = i < indeks;
            const sekarang = i === indeks;
            return (
              <li key={l} className="grid gap-1.5 text-xs">
                <span aria-hidden="true" className={`h-1 rounded-sm ${i <= indeks ? "bg-kuning" : "bg-permukaan-3"}`} />
                <span className={i <= indeks ? "font-semibold" : "text-redup"}>
                  {LABEL_STATUS_TUGAS[l]}
                  <span className="sr-only">{sudah ? ", sudah" : sekarang ? ", status sekarang" : ", belum"}</span>
                </span>
                <span className={`text-redup ${i <= indeks && waktu[i] ? "font-mono" : ""}`}>{i <= indeks && waktu[i] ? jam(waktu[i]) : "belum"}</span>
              </li>
            );
          })}
        </ol>

        {perluRs && (
          <fieldset className="grid gap-2">
            <legend className="label mb-2">Rumah sakit tujuan</legend>
            {daftarRs.map((r) => {
              const dipilih = rs === r.rumah_sakit_id;
              return (
                <label
                  key={r.rumah_sakit_id}
                  className={`flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded border px-3 py-1.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-fokus ${
                    dipilih ? "border-ink bg-terpilih shadow-[inset_0_0_0_1px_var(--color-ink)]" : "border-garis bg-permukaan"
                  }`}
                >
                  <input type="radio" name="rs" className="size-4 flex-none accent-ink" checked={dipilih} onChange={() => setRs(r.rumah_sakit_id)} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="font-semibold">{r.nama}</span>
                    <span className="text-xs text-redup">IGD tersedia{r.rumah_sakit_id === tugas.rumah_sakit_id ? ", pilihan admin" : ""}</span>
                  </span>
                  {Number.isFinite(r.jarak_km) && <span className="font-semibold tabular-nums">{r.jarak_km.toFixed(1).replace(".", ",")} km</span>}
                </label>
              );
            })}
          </fieldset>
        )}

        {galat && (
          <p role="alert" className="pesan pesan-bahaya">
            {galat}
          </p>
        )}

        <button type="button" onClick={majukan} disabled={sibuk} aria-busy={sibuk} className="btn btn-primer btn-lg btn-44 w-full">
          {sibuk ? "Menyimpan…" : labelAksi}
        </button>
        <p className="text-center text-xs text-redup">{aksi.catatan}</p>
      </section>
    </main>
  );
}

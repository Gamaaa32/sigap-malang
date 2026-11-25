"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CHIP_KEPARAHAN, CHIP_STATUS_TUGAS, LABEL_STATUS_TUGAS, TEMA, jam } from "@/components/petugas/tema";
import type { PilihanRs, TugasAktif } from "@/lib/queries/petugas";

const PetaTugas = dynamic(() => import("@/components/petugas/PetaTugas"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-redup">Memuat peta…</div>,
});

type Props = {
  tugas: TugasAktif;
  jenis: "ambulans" | "polisi";
  posisiUnit: [number, number] | null;
  pilihanRs: PilihanRs[];
};

const LANGKAH = ["ditugaskan", "berangkat", "di_lokasi", "selesai"] as const;

const AKSI = {
  ditugaskan: { ke: "berangkat", label: "Berangkat sekarang", catatan: "Mengubah status menjadi berangkat dan mencatat waktunya." },
  berangkat: { ke: "di_lokasi", label: "Tiba di lokasi", catatan: "Tekan saat unit sudah sampai di titik kejadian." },
  di_lokasi: { ke: "selesai", label: "", catatan: "Unit otomatis kembali tersedia setelah selesai." },
} as const;

export function PanelTugas({ tugas, jenis, posisiUnit, pilihanRs }: Props) {
  const router = useRouter();
  const tema = TEMA[jenis];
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
    <main className="flex flex-col gap-3.5 px-4 py-4">
      <article className="overflow-hidden rounded-2xl bg-permukaan">
        <div className="relative h-[180px] bg-[#ECEAE3]">
          <PetaTugas insiden={[tugas.lat, tugas.lng]} unit={posisiUnit} jenis={jenis} kodeInsiden={tugas.kode_insiden} />
          <span className="pointer-events-none absolute top-3 right-3 z-[500] rounded-lg bg-ink px-2.5 py-1 font-mono text-xs font-bold text-kuning">
            {tugas.jarak_km === null ? "Lokasi unit belum terkirim" : `${tugas.jarak_km.toFixed(1).replace(".", ",")} km · garis lurus`}
          </span>
        </div>
        <div className="flex flex-col gap-2 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold">{tugas.kode_insiden}</span>
            <span className={`rounded-md px-2 py-0.5 text-xs font-extrabold uppercase ${CHIP_KEPARAHAN[tugas.tingkat_keparahan]}`}>
              {tugas.tingkat_keparahan}
            </span>
            <span className="rounded-md bg-[#E7E5DD] px-2 py-0.5 text-xs font-bold">{tugas.jumlah_korban} korban</span>
          </div>
          <h1 className="font-judul text-[28px] leading-tight font-black [font-stretch:80%]">{tugas.jenis_kejadian}</h1>
          <span className="text-sm text-redup">
            {tugas.alamat ? `${tugas.alamat}, ` : ""}
            {tugas.kelurahan}, Kec. {tugas.kecamatan}
          </span>
          {tugas.keterangan && <p className="rounded-xl bg-latar p-3 text-sm">“{tugas.keterangan}”</p>}
          <a
            href={urlNavigasi}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] font-extrabold no-underline ${tema.garis}`}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 11 18-8-8 18-2-8z" />
            </svg>
            Buka navigasi
            <span className="sr-only">(Google Maps, tab baru)</span>
          </a>
        </div>
      </article>

      {tugas.pasangan.map((p) => (
        <div key={p.kode_unit} className="flex items-center gap-3 rounded-2xl bg-permukaan p-3.5">
          <span aria-hidden="true" className={`flex size-9 flex-none items-center justify-center rounded-full text-sm font-black ${TEMA[p.jenis].aktif}`}>
            {p.jenis === "ambulans" ? "A" : "P"}
          </span>
          <span className="flex flex-1 flex-col leading-snug">
            <span className="text-[13px] text-redup">Bersama unit {p.jenis}</span>
            <strong className="text-[15px]">
              <span className="font-mono">{p.kode_unit}</span>
              {p.petugas ? ` · ${p.petugas}` : ""}
            </strong>
          </span>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${CHIP_STATUS_TUGAS[p.status as keyof typeof CHIP_STATUS_TUGAS]}`}>
            {LABEL_STATUS_TUGAS[p.status as keyof typeof LABEL_STATUS_TUGAS]}
          </span>
        </div>
      ))}

      <section aria-labelledby="judul-status" className="flex flex-col gap-3.5 rounded-2xl bg-permukaan p-4">
        <h2 id="judul-status" className="text-xs font-extrabold tracking-[0.08em] text-redup">
          STATUS PENUGASAN
        </h2>
        <ol className="grid grid-cols-4 gap-1.5">
          {LANGKAH.map((l, i) => {
            const sudah = i < indeks;
            const sekarang = i === indeks;
            return (
              <li key={l} className="flex flex-col gap-1.5 text-xs leading-tight font-bold">
                <span aria-hidden="true" className={`h-1.5 rounded-full ${sudah ? "bg-ink" : sekarang ? tema.isi : "bg-[#E7E5DD]"}`} />
                <span className={i <= indeks ? "text-ink" : "text-redup"}>
                  {LABEL_STATUS_TUGAS[l]}
                  <span className="sr-only">{sudah ? ", sudah" : sekarang ? ", status sekarang" : ", belum"}</span>
                </span>
                <span className="font-mono font-medium text-redup">{i <= indeks ? jam(waktu[i] ?? null) : "—"}</span>
              </li>
            );
          })}
        </ol>

        {perluRs && (
          <fieldset className="flex flex-col gap-1.5">
            <legend className="mb-1.5 text-sm font-extrabold">Rumah sakit tujuan</legend>
            {daftarRs.map((r) => {
              const dipilih = rs === r.rumah_sakit_id;
              return (
                <label key={r.rumah_sakit_id}>
                  <input type="radio" name="rs" className="peer sr-only" checked={dipilih} onChange={() => setRs(r.rumah_sakit_id)} />
                  <span
                    className={`flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-xl px-3 py-1.5 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fokus ${
                      dipilih ? "border-2 border-ink bg-[#FFF4D1]" : "border-[1.5px] border-garis-lembut bg-permukaan"
                    }`}
                  >
                    <span aria-hidden="true" className={`size-[18px] flex-none rounded-full bg-permukaan ${dipilih ? "border-[6px] border-ink" : "border-2 border-nonaktif"}`} />
                    <span className="flex flex-1 flex-col leading-tight">
                      <strong>{r.nama}</strong>
                      <span className="text-[13px] text-redup">IGD tersedia{r.rumah_sakit_id === tugas.rumah_sakit_id ? " · pilihan admin" : ""}</span>
                    </span>
                    {Number.isFinite(r.jarak_km) && <strong className="text-sm">{r.jarak_km.toFixed(1).replace(".", ",")} km</strong>}
                  </span>
                </label>
              );
            })}
          </fieldset>
        )}

        {galat && (
          <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3 py-2.5 text-sm text-[#7A271A]">
            {galat}
          </p>
        )}

        <button
          type="button"
          onClick={majukan}
          disabled={sibuk}
          aria-busy={sibuk}
          className="min-h-[60px] rounded-[14px] bg-ink font-judul text-xl font-extrabold tracking-[0.02em] text-kuning uppercase [font-stretch:85%] hover:bg-[#2A303B] disabled:opacity-60"
        >
          {sibuk ? "Menyimpan…" : labelAksi}
        </button>
        <span className="text-center text-[13px] text-redup">{aksi.catatan}</span>
      </section>
    </main>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { umur } from "@/components/admin/kirim";
import { FormLaporan112 } from "@/components/admin/FormLaporan112";
import { PanelPenugasan } from "@/components/admin/PanelPenugasan";
import { PanelVerifikasi } from "@/components/admin/PanelVerifikasi";
import { TabelPenugasan } from "@/components/admin/TabelPenugasan";
import type {
  InsidenBerjalan,
  LaporanAntre,
  PenugasanAktif,
  Ringkasan,
  RumahSakit,
  UnitPeta,
  Wilayah,
} from "@/lib/queries/dispatch";

const PetaOperasi = dynamic(() => import("@/components/admin/PetaOperasi"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-redup">Memuat peta…</div>,
});

export type DataDispatch = {
  ringkasan: Ringkasan;
  antrean: LaporanAntre[];
  insiden: InsidenBerjalan[];
  unit: UnitPeta[];
  rumahSakit: RumahSakit[];
  penugasan: PenugasanAktif[];
  wilayah: Wilayah[];
  jenis: { id: number; nama: string }[];
  waktuServer: number;
};

type Pilihan =
  | { jenis: "laporan"; id: number }
  | { jenis: "insiden"; id: number }
  | { jenis: "input112" }
  | { jenis: "hasil"; judul: string; teks: string }
  | null;

const INTERVAL_SEGAR_MS = 20_000;

const fmtJam = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

const LEGENDA = [
  ["bg-kuning border-2 border-ink rotate-45 rounded-[2px]", "Laporan baru"],
  ["bg-berat rounded-[3px]", "Insiden"],
  ["bg-ambulans rounded-full", "Ambulans (A)"],
  ["bg-fokus rounded-full", "Polisi (P)"],
  ["bg-bertugas-peta rounded-full", "Unit bertugas"],
  ["bg-permukaan border-2 border-berat rounded-[3px]", "Rumah sakit"],
] as const;

export function DashboardDispatch({ data }: { data: DataDispatch }) {
  const router = useRouter();
  const [menyegarkan, mulaiSegar] = useTransition();
  const [pilihan, setPilihan] = useState<Pilihan>(null);
  const [sekarang, setSekarang] = useState(data.waktuServer);
  const [pengumuman, setPengumuman] = useState("");

  // Data dashboard disegarkan berkala (laporan warga baru muncul tanpa muat ulang).
  useEffect(() => {
    const t = setInterval(() => {
      setSekarang(Date.now());
      if (!document.hidden) mulaiSegar(() => router.refresh());
    }, INTERVAL_SEGAR_MS);
    return () => clearInterval(t);
  }, [router]);

  function segarkan() {
    setSekarang(Date.now());
    mulaiSegar(() => router.refresh());
  }

  function tampilkanHasil(judul: string, teks: string) {
    setPilihan({ jenis: "hasil", judul, teks });
    setPengumuman(`${judul}. ${teks}`);
    segarkan();
  }

  const laporanTerpilih = pilihan?.jenis === "laporan" ? data.antrean.find((l) => l.id === pilihan.id) : undefined;
  const insidenTerpilih = pilihan?.jenis === "insiden" ? data.insiden.find((i) => i.id === pilihan.id) : undefined;

  let label = "LANGKAH 1 · PILIH LAPORAN";
  let judulPanel = "Pilih laporan dari antrean";
  if (pilihan?.jenis === "laporan") {
    label = "LANGKAH 1 · VERIFIKASI";
    judulPanel = laporanTerpilih ? `Verifikasi ${laporanTerpilih.kode}` : "Laporan sudah diproses";
  } else if (pilihan?.jenis === "insiden") {
    label = "LANGKAH 2 · TUGASKAN UNIT";
    judulPanel = insidenTerpilih ? `${insidenTerpilih.kode} · ${insidenTerpilih.kelurahan}` : "Insiden sudah selesai";
  } else if (pilihan?.jenis === "input112") {
    label = "LAPORAN DARI 112";
    judulPanel = "Input laporan telepon";
  } else if (pilihan?.jenis === "hasil") {
    label = "SELESAI";
    judulPanel = pilihan.judul;
  }

  const kpi = [
    { teks: `${data.ringkasan.laporan_baru} laporan baru`, kelas: data.ringkasan.laporan_baru > 0 ? "bg-kuning text-ink" : "bg-permukaan" },
    { teks: `${data.ringkasan.insiden_aktif} insiden aktif`, kelas: "bg-permukaan" },
    { teks: `Ambulans tersedia ${data.ringkasan.ambulans_tersedia}`, kelas: "bg-ambulans-latar text-ambulans" },
    { teks: `Polisi tersedia ${data.ringkasan.polisi_tersedia}`, kelas: "bg-polisi-latar text-polisi" },
  ];

  return (
    <main className="flex min-w-0 flex-col gap-4 p-4 sm:p-5">
      <p className="sr-only" aria-live="polite">
        {pengumuman}
      </p>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col">
          <h1 className="font-judul text-[40px] leading-none font-black uppercase [font-stretch:75%]">Dispatch</h1>
          <span className="font-mono text-sm text-redup">{fmtJam.format(sekarang).replace(/\./g, ".")} WIB</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {kpi.map((k) => (
            <span key={k.teks} className={`inline-flex min-h-9 items-center rounded-full px-3 text-sm font-extrabold ${k.kelas}`}>
              {k.teks}
            </span>
          ))}
          <button
            type="button"
            onClick={segarkan}
            aria-busy={menyegarkan}
            className="min-h-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3 text-sm font-bold hover:border-ink"
          >
            {menyegarkan ? "Menyegarkan…" : "Segarkan"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[300px_minmax(0,1fr)_360px]">
        {/* Antrean laporan + insiden berjalan */}
        <div className="flex flex-col gap-4">
          <section aria-labelledby="judul-antrean" className="flex flex-col gap-2.5 rounded-[18px] bg-permukaan p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 id="judul-antrean" className="font-judul text-lg font-extrabold uppercase [font-stretch:85%]">
                Antrean laporan
              </h2>
              <button
                type="button"
                onClick={() => setPilihan({ jenis: "input112" })}
                className="min-h-11 flex-none whitespace-nowrap rounded-[10px] bg-ink px-3 text-sm font-bold text-kuning"
              >
                + Laporan 112
              </button>
            </div>
            {data.antrean.length === 0 && <p className="text-sm text-redup">Belum ada laporan baru.</p>}
            <ul className="flex flex-col gap-2">
              {data.antrean.map((l) => {
                const dipilih = pilihan?.jenis === "laporan" && pilihan.id === l.id;
                return (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => setPilihan({ jenis: "laporan", id: l.id })}
                      aria-pressed={dipilih}
                      className={`flex w-full flex-col gap-1 rounded-xl border-[1.5px] p-3 text-left ${
                        dipilih ? "border-ink bg-[#FFF4D1]" : "border-garis-lembut hover:border-garis"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5">
                          <span className="font-mono text-[13px] font-bold">{l.kode}</span>
                          <span
                            className={`rounded px-1.5 py-px text-[11px] font-extrabold ${
                              l.sumber === "112" ? "bg-ink text-kuning" : "bg-polisi-latar text-polisi"
                            }`}
                          >
                            {l.sumber === "112" ? "112" : "WEB"}
                          </span>
                        </span>
                        <span className="font-mono text-xs text-redup">{umur(l.waktu_masuk, sekarang)}</span>
                      </span>
                      <span className="line-clamp-2 text-sm">{l.deskripsi}</span>
                      <span className="text-xs text-redup">
                        {l.jenis ?? "Jenis belum jelas"}
                        {l.perkiraan_korban !== null ? ` · ${l.perkiraan_korban} korban` : ""}
                      </span>
                      {l.duplikat[0] && (
                        <span className="rounded-md bg-sedang-latar px-2 py-1 text-xs font-bold text-sedang">
                          Kemungkinan sama dengan {l.duplikat[0].kode} (sekitar {Math.round(l.duplikat[0].jarak_km * 1000)} m)
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="judul-insiden" className="flex flex-col gap-2.5 rounded-[18px] bg-permukaan p-4">
            <h2 id="judul-insiden" className="font-judul text-lg font-extrabold uppercase [font-stretch:85%]">
              Insiden berjalan
            </h2>
            {data.insiden.length === 0 && <p className="text-sm text-redup">Tidak ada insiden berjalan.</p>}
            <ul className="flex flex-col gap-2">
              {data.insiden.map((i) => {
                const dipilih = pilihan?.jenis === "insiden" && pilihan.id === i.id;
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => setPilihan({ jenis: "insiden", id: i.id })}
                      aria-pressed={dipilih}
                      className={`flex w-full flex-col gap-0.5 rounded-xl border-[1.5px] p-3 text-left ${
                        dipilih ? "border-ink bg-[#FFF4D1]" : "border-garis-lembut hover:border-garis"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[13px] font-bold">{i.kode}</span>
                        <span className="text-xs font-bold text-redup">
                          {i.penugasan_berjalan > 0 ? `${i.penugasan_berjalan} unit bertugas` : "Belum ada unit"}
                        </span>
                      </span>
                      <span className="text-sm">
                        {i.jenis} · <span className="font-bold">{i.tingkat_keparahan}</span>
                      </span>
                      <span className="text-xs text-redup">{i.alamat ? `${i.alamat}, ` : ""}{i.kelurahan}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* Peta operasi */}
        <section aria-label="Peta operasi" className="flex min-w-0 flex-col gap-2">
          <div className="relative h-[420px] overflow-hidden rounded-[18px] border border-[#D7D4CB] bg-[#ECEAE3] xl:h-[560px]">
            <PetaOperasi
              laporan={data.antrean}
              insiden={data.insiden}
              unit={data.unit}
              rumahSakit={data.rumahSakit}
              terpilih={pilihan?.jenis === "laporan" || pilihan?.jenis === "insiden" ? pilihan : null}
              onPilihLaporan={(id) => setPilihan({ jenis: "laporan", id })}
              onPilihInsiden={(id) => setPilihan({ jenis: "insiden", id })}
            />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-semibold">
            {LEGENDA.map(([kelas, teks]) => (
              <span key={teks} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`inline-block size-3 ${kelas}`} />
                {teks}
              </span>
            ))}
          </div>
        </section>

        {/* Panel aksi */}
        <section aria-labelledby="judul-panel" className="flex flex-col gap-3.5 self-start rounded-[18px] bg-permukaan p-4 md:col-span-1">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-extrabold tracking-[0.06em] text-redup">{label}</span>
            <h2 id="judul-panel" className="font-judul text-2xl leading-tight font-extrabold [font-stretch:85%]">
              {judulPanel}
            </h2>
          </div>

          {pilihan === null && (
            <p className="text-sm text-redup">
              Pilih laporan dari antrean atau peta untuk memverifikasi, atau pilih insiden berjalan untuk menambah unit.
            </p>
          )}

          {pilihan?.jenis === "laporan" &&
            (laporanTerpilih ? (
              <PanelVerifikasi
                key={laporanTerpilih.id}
                laporan={laporanTerpilih}
                jenis={data.jenis}
                wilayah={data.wilayah}
                onTerverifikasi={(insidenId, kode) => {
                  setPengumuman(`Insiden ${kode} dibuat. Pilih unit untuk ditugaskan.`);
                  setPilihan({ jenis: "insiden", id: insidenId });
                  segarkan();
                }}
                onSelesai={tampilkanHasil}
              />
            ) : (
              <p className="text-sm text-redup">Laporan ini sudah tidak ada di antrean (mungkin diproses admin lain).</p>
            ))}

          {pilihan?.jenis === "insiden" &&
            (insidenTerpilih || menyegarkan ? (
              <PanelPenugasan
                key={pilihan.id}
                insidenId={pilihan.id}
                versi={data.waktuServer}
                penugasanBerjalan={insidenTerpilih?.penugasan_berjalan ?? 0}
                onDitugaskan={tampilkanHasil}
                onTutup={tampilkanHasil}
              />
            ) : (
              <p className="text-sm text-redup">Insiden ini sudah tidak berjalan.</p>
            ))}

          {pilihan?.jenis === "input112" && (
            <FormLaporan112
              jenis={data.jenis}
              onBatal={() => setPilihan(null)}
              onTersimpan={(id, kode) => {
                setPengumuman(`Laporan ${kode} dari 112 masuk antrean.`);
                setPilihan({ jenis: "laporan", id });
                segarkan();
              }}
            />
          )}

          {pilihan?.jenis === "hasil" && (
            <div role="status" className="flex flex-col gap-3">
              <p className="rounded-xl bg-tersedia-latar p-3 text-sm text-[#054F31]">{pilihan.teks}</p>
              <button
                type="button"
                onClick={() => setPilihan(data.antrean[0] ? { jenis: "laporan", id: data.antrean[0].id } : null)}
                className="min-h-12 rounded-xl border-[1.5px] border-garis bg-permukaan font-bold hover:border-ink"
              >
                {data.antrean.length > 0 ? "Laporan berikutnya" : "Kembali"}
              </button>
            </div>
          )}
        </section>
      </div>

      <TabelPenugasan daftar={data.penugasan} sekarang={sekarang} onBerubah={(p) => { setPengumuman(p); segarkan(); }} />
      <p className="text-xs text-redup">Data contoh. Peta © OpenStreetMap contributors.</p>
    </main>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { umur } from "@/components/admin/kirim";
import { FormLaporan112 } from "@/components/admin/FormLaporan112";
import { PanelPenugasan } from "@/components/admin/PanelPenugasan";
import { PanelVerifikasi } from "@/components/admin/PanelVerifikasi";
import { TabelPenugasan } from "@/components/admin/TabelPenugasan";
import { TombolCctv } from "@/components/cctv/TombolCctv";
import { CHIP_KEPARAHAN, LABEL_KEPARAHAN } from "@/components/petugas/tema";
import { Ikon } from "@/components/ui";
import type {
  Cctv,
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
  cctv: Cctv[];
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

const LEGENDA = [
  ["bg-kuning rotate-45 rounded-[1px]", "Laporan baru"],
  ["bg-berat rounded-[2px]", "Insiden"],
  ["bg-ambulans rounded-full", "Ambulans (A)"],
  ["bg-polisi rounded-full", "Polisi (P)"],
  ["bg-bertugas-peta rounded-full", "Unit bertugas"],
  ["bg-permukaan border border-berat rounded-[2px]", "Rumah sakit"],
] as const;

export function DashboardDispatch({ data }: { data: DataDispatch }) {
  const router = useRouter();
  const [menyegarkan, mulaiSegar] = useTransition();
  const [pilihan, setPilihan] = useState<Pilihan>(null);
  const [sekarang, setSekarang] = useState(data.waktuServer);
  const [pengumuman, setPengumuman] = useState("");
  const [tampilCctv, setTampilCctv] = useState(false);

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

  let label = "";
  let judulPanel = "";
  if (pilihan?.jenis === "laporan") {
    label = "Langkah 1, verifikasi";
    judulPanel = laporanTerpilih ? `Verifikasi ${laporanTerpilih.kode}` : "Laporan sudah diproses";
  } else if (pilihan?.jenis === "insiden") {
    label = "Langkah 2, tugaskan unit";
    judulPanel = insidenTerpilih ? `${insidenTerpilih.kode}, ${insidenTerpilih.kelurahan}` : "Insiden sudah selesai";
  } else if (pilihan?.jenis === "input112") {
    label = "Laporan dari 112";
    judulPanel = "Input laporan telepon";
  } else if (pilihan?.jenis === "hasil") {
    label = "Selesai";
    judulPanel = pilihan.judul;
  }

  const kpi: [string, number][] = [
    ["Laporan baru", data.ringkasan.laporan_baru],
    ["Insiden aktif", data.ringkasan.insiden_aktif],
    ["Ambulans tersedia", data.ringkasan.ambulans_tersedia],
    ["Polisi tersedia", data.ringkasan.polisi_tersedia],
  ];

  return (
    <main className="flex min-w-0 flex-col gap-4">
      <p className="sr-only" aria-live="polite">
        {pengumuman}
      </p>

      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col gap-2">
          <h1 className="t-title">Dispatch</h1>
          <p className="text-redup">Pilih laporan dari antrean, verifikasi, lalu tugaskan unit terdekat.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={segarkan} aria-busy={menyegarkan} className="btn btn-44">
            <Ikon nama="segarkan" ukuran={16} className={menyegarkan ? "animate-spin" : ""} />
            {menyegarkan ? "Menyegarkan…" : "Segarkan"}
          </button>
          <button type="button" onClick={() => setPilihan({ jenis: "input112" })} className="btn btn-primer btn-44">
            <Ikon nama="tambah" ukuran={16} />
            Laporan 112
          </button>
        </div>
      </div>

      <section aria-label="Ringkasan" className="kartu grid grid-cols-2 lg:grid-cols-4">
        {kpi.map(([k, v], i) => (
          <div
            key={k}
            className={`px-4 py-3.5 ${i % 2 ? "border-l border-garis-lembut" : ""} ${i >= 2 ? "border-t border-garis-lembut lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
          >
            <div className="stat-k">{k}</div>
            <div className={`stat-v ${k === "Laporan baru" && v > 0 ? "text-kuning-teks" : ""}`}>{v}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          {pilihan !== null && (
            <section aria-labelledby="judul-panel" className="kartu">
              <div className="kartu-kepala">
                <div className="min-w-0">
                  <div className="t-caption">{label}</div>
                  <h2 id="judul-panel" className="t-section">
                    {judulPanel}
                  </h2>
                </div>
                <button type="button" onClick={() => setPilihan(null)} aria-label="Tutup panel" className="btn btn-halus size-11 flex-none p-0">
                  <Ikon nama="silang" ukuran={16} />
                </button>
              </div>
              <div className="flex flex-col gap-3.5 px-5 py-4">
                {pilihan.jenis === "laporan" &&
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
                    <p className="text-redup">Laporan ini sudah tidak ada di antrean (mungkin diproses admin lain).</p>
                  ))}

                {pilihan.jenis === "insiden" &&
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
                    <p className="text-redup">Insiden ini sudah tidak berjalan.</p>
                  ))}

                {pilihan.jenis === "input112" && (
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

                {pilihan.jenis === "hasil" && (
                  <div role="status" className="flex flex-col gap-3">
                    <p className="pesan pesan-sukses">{pilihan.teks}</p>
                    <button
                      type="button"
                      onClick={() => setPilihan(data.antrean[0] ? { jenis: "laporan", id: data.antrean[0].id } : null)}
                      className="btn btn-44"
                    >
                      {data.antrean.length > 0 ? "Laporan berikutnya" : "Tutup"}
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          <section aria-labelledby="judul-antrean" className="kartu">
            <div className="kartu-kepala">
              <h2 id="judul-antrean" className="t-section">
                Antrean laporan
              </h2>
              <span className="badge tabular-nums">{data.antrean.length}</span>
            </div>
            {data.antrean.length === 0 ? (
              <div className="flex flex-col items-center px-5 py-7 text-center">
                <Ikon nama="centang" ukuran={24} />
                <p className="mt-2 font-semibold">Antrean kosong</p>
                <p className="text-xs text-redup">Laporan warga dan panggilan 112 yang masuk akan muncul di sini.</p>
              </div>
            ) : (
              <ul>
                {data.antrean.map((l) => {
                  const dipilih = pilihan?.jenis === "laporan" && pilihan.id === l.id;
                  return (
                    <li key={l.id} className="border-t border-garis-lembut first:border-t-0">
                      <button
                        type="button"
                        onClick={() => setPilihan({ jenis: "laporan", id: l.id })}
                        aria-pressed={dipilih}
                        className={`flex w-full flex-col gap-0.5 px-5 py-3 text-left ${dipilih ? "bg-terpilih" : "hover:bg-white/60"}`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5">
                            <span className="font-mono text-[13px]">{l.kode}</span>
                            <span className={`badge ${l.sumber === "112" ? "badge-gelap" : "badge-biru"}`}>{l.sumber === "112" ? "112" : "Web"}</span>
                          </span>
                          <span className="font-mono text-xs text-redup">{umur(l.waktu_masuk, sekarang)}</span>
                        </span>
                        <span className="line-clamp-2 font-semibold">{l.deskripsi}</span>
                        <span className="text-xs text-redup">
                          {l.jenis ?? "Jenis belum jelas"}
                          {l.perkiraan_korban !== null ? `, ${l.perkiraan_korban} korban` : ""}
                        </span>
                        {l.duplikat[0] && (
                          <span className="badge badge-peringatan mt-1 self-start whitespace-normal">
                            Kemungkinan sama dengan {l.duplikat[0].kode} (sekitar {Math.round(l.duplikat[0].jarak_km * 1000)} m)
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section aria-labelledby="judul-insiden" className="kartu">
            <div className="kartu-kepala">
              <h2 id="judul-insiden" className="t-section">
                Insiden berjalan
              </h2>
              <span className="badge tabular-nums">{data.insiden.length}</span>
            </div>
            {data.insiden.length === 0 ? (
              <p className="px-5 py-4 text-xs text-redup">Tidak ada insiden berjalan.</p>
            ) : (
              <ul>
                {data.insiden.map((i) => {
                  const dipilih = pilihan?.jenis === "insiden" && pilihan.id === i.id;
                  return (
                    <li key={i.id} className="border-t border-garis-lembut first:border-t-0">
                      <button
                        type="button"
                        onClick={() => setPilihan({ jenis: "insiden", id: i.id })}
                        aria-pressed={dipilih}
                        className={`flex w-full flex-col gap-0.5 px-5 py-3 text-left ${dipilih ? "bg-terpilih" : "hover:bg-white/60"}`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-mono">{i.kode}</span>
                          <span className={`badge ${CHIP_KEPARAHAN[i.tingkat_keparahan]}`}>{LABEL_KEPARAHAN[i.tingkat_keparahan]}</span>
                        </span>
                        <span className="font-semibold">{i.jenis}</span>
                        <span className="text-xs text-redup">
                          {i.alamat ? `${i.alamat}, ` : ""}
                          {i.kelurahan}, {i.penugasan_berjalan > 0 ? `${i.penugasan_berjalan} unit bertugas` : "belum ada unit"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <section aria-label="Peta operasi" className="kartu p-1 xl:sticky xl:top-16">
          <div className="relative h-[420px] overflow-hidden rounded-lg bg-[#eef0ec] xl:h-[560px]">
            <PetaOperasi
              laporan={data.antrean}
              insiden={data.insiden}
              unit={data.unit}
              rumahSakit={data.rumahSakit}
              cctv={data.cctv}
              tampilCctv={tampilCctv}
              terpilih={pilihan?.jenis === "laporan" || pilihan?.jenis === "insiden" ? pilihan : null}
              onPilihLaporan={(id) => setPilihan({ jenis: "laporan", id })}
              onPilihInsiden={(id) => setPilihan({ jenis: "insiden", id })}
            />
            <div className="kaca-bening pointer-events-none absolute bottom-7 left-3 z-[500] flex max-w-[calc(100%-24px)] sm:bottom-3 sm:max-w-[calc(100%-200px)] flex-wrap gap-x-4 gap-y-1 rounded-2xl px-3 py-1.5 text-xs text-teks-2">
              {LEGENDA.map(([kelas, teks]) => (
                <span key={teks} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className={`inline-block size-2 ${kelas}`} />
                  {teks}
                </span>
              ))}
              {tampilCctv && (
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="inline-block size-2 rounded-[2px] bg-ink" />
                  CCTV
                </span>
              )}
            </div>
            <TombolCctv jumlah={data.cctv.length} aktif={tampilCctv} onUbah={setTampilCctv} />
          </div>
        </section>
      </div>

      <TabelPenugasan daftar={data.penugasan} sekarang={sekarang} onBerubah={(p) => { setPengumuman(p); segarkan(); }} />
      <p className="text-xs text-redup">Data contoh. Peta © OpenStreetMap contributors.</p>
    </main>
  );
}

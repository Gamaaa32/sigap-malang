"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { LEGENDA, tingkatRawan } from "@/components/peta/tingkat";
import type { TitikRawan } from "@/lib/queries/titik-rawan";
import type { Cctv } from "@/lib/queries/cctv";
import { TombolCctv } from "@/components/cctv/TombolCctv";

// Leaflet butuh window, jadi peta hanya dirender di browser.
const PetaLeaflet = dynamic(() => import("@/components/peta/PetaLeaflet"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-redup" role="status">
      Memuat peta…
    </div>
  ),
});

export function PanelTitikRawan({ titik, cctv }: { titik: TitikRawan[]; cctv: Cctv[] }) {
  const [terpilih, setTerpilih] = useState<number | null>(titik[0]?.wilayah_id ?? null);
  const [tampilCctv, setTampilCctv] = useState(false);
  const pilihan = titik.find((t) => t.wilayah_id === terpilih) ?? titik[0];
  const maks = Math.max(1, ...titik.map((t) => t.jumlah_insiden));
  const tkPilihan = pilihan ? tingkatRawan(pilihan.jumlah_insiden) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Peta" className="kartu p-1">
          <div className="relative h-[420px] overflow-hidden rounded-lg bg-[#eef0ec] sm:h-[520px]">
            <PetaLeaflet titik={titik} terpilih={pilihan?.wilayah_id ?? null} onPilih={setTerpilih} cctv={tampilCctv ? cctv : []} />
            <TombolCctv jumlah={cctv.length} aktif={tampilCctv} onUbah={setTampilCctv} />
            <div className="kaca-bening pointer-events-none absolute bottom-7 left-3 z-[500] flex max-w-[calc(100%-24px)] sm:bottom-3 sm:max-w-[calc(100%-200px)] flex-wrap gap-x-4 gap-y-1 rounded-2xl px-3 py-1.5 text-xs text-teks-2">
              {LEGENDA.map((l) => (
                <span key={l.label} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-full" style={{ background: l.warna }} />
                  {l.label}
                </span>
              ))}
              {tampilCctv && (
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className="size-2 rounded-[2px] bg-ink" />
                  CCTV
                </span>
              )}
              <span>Angka = jumlah insiden</span>
            </div>
          </div>
        </section>

        <aside aria-labelledby="peringkat" className="kartu overflow-hidden">
          {pilihan && tkPilihan && (
            <div className="flex flex-col gap-2 px-5 py-4" aria-live="polite">
              <span className="t-caption">Kelurahan dipilih</span>
              <div className="flex items-center justify-between gap-3">
                <h2 className="t-title">{pilihan.kelurahan}</h2>
                <span className={`badge ${tkPilihan.badge}`}>{tkPilihan.label}</span>
              </div>
              <span className="text-redup">Kecamatan {pilihan.kecamatan}</span>
              <dl className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-md bg-permukaan-2 px-3 py-2.5">
                  <dt className="text-xs text-redup">Insiden</dt>
                  <dd className="t-subtitle tabular-nums">{pilihan.jumlah_insiden}</dd>
                </div>
                <div className="rounded-md bg-permukaan-2 px-3 py-2.5">
                  <dt className="text-xs text-redup">Keparahan berat</dt>
                  <dd className="t-subtitle tabular-nums">{pilihan.insiden_berat}</dd>
                </div>
              </dl>
              <p className="mt-1 text-xs">
                <span className="text-redup">Jenis terbanyak:</span> {pilihan.jenis_terbanyak ?? "belum ada data"}
              </p>
              <p className="text-xs">
                <span className="text-redup">Ruas sering muncul:</span> {pilihan.ruas_terbanyak ?? "belum ada data"}
              </p>
            </div>
          )}
          <div className="flex items-center justify-between gap-3 border-t border-garis-lembut px-5 pt-3.5 pb-1">
            <h2 id="peringkat" className="t-section">
              Peringkat kelurahan
            </h2>
          </div>
          <ol>
            {titik.slice(0, 8).map((t, i) => {
              const tk = tingkatRawan(t.jumlah_insiden);
              const dipilih = t.wilayah_id === pilihan?.wilayah_id;
              return (
                <li key={t.wilayah_id} className="border-t border-garis-lembut first:border-t-0">
                  <button
                    type="button"
                    onClick={() => setTerpilih(t.wilayah_id)}
                    aria-pressed={dipilih}
                    className={`flex min-h-14 w-full items-center gap-3 px-5 py-2.5 text-left ${
                      dipilih ? "bg-terpilih" : "hover:bg-white/60"
                    }`}
                  >
                    <span className="w-4 text-redup tabular-nums">{i + 1}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="font-semibold">{t.kelurahan}</span>
                      <span className="text-xs text-redup">
                        Kec. {t.kecamatan}, {tk.label.toLowerCase()}
                      </span>
                    </span>
                    <span aria-hidden="true" className="bar w-20">
                      <i style={{ width: `${Math.round((t.jumlah_insiden / maks) * 100)}%` }} />
                    </span>
                    <span className="w-6 text-right font-semibold tabular-nums">{t.jumlah_insiden}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
      <p className="text-xs text-redup">
        Titik adalah perkiraan tengah lokasi insiden tiap kelurahan (dibulatkan sekitar 100 m), bukan batas wilayah. Pilih kelurahan dari
        peta atau dari peringkat.
      </p>
    </div>
  );
}

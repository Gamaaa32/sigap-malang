"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { LEGENDA, tingkatRawan } from "@/components/peta/tingkat";
import type { TitikRawan } from "@/lib/queries/titik-rawan";

// Leaflet butuh window, jadi peta hanya dirender di browser.
const PetaLeaflet = dynamic(() => import("@/components/peta/PetaLeaflet"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-redup" role="status">
      Memuat peta…
    </div>
  ),
});

export function PanelTitikRawan({ titik }: { titik: TitikRawan[] }) {
  const [terpilih, setTerpilih] = useState<number | null>(titik[0]?.wilayah_id ?? null);
  const pilihan = titik.find((t) => t.wilayah_id === terpilih) ?? titik[0];
  const maks = Math.max(1, ...titik.map((t) => t.jumlah_insiden));

  return (
    <div className="flex flex-wrap items-start gap-5">
      <section aria-label="Peta" className="flex min-w-0 flex-[999_1_640px] flex-col gap-2.5">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[18px] border border-[#D7D4CB] bg-[#ECEAE3] sm:aspect-[3/2]">
          <PetaLeaflet titik={titik} terpilih={pilihan?.wilayah_id ?? null} onPilih={setTerpilih} />
          <div className="pointer-events-none absolute bottom-3 left-3 z-[500] flex max-w-[calc(100%-24px)] flex-wrap gap-x-3 gap-y-1.5 rounded-xl bg-white/95 px-3 py-2.5 text-[13px] font-semibold">
            {LEGENDA.map((l) => (
              <span key={l.label} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="size-3.5 rounded-full" style={{ background: l.warna }} />
                {l.label}
              </span>
            ))}
            <span className="text-redup">Angka = jumlah insiden. Ukuran lingkaran ikut jumlah.</span>
          </div>
        </div>
        <p className="text-[13px] text-redup">
          Titik adalah perkiraan tengah lokasi insiden tiap kelurahan (dibulatkan sekitar 100 m), bukan batas wilayah. Pilih kelurahan dari peta atau
          dari peringkat.
        </p>
      </section>

      <aside aria-labelledby="peringkat" className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5">
        {pilihan && (
          <div className="flex flex-col gap-2.5 rounded-[18px] bg-ink p-5 text-permukaan" aria-live="polite">
            <span className="text-[13px] font-bold tracking-[0.06em] text-kuning">KELURAHAN DIPILIH</span>
            <strong className="font-judul text-[30px] leading-none [font-stretch:80%]">{pilihan.kelurahan}</strong>
            <span className="text-sm text-[#C9CED6]">Kecamatan {pilihan.kecamatan}</span>
            <div className="grid grid-cols-2 gap-2">
              <span className="flex flex-col rounded-[10px] bg-white/8 px-3 py-2.5 text-[13px] text-[#C9CED6]">
                <strong className="text-[22px] text-permukaan">{pilihan.jumlah_insiden}</strong>insiden
              </span>
              <span className="flex flex-col rounded-[10px] bg-white/8 px-3 py-2.5 text-[13px] text-[#C9CED6]">
                <strong className="text-[22px] text-permukaan">{pilihan.insiden_berat}</strong>keparahan berat
              </span>
            </div>
            <span className="text-sm text-[#E5E7EB]">
              Jenis terbanyak: <strong>{pilihan.jenis_terbanyak ?? "—"}</strong>
            </span>
            <span className="text-sm text-[#E5E7EB]">
              Ruas yang sering muncul: <strong>{pilihan.ruas_terbanyak ?? "—"}</strong>
            </span>
          </div>
        )}

        <div className="flex flex-col gap-2.5 rounded-[18px] bg-permukaan p-5">
          <h2 id="peringkat" className="font-judul text-xl font-extrabold uppercase [font-stretch:85%]">
            Peringkat kelurahan
          </h2>
          <ol className="flex flex-col gap-1">
            {titik.slice(0, 8).map((t, i) => {
              const tk = tingkatRawan(t.jumlah_insiden);
              const dipilih = t.wilayah_id === pilihan?.wilayah_id;
              return (
                <li key={t.wilayah_id}>
                  <button
                    type="button"
                    onClick={() => setTerpilih(t.wilayah_id)}
                    aria-pressed={dipilih}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-[10px] px-2.5 py-1.5 text-left text-[15px] text-ink ${
                      dipilih ? "bg-[#FFF4D1]" : "hover:bg-[#F0EEE7]"
                    }`}
                  >
                    <span className="w-[22px] font-mono text-[13px] font-bold text-redup">{i + 1}</span>
                    <span className="flex flex-1 flex-col leading-tight">
                      <strong>{t.kelurahan}</strong>
                      <span className="text-[13px] text-redup">
                        {t.kecamatan} · {tk.label}
                      </span>
                    </span>
                    <span aria-hidden="true" className="h-2 flex-[0_0_80px] overflow-hidden rounded-full bg-[#EEECE5]">
                      <span
                        className="block h-full rounded-full"
                        style={{ width: `${Math.round((t.jumlah_insiden / maks) * 100)}%`, background: tk.warna }}
                      />
                    </span>
                    <strong className="w-7 text-right">{t.jumlah_insiden}</strong>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </aside>
    </div>
  );
}

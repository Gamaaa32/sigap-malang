import { PORTAL_CCTV } from "@/components/cctv/portal";
import { Ikon } from "@/components/ui";

type Item = { cctv_id: number; nama: string; jarak_km: number };

/** Daftar CCTV Pemkot di sekitar insiden, dengan tautan ke portal resmi. Dipakai admin dan petugas. */
export function DaftarCctvDekat({ daftar, id, kartu = false }: { daftar: Item[]; id: string; kartu?: boolean }) {
  return (
    <section aria-labelledby={id} className={kartu ? "kartu" : "rounded-md border border-garis-lembut"}>
      <div className={`flex items-center justify-between gap-2 border-b border-garis-lembut ${kartu ? "px-5 py-2.5" : "px-3 py-2"}`}>
        <h2 id={id} className="flex items-center gap-1.5 font-semibold">
          <Ikon nama="kamera" ukuran={16} />
          CCTV dalam 1 km
        </h2>
        <a href={PORTAL_CCTV} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-xs">
          Buka portal CCTV
          <span className="sr-only"> (tab baru)</span>
        </a>
      </div>
      {daftar.length === 0 ? (
        <p className={`text-xs text-redup ${kartu ? "px-5 py-3" : "px-3 py-2.5"}`}>Tidak ada CCTV Pemkot dalam radius 1 km dari insiden ini.</p>
      ) : (
        <ul className="divide-y divide-garis-lembut">
          {daftar.map((c) => (
            <li key={c.cctv_id} className={`flex items-center justify-between gap-3 ${kartu ? "px-5 py-2.5" : "px-3 py-2"}`}>
              <span className="min-w-0">{c.nama}</span>
              <span className="flex-none text-xs text-redup tabular-nums">{Math.round(c.jarak_km * 1000)} m</span>
            </li>
          ))}
        </ul>
      )}
      <p className={`border-t border-garis-lembut text-xs text-redup ${kartu ? "px-5 py-2.5" : "px-3 py-2"}`}>
        Cari nama ruas ini di portal resmi untuk menonton videonya.
      </p>
    </section>
  );
}

import type { Mingguan, ResponsKecamatan } from "@/lib/queries/laporan-respons";

/** Acuan sementara dari desain; nilai resminya ditentukan bersama narasumber. */
const ACUAN_MENIT = 15;
const KECAMATAN = ["Klojen", "Lowokwaru", "Blimbing", "Sukun", "Kedungkandang"];
const SERI = [
  { jenis: "ambulans", label: "Ambulans", warna: "bg-ambulans" },
  { jenis: "polisi", label: "Polisi", warna: "bg-polisi" },
] as const;

export const menit = (n: number | null) =>
  n === null ? "—" : `${n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mnt`;

/** Kecamatan dengan median terbesar; null jika pembandingnya kurang dari dua kecamatan. */
export function kecamatanTerlambat(data: ResponsKecamatan[]): string | null {
  if (new Set(data.map((d) => d.kecamatan)).size < 2) return null;
  return data.reduce((a, b) => (b.median > a.median ? b : a)).kecamatan;
}

export function GrafikKecamatan({ data }: { data: ResponsKecamatan[] }) {
  if (data.length === 0) return <p className="text-redup">Belum ada unit yang tiba di lokasi pada periode ini.</p>;
  const maks = Math.max(ACUAN_MENIT, ...data.map((d) => d.median));
  const batas = Math.ceil((maks * 1.1) / 10) * 10;
  const posisi = (n: number) => `${(n / batas) * 100}%`;
  const cari = (k: string, j: string) => data.find((d) => d.kecamatan === k && d.jenis_unit === j);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] font-semibold">
        {SERI.map((s) => (
          <span key={s.jenis} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-3 rounded-[3px] ${s.warna}`} />
            {s.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-redup">
          <span aria-hidden="true" className="h-3.5 border-l-2 border-dashed border-ink" />
          Acuan {ACUAN_MENIT} menit (contoh)
        </span>
      </div>

      <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-3" aria-hidden="true">
        {KECAMATAN.map((k) => (
          <div key={k} className="contents">
            <span className="self-center py-2 text-[13px] font-bold">{k}</span>
            {/* Padding kanan menyediakan tempat untuk angka di ujung batang terpanjang. */}
            <div className="border-l border-garis py-2 pr-[72px]">
              <div className="relative flex flex-col gap-0.5">
                <span className="absolute -inset-y-2 z-10 border-l-2 border-dashed border-ink/60" style={{ left: posisi(ACUAN_MENIT) }} />
                {SERI.map((s) => {
                  const d = cari(k, s.jenis);
                  if (!d) {
                    return (
                      <span key={s.jenis} className="flex h-5 items-center pl-1.5 text-xs whitespace-nowrap text-redup">
                        {s.label}: belum ada data
                      </span>
                    );
                  }
                  return (
                    <span key={s.jenis} className="group relative flex h-5 items-center">
                      {/* shrink-0: panjang batang tidak boleh menyusut di layar sempit. */}
                      <span className={`h-4 shrink-0 rounded-r-[4px] ${s.warna}`} style={{ width: posisi(d.median) }} />
                      <span className="relative z-20 ml-1 bg-permukaan px-0.5 text-xs font-bold whitespace-nowrap">{menit(d.median)}</span>
                      <span className="pointer-events-none absolute bottom-full left-2 z-20 hidden rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-permukaan group-hover:block">
                        {k} · {s.label}: {menit(d.median)} dari {d.jumlah} penugasan
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ))}
        <span />
        <div className="flex justify-between pt-1 pr-[72px] text-xs text-redup">
          <span>0</span>
          <span>{batas / 2}</span>
          <span>{batas} mnt</span>
        </div>
      </div>

      <details className="text-sm">
        <summary className="min-h-11 cursor-pointer py-3 font-bold">Lihat sebagai tabel</summary>
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-garis-lembut text-xs text-redup">
              <th scope="col" className="py-1.5 pr-3">KECAMATAN</th>
              <th scope="col" className="py-1.5 pr-3">UNIT</th>
              <th scope="col" className="py-1.5 pr-3">MEDIAN</th>
              <th scope="col" className="py-1.5">PENUGASAN</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={`${d.kecamatan}-${d.jenis_unit}`} className="border-b border-garis-lembut last:border-0">
                <th scope="row" className="py-1.5 pr-3 font-semibold">{d.kecamatan}</th>
                <td className="py-1.5 pr-3 capitalize">{d.jenis_unit}</td>
                <td className="py-1.5 pr-3">{menit(d.median)}</td>
                <td className="py-1.5">{d.jumlah}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

const fmtMinggu = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" });

export function GrafikMingguan({ data }: { data: Mingguan[] }) {
  const maks = Math.max(1, ...data.map((d) => d.jumlah));
  return (
    <ul className="grid grid-cols-8 gap-1.5" aria-label="Insiden per minggu">
      {data.map((d, i) => {
        const tgl = fmtMinggu.format(new Date(`${d.mulai}T00:00:00Z`));
        const terakhir = i === data.length - 1;
        return (
          <li key={d.mulai} className="group relative flex flex-col items-center gap-1">
            <span className="sr-only">
              Minggu mulai {tgl}: {d.jumlah} insiden{terakhir ? " (minggu berjalan)" : ""}
            </span>
            <span aria-hidden="true" className="flex h-[140px] w-full flex-col items-center justify-end gap-1 border-b border-garis">
              <span className="text-xs font-bold">{d.jumlah}</span>
              <span
                className={`w-full max-w-6 rounded-t-[4px] ${terakhir ? "bg-ink" : "bg-nonaktif"}`}
                style={{ height: `${(d.jumlah / maks) * 78}%` }}
              />
            </span>
            <span aria-hidden="true" className="text-center text-[11px] leading-tight text-redup">
              {tgl}
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-full z-20 hidden rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-permukaan group-hover:block"
            >
              Mulai {tgl}: {d.jumlah} insiden
            </span>
          </li>
        );
      })}
    </ul>
  );
}

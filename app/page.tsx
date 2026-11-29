import Link from "next/link";
import { Suspense } from "react";
import { PanelTitikRawan } from "@/components/peta/PanelTitikRawan";
import { HeaderPublik } from "@/components/publik/HeaderPublik";
import { ambilTitikRawan, periodeDari, type Periode, type RingkasanTitikRawan } from "@/lib/queries/titik-rawan";

// Peta titik rawan publik (design/screens/Publik-Peta.dc.html). Tanpa login, tanpa data pelapor.

const LANGKAH = [
  ["Masuk sebagai warga", "Daftar dengan email pribadi. Laporan tercatat atas namamu."],
  [
    "Kirim lokasi dan kondisi",
    "Lokasi diambil dari perangkat setelah kamu mengizinkannya di browser. Tambahkan perkiraan jumlah korban.",
  ],
  ["Operator memverifikasi", "Laporan yang sama digabung, laporan palsu ditolak, lalu unit terdekat ditugaskan."],
  ["Pantau statusnya", "Kamu melihat kapan laporan diterima, diverifikasi, dan unit dikirim."],
] as const;

function jam(n: number) {
  return `${String(n % 24).padStart(2, "0")}.00`;
}

function PilihPeriode({ periode }: { periode: Periode }) {
  const opsi: [Periode, string][] = [
    ["30h", "30 hari"],
    ["12b", "12 bulan"],
  ];
  return (
    <nav aria-label="Periode" className="flex gap-1 rounded-xl bg-[#E7E5DD] p-1">
      {opsi.map(([nilai, label]) => (
        <Link
          key={nilai}
          href={`/?periode=${nilai}`}
          scroll={false}
          aria-current={periode === nilai ? "true" : undefined}
          className={`inline-flex min-h-11 items-center rounded-[9px] px-4 text-[15px] font-bold no-underline ${
            periode === nilai ? "bg-permukaan text-ink shadow-[0_1px_2px_rgba(20,24,31,0.12)]" : "text-redup hover:text-ink"
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function Kartu({ label, nilai, warna }: { label: string; nilai: string; warna?: string }) {
  return (
    <div className="flex flex-col rounded-[14px] bg-permukaan px-[18px] py-4">
      <span className="text-sm text-redup">{label}</span>
      <strong className={`font-judul text-[34px] leading-[1.1] [font-stretch:85%] ${warna ?? ""}`}>{nilai}</strong>
    </div>
  );
}

function Isi({ data }: { data: RingkasanTitikRawan }) {
  const teratas = data.titik[0];
  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3">
        <Kartu label="Insiden selesai ditangani" nilai={String(data.total_insiden)} />
        <Kartu label="Kelurahan paling rawan" nilai={teratas?.kelurahan ?? "—"} />
        <Kartu
          label="Jam paling rawan"
          nilai={data.jam_rawan ? `${jam(data.jam_rawan.jam_mulai)}–${jam(data.jam_rawan.jam_selesai)}` : "—"}
        />
        <Kartu label="Status data" nilai="Contoh" warna="text-sedang-titik" />
      </div>
      {data.titik.length === 0 ? (
        <p className="rounded-[18px] bg-permukaan p-6 text-redup">
          Belum ada insiden yang selesai ditangani pada periode ini.
        </p>
      ) : (
        <PanelTitikRawan key={data.periode} titik={data.titik} />
      )}
    </>
  );
}

async function DataPeta({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const periode = periodeDari((await searchParams).periode);
  let data: RingkasanTitikRawan | null = null;
  try {
    data = await ambilTitikRawan(periode);
  } catch (err) {
    console.error("[peta] Gagal memuat titik rawan:", err);
  }
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-[720px] flex-col gap-1.5">
          <h1 className="font-judul text-[40px] leading-[0.95] font-black uppercase [font-stretch:75%] sm:text-[52px]">
            Titik rawan kecelakaan Kota Malang
          </h1>
          <p className="text-redup">Dihitung dari insiden terverifikasi yang sudah selesai ditangani. Data pelapor tidak ditampilkan.</p>
        </div>
        <PilihPeriode periode={periode} />
      </div>
      {data ? (
        <Isi data={data} />
      ) : (
        <p role="alert" className="rounded-[18px] border border-berat bg-berat-latar p-6 text-berat">
          Data peta sedang tidak bisa dimuat. Coba muat ulang halaman beberapa saat lagi.
        </p>
      )}
    </>
  );
}

export default function Beranda({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <HeaderPublik />
      <main className="flex-1 px-4 pt-8 pb-16 sm:px-6">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6">
          <Suspense fallback={<p className="rounded-[18px] bg-permukaan p-6 text-redup">Memuat data titik rawan…</p>}>
            <DataPeta searchParams={searchParams} />
          </Suspense>

          <section id="cara" aria-labelledby="judul-cara" className="flex scroll-mt-4 flex-col gap-4 pt-4">
            <h2 id="judul-cara" className="font-judul text-[30px] font-black uppercase [font-stretch:80%] sm:text-4xl">
              Cara melapor lewat SIGAP
            </h2>
            <ol className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-3">
              {LANGKAH.map(([judul, isi], i) => (
                <li key={judul} className="muncul-gulir flex flex-col gap-2 rounded-2xl bg-permukaan p-5">
                  <span className="font-mono font-bold text-redup">{String(i + 1).padStart(2, "0")}</span>
                  <strong className="text-lg">{judul}</strong>
                  <span className="text-[15px] text-redup">{isi}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>
      <footer className="bg-ink px-4 py-6 text-[#C9CED6] sm:px-6">
        <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-x-6 gap-y-2 text-sm">
          <span>SIGAP Malang · Proyek akhir mata kuliah basis data</span>
          <span>Data pada halaman ini adalah data contoh, bukan statistik resmi.</span>
        </div>
      </footer>
    </div>
  );
}

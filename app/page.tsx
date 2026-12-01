import Link from "next/link";
import { Suspense } from "react";
import { PanelTitikRawan } from "@/components/peta/PanelTitikRawan";
import { HeaderPublik } from "@/components/publik/HeaderPublik";
import { Footer, PesanDarurat } from "@/components/ui";
import { ambilCctv, type Cctv } from "@/lib/queries/cctv";
import { ambilTitikRawan, periodeDari, type Periode, type RingkasanTitikRawan } from "@/lib/queries/titik-rawan";

// Peta titik rawan publik. Tanpa login, tanpa data pelapor.

const LANGKAH = [
  ["Masuk sebagai warga", "Daftar dengan email pribadi. Laporan tercatat atas namamu."],
  [
    "Kirim lokasi dan kondisi",
    "Lokasi diambil dari perangkat setelah kamu mengizinkannya. Tambahkan perkiraan jumlah korban.",
  ],
  ["Operator memverifikasi", "Laporan yang sama digabung, laporan palsu ditolak, lalu unit terdekat ditugaskan."],
  ["Pantau statusnya", "Kamu bisa melihat kapan laporan diterima, diverifikasi, dan unit dikirim."],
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
    <nav aria-label="Periode" className="seg flex-none">
      {opsi.map(([nilai, label]) => (
        <Link
          key={nilai}
          href={`/?periode=${nilai}`}
          scroll={false}
          aria-current={periode === nilai ? "page" : undefined}
          className="min-h-11 hover:no-underline"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function Ringkasan({ data }: { data: RingkasanTitikRawan }) {
  const teratas = data.titik[0];
  const isi: [string, string, string?][] = [
    ["Insiden selesai ditangani", String(data.total_insiden)],
    ["Kelurahan paling rawan", teratas?.kelurahan ?? "Belum ada"],
    [
      "Jam paling rawan",
      data.jam_rawan ? `${jam(data.jam_rawan.jam_mulai)} sampai ${jam(data.jam_rawan.jam_selesai)}` : "Belum ada",
    ],
    ["Status data", "Contoh", "text-sedang"],
  ];
  return (
    <section aria-label="Ringkasan" className="kartu grid grid-cols-2 lg:grid-cols-4">
      {isi.map(([k, v, warna], i) => (
        <div
          key={k}
          className={`px-4 py-3.5 ${i % 2 ? "border-l border-garis-lembut" : ""} ${i >= 2 ? "border-t border-garis-lembut lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}
        >
          <div className="stat-k">{k}</div>
          <div className={`stat-v ${warna ?? ""}`}>{v}</div>
        </div>
      ))}
    </section>
  );
}

async function DataPeta({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const periode = periodeDari((await searchParams).periode);
  let data: RingkasanTitikRawan | null = null;
  let cctv: Cctv[] = [];
  try {
    [data, cctv] = await Promise.all([
      ambilTitikRawan(periode),
      // Lokasi CCTV hanya pelengkap; peta tetap tampil walau gagal dimuat.
      ambilCctv().catch((err) => {
        console.error("[peta] Gagal memuat CCTV:", err);
        return [];
      }),
    ]);
  } catch (err) {
    console.error("[peta] Gagal memuat titik rawan:", err);
  }
  return (
    <>
      <div className="flex flex-col items-start justify-between gap-4 pt-5 pb-4 sm:flex-row sm:items-end sm:pt-7 sm:pb-5">
        <div className="flex flex-col gap-2">
          <h1 className="t-display">Titik rawan kecelakaan Kota Malang</h1>
          <p className="text-redup">Dihitung dari insiden terverifikasi yang sudah selesai ditangani. Data pelapor tidak ditampilkan.</p>
        </div>
        <PilihPeriode periode={periode} />
      </div>
      <div className="flex flex-col gap-4">
        <PesanDarurat>
          <strong>Ada korban dan butuh pertolongan sekarang?</strong> Telepon{" "}
          <a href="tel:112">
            <strong>112</strong>
          </a>
          . Laporan SIGAP diverifikasi operator dan tidak menggantikan panggilan darurat.
        </PesanDarurat>
        {data ? (
          <>
            <Ringkasan data={data} />
            {data.titik.length === 0 ? (
              <p className="kartu px-5 py-6 text-redup">Belum ada insiden yang selesai ditangani pada periode ini.</p>
            ) : (
              <PanelTitikRawan key={data.periode} titik={data.titik} cctv={cctv} />
            )}
          </>
        ) : (
          <p role="alert" className="pesan pesan-bahaya">
            Data peta sedang tidak bisa dimuat. Coba muat ulang halaman beberapa saat lagi.
          </p>
        )}
      </div>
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
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 sm:px-6">
        <Suspense fallback={<p className="kartu mt-7 px-5 py-6 text-redup">Memuat data titik rawan…</p>}>
          <DataPeta searchParams={searchParams} />
        </Suspense>

        <section id="cara" aria-labelledby="judul-cara" className="mt-8 flex scroll-mt-16 flex-col gap-2">
          <h2 id="judul-cara" className="t-subtitle">
            Cara melapor lewat SIGAP
          </h2>
          <ol className="kartu grid sm:grid-cols-2 lg:grid-cols-4">
            {LANGKAH.map(([judul, isi], i) => (
              <li
                key={judul}
                className="muncul-gulir flex flex-col gap-1 border-garis-lembut px-5 py-4 not-first:border-t sm:nth-2:border-t-0 sm:even:border-l lg:not-first:border-t-0 lg:not-first:border-l"
              >
                <span className="badge badge-garis w-6 justify-center tabular-nums">{i + 1}</span>
                <span className="mt-1.5 font-semibold">{judul}</span>
                <span className="text-redup">{isi}</span>
              </li>
            ))}
          </ol>
        </section>
      </main>
      <Footer />
    </div>
  );
}

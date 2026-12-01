import Link from "next/link";
import type { ReactNode } from "react";

/* Komponen tampilan bersama (design system Fluent, lihat app/globals.css). */

const IKON = {
  peta: (
    <>
      <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" />
      <path d="M9 4v14M15 6v14" />
    </>
  ),
  tambah: <path d="M12 5v14M5 12h14" />,
  dokumen: (
    <>
      <path d="M7 3h7l5 5v13H7z" />
      <path d="M14 3v5h5M10 13h6M10 17h6" />
    </>
  ),
  telepon: (
    <path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16.5 16.5 0 0 1 4.5 5.5a2 2 0 0 1 2-2z" />
  ),
  orang: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
    </>
  ),
  orangBanyak: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.5 2 6.5 5.5" />
      <path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.8 3 2.5 3.5 5.2" />
    </>
  ),
  denyut: <path d="M3 12h4l2-5 4 10 2-5h6" />,
  grafik: <path d="M4 4v16h16M8 16v-5M12 16V8M16 16v-3" />,
  kunci: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M17 6l2 2M15 8l2 2" />
    </>
  ),
  keluar: <path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" />,
  pin: (
    <>
      <path d="M12 21s-6.5-6.1-6.5-11a6.5 6.5 0 0 1 13 0c0 4.9-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.3" />
    </>
  ),
  peringatan: <path d="M12 4 2.8 20h18.4zM12 10v4.5M12 17.2v.3" />,
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8v.3" />
    </>
  ),
  centang: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  segarkan: <path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5" />,
  rumah: (
    <>
      <path d="M4 11 12 4l8 7" />
      <path d="M6 9.5V20h12V9.5" />
    </>
  ),
  daftar: <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />,
  jam: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  lonceng: (
    <>
      <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  panah: <path d="M5 12h14M13 6l6 6-6 6" />,
  silang: <path d="M6 6l12 12M18 6 6 18" />,
  kamera: (
    <>
      <path d="M3 7h12v10H3z" />
      <path d="m15 10 6-3v10l-6-3" />
    </>
  ),
  unduh: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  ambulans: (
    <>
      <path d="M3 17V8h11v9M14 11h4l3 3v3h-7" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
      <path d="M8.5 10v4M6.5 12h4" />
    </>
  ),
} as const;

export type NamaIkon = keyof typeof IKON;

/** Ikon garis 20 px (sm: 16 px, lg: 24 px), warnanya mengikuti teks. */
export function Ikon({ nama, ukuran = 20, className = "" }: { nama: NamaIkon; ukuran?: number; className?: string }) {
  return (
    <svg
      width={ukuran}
      height={ukuran}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-none ${className}`}
    >
      {IKON[nama]}
    </svg>
  );
}

/** Kotak kuning kecil dengan garis denyut. */
export function TandaSigap({ besar = false }: { besar?: boolean }) {
  return (
    <span className="logo-mark" style={besar ? { width: 32, height: 32, borderRadius: 7 } : undefined}>
      <svg width={besar ? 20 : 16} height={besar ? 20 : 16} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#242424" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 12h4l2-5 4 10 2-5h6" />
      </svg>
    </span>
  );
}

/** Logo SIGAP + subjudul (Kota Malang, Admin, dll.), menaut ke beranda. */
export function LogoSigap({ sub = "Kota Malang", href = "/" }: { sub?: string; href?: string }) {
  return (
    <Link
      href={href}
      aria-label={`SIGAP ${sub}, beranda`}
      className="inline-flex min-h-11 flex-none items-center gap-2.5 text-[15px] font-semibold text-teks hover:text-teks hover:no-underline"
    >
      <TandaSigap />
      SIGAP
      {sub && <small className="ml-0.5 text-[13px] font-normal text-redup">{sub}</small>}
    </Link>
  );
}

/** Peringatan darurat 112. */
export function PesanDarurat({ children }: { children?: ReactNode }) {
  return (
    <div role="note" className="pesan pesan-darurat">
      <Ikon nama="telepon" />
      <span>
        {children ?? (
          <>
            <strong>Ada korban?</strong> Telepon{" "}
            <a href="tel:112">
              <strong>112</strong>
            </a>{" "}
            dulu. Laporan ini membantu koordinasi unit.
          </>
        )}
      </span>
    </div>
  );
}

/** Kotak pesan (info, bahaya, peringatan, sukses). */
export function Pesan({
  jenis = "info",
  children,
  role,
}: {
  jenis?: "info" | "bahaya" | "peringatan" | "sukses" | "netral";
  children: ReactNode;
  role?: "alert" | "status";
}) {
  const ikon: NamaIkon = jenis === "sukses" ? "centang" : jenis === "info" || jenis === "netral" ? "info" : "peringatan";
  return (
    <div role={role} className={`pesan ${jenis === "netral" ? "" : `pesan-${jenis}`}`}>
      <Ikon nama={ikon} />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/** Footer halaman publik dan warga. */
export function Footer() {
  return (
    <footer className="kaca mt-10 flex-none border-t border-garis-lembut">
      <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-2 px-4 py-4 text-xs text-redup sm:flex-row sm:px-6">
        <span>{"SIGAP Malang, proyek Database LAB oleh Nu'man, Efraim, dan Nyoman"}</span>
        <span>Data di halaman ini adalah data contoh, bukan statistik resmi.</span>
      </div>
    </footer>
  );
}

/** Inisial dari nama (maks. 2 huruf). */
export function inisial(nama: string) {
  return nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((k) => k[0]!.toUpperCase())
    .join("");
}

/** Lingkaran inisial (latar kuning muda). */
export function Avatar({ nama, besar = false }: { nama: string; besar?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`grid flex-none place-items-center rounded-full bg-terpilih font-semibold text-kuning-teks ${besar ? "size-12 text-base" : "size-8 text-xs"}`}
    >
      {inisial(nama)}
    </span>
  );
}

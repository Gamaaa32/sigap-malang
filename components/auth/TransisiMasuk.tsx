"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Bumi } from "@/components/auth/Bumi";

const muatPeta = () => import("@/components/auth/ZoomMalang");
const ZoomMalang = dynamic(muatPeta, { ssr: false });

type OpsiTransisi = { judul: string; keterangan: string };
const OPSI_MASUK: OpsiTransisi = { judul: "Berhasil masuk", keterangan: "Membuka beranda…" };

type Transisi = {
  /** Muat kode peta lebih awal (dipanggil saat proses masuk dimulai). */
  siapkan: () => void;
  /** Login berhasil: jalankan animasi, lalu pindah ke tujuan. */
  mulai: (tujuan: string, opsi?: OpsiTransisi) => void;
};

const Konteks = createContext<Transisi | null>(null);

function kurangiGerak() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Tanpa provider (atau saat animasi dimatikan): langsung pindah halaman seperti biasa. */
export function useTransisiMasuk(): Transisi {
  const router = useRouter();
  const ctx = useContext(Konteks);
  return useMemo(
    () =>
      ctx ?? {
        siapkan: () => {},
        mulai: (tujuan: string) => {
          router.replace(tujuan);
          router.refresh();
        },
      },
    [ctx, router],
  );
}

type Tahap = "bumi" | "peta";

export function TransisiMasukProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [tujuan, setTujuan] = useState<string | null>(null);
  const [tahap, setTahap] = useState<Tahap>("bumi");
  const [opsi, setOpsi] = useState<OpsiTransisi>(OPSI_MASUK);
  const [petaSiap, setPetaSiap] = useState(false);
  const sudahPergi = useRef(false);

  // Halaman masuk disimpan tersembunyi oleh Next.js (<Activity>) setelah pindah halaman.
  // Reset saat disembunyikan, agar overlay tidak muncul lagi (dan macet) ketika kembali ke /masuk.
  useEffect(
    () => () => {
      sudahPergi.current = false;
      setTujuan(null);
      setTahap("bumi");
      setOpsi(OPSI_MASUK);
    },
    [],
  );
  const tombol = useRef<HTMLButtonElement>(null);

  const pergi = useCallback(
    (ke: string) => {
      if (sudahPergi.current) return;
      sudahPergi.current = true;
      router.replace(ke);
      router.refresh();
    },
    [router],
  );

  const nilai = useMemo<Transisi>(
    () => ({
      siapkan: () => {
        if (!kurangiGerak()) void muatPeta();
      },
      mulai: (ke, o = OPSI_MASUK) => {
        if (kurangiGerak()) {
          pergi(ke);
          return;
        }
        router.prefetch(ke);
        void muatPeta().then(
          () => setPetaSiap(true),
          () => setPetaSiap(false),
        );
        setOpsi(o);
        setTujuan(ke);
      },
    }),
    [pergi, router],
  );

  // Fokus ke tombol Lewati agar pengguna keyboard bisa langsung melewati animasi.
  // Batas waktu cadangan: apa pun yang terjadi, pindah halaman paling lambat 7 detik.
  useEffect(() => {
    if (!tujuan) return;
    tombol.current?.focus();
    const t = window.setTimeout(() => pergi(tujuan), 7000);
    return () => window.clearTimeout(t);
  }, [tujuan, pergi]);

  const keTahapPeta = useCallback(() => {
    if (!tujuan) return;
    // Kode peta gagal dimuat: lewati bagian peta.
    if (!petaSiap) pergi(tujuan);
    else setTahap("peta");
  }, [petaSiap, pergi, tujuan]);

  return (
    <Konteks.Provider value={nilai}>
      {children}
      {tujuan && (
        <div className="area-gelap fixed inset-0 z-[2000] overflow-hidden bg-ink text-permukaan">
          <div
            aria-hidden="true"
            className={`absolute inset-0 isolate z-0 transition-opacity duration-700 ${tahap === "peta" ? "opacity-100" : "opacity-0"}`}
          >
            {petaSiap && <ZoomMalang mulai={tahap === "peta"} onSelesai={() => pergi(tujuan)} />}
          </div>
          <Bumi
            fokus
            penuh
            skala={0.85}
            skalaFokus={2.6}
            onFokusSelesai={keTahapPeta}
            onTidakDidukung={keTahapPeta}
            className={`absolute inset-0 z-[1] transition-opacity duration-700 ${tahap === "peta" ? "opacity-0" : "opacity-100"}`}
          />
          <div className="pointer-events-none absolute inset-x-0 top-6 z-10 mx-auto flex w-[min(92%,420px)] flex-col items-center gap-2 rounded-2xl bg-ink/95 px-5 py-5 text-center shadow-[0_10px_30px_rgba(20,24,31,0.35)] sm:top-10">
            <p role="status" className="font-judul text-2xl font-extrabold uppercase [font-stretch:85%] sm:text-3xl">
              {opsi.judul}
            </p>
            <p className="text-[#C9CED6]">{tahap === "peta" ? "Menuju Kota Malang…" : opsi.keterangan}</p>
            <button
              ref={tombol}
              type="button"
              onClick={() => pergi(tujuan)}
              className="pointer-events-auto min-h-11 rounded-xl border-[1.5px] border-[#5B6370] px-5 font-bold text-permukaan hover:border-kuning hover:text-kuning"
            >
              Lewati animasi
            </button>
          </div>
        </div>
      )}
    </Konteks.Provider>
  );
}

/**
 * Tautan ke peta publik dengan transisi bumi yang sama. Tetap tautan <a> asli:
 * Ctrl/Cmd+klik, klik tengah, dan tanpa JavaScript berjalan seperti tautan biasa.
 */
export function TautanPetaPublik({ className, children }: { className?: string; children: ReactNode }) {
  const transisi = useTransisiMasuk();
  function klik(e: MouseEvent<HTMLAnchorElement>) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    transisi.siapkan();
    transisi.mulai("/", { judul: "Peta titik rawan", keterangan: "Membuka peta publik…" });
  }
  return (
    <Link href="/" onClick={klik} className={className}>
      {children}
    </Link>
  );
}

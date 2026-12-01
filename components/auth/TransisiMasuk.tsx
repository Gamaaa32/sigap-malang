"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { Globe, type KendaliGlobe } from "@/components/auth/Globe";
import { TandaSigap } from "@/components/ui";

type OpsiTransisi = { judul: string; keterangan: string };
const OPSI_MASUK: OpsiTransisi = { judul: "Berhasil masuk", keterangan: "Menuju Kota Malang…" };
const DURASI = 3400;

type Transisi = {
  /** Dipanggil saat proses masuk dimulai (cadangan untuk persiapan). */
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

/** Layar transisi: globe berputar lalu zoom ke Kota Malang, dengan toast kaca di atas. */
function LayarTransisi({ opsi, onSelesai }: { opsi: OpsiTransisi; onSelesai: () => void }) {
  const globe = useRef<KendaliGlobe>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  const [jalan, setJalan] = useState(false);
  const [tiba, setTiba] = useState(false);

  useEffect(() => {
    tombol.current?.focus();
    const t = window.setTimeout(() => {
      setJalan(true);
      globe.current?.fokusMalang({
        durasi: DURASI,
        zoom: 6,
        onSelesai: () => {
          setTiba(true);
          window.setTimeout(onSelesai, 450);
        },
      });
    }, 400);
    return () => window.clearTimeout(t);
  }, [onSelesai]);

  return (
    <div className="fixed inset-0 z-[2000] overflow-hidden bg-latar">
      <div aria-hidden="true" className="absolute inset-0">
        <Globe start={20} tilt={5} scale={0.62} ref={globe} />
      </div>
      <div className="kaca-bening absolute top-8 left-1/2 z-[2] w-[min(420px,calc(100vw-32px))] -translate-x-1/2 rounded-xl px-5 py-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <TandaSigap />
            <div role="status" aria-live="polite">
              <div className="font-semibold">{opsi.judul}</div>
              <div className="text-xs text-redup">{tiba ? "Membuka beranda…" : opsi.keterangan}</div>
            </div>
          </div>
          <button ref={tombol} type="button" onClick={onSelesai} className="btn btn-halus btn-44">
            Lewati
          </button>
        </div>
        <div className="mt-3 h-[3px] overflow-hidden rounded-sm bg-black/[.08]">
          <i
            className="block h-full rounded-sm bg-kuning"
            style={{
              width: jalan ? "100%" : "0%",
              transition: jalan ? `width ${DURASI}ms cubic-bezier(.65,0,.35,1)` : "none",
            }}
          />
        </div>
      </div>
      <div
        aria-hidden="true"
        className={`kaca-bening absolute top-1/2 left-1/2 z-[2] translate-x-[-50%] translate-y-7 rounded-full px-3 py-1.5 font-semibold transition-opacity duration-400 ${tiba ? "opacity-100" : "opacity-0"}`}
      >
        Kota Malang
      </div>
    </div>
  );
}

export function TransisiMasukProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [tujuan, setTujuan] = useState<string | null>(null);
  const [opsi, setOpsi] = useState<OpsiTransisi>(OPSI_MASUK);
  const sudahPergi = useRef(false);

  // Halaman masuk disimpan tersembunyi oleh Next.js (<Activity>) setelah pindah halaman.
  // Reset saat disembunyikan, agar overlay tidak muncul lagi ketika kembali ke /masuk.
  useEffect(
    () => () => {
      sudahPergi.current = false;
      setTujuan(null);
      setOpsi(OPSI_MASUK);
    },
    [],
  );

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
      siapkan: () => {},
      mulai: (ke, o = OPSI_MASUK) => {
        if (kurangiGerak()) {
          pergi(ke);
          return;
        }
        router.prefetch(ke);
        setOpsi(o);
        setTujuan(ke);
      },
    }),
    [pergi, router],
  );

  // Batas waktu cadangan: apa pun yang terjadi, pindah halaman paling lambat 7 detik.
  useEffect(() => {
    if (!tujuan) return;
    const t = window.setTimeout(() => pergi(tujuan), 7000);
    return () => window.clearTimeout(t);
  }, [tujuan, pergi]);

  const selesai = useCallback(() => {
    if (tujuan) pergi(tujuan);
  }, [pergi, tujuan]);

  return (
    <Konteks.Provider value={nilai}>
      {children}
      {tujuan && <LayarTransisi opsi={opsi} onSelesai={selesai} />}
    </Konteks.Provider>
  );
}

/**
 * Tautan ke peta publik dengan transisi globe yang sama. Tetap tautan <a> asli:
 * Ctrl/Cmd+klik, klik tengah, dan tanpa JavaScript berjalan seperti tautan biasa.
 */
export function TautanPetaPublik({ className, children }: { className?: string; children: ReactNode }) {
  const transisi = useTransisiMasuk();
  function klik(e: MouseEvent<HTMLAnchorElement>) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    transisi.mulai("/", { judul: "Peta titik rawan", keterangan: "Membuka peta publik…" });
  }
  return (
    <Link href="/" onClick={klik} className={className}>
      {children}
    </Link>
  );
}

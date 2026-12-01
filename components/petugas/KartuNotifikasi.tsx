"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Ikon } from "@/components/ui";
import { aktifkanLangganan, langgananSekarang, perangkatIos, pushDidukung, terpasang } from "@/lib/push-klien";

type Keadaan = "memeriksa" | "tidak_didukung" | "belum" | "ditolak" | "aktif";

const TEKS: Record<Keadaan, [string, string]> = {
  memeriksa: ["Memeriksa", ""],
  tidak_didukung: ["Tidak didukung", "badge-bahaya"],
  belum: ["Belum diizinkan", "badge-bahaya"],
  ditolak: ["Diblokir", "badge-bahaya"],
  aktif: ["Aktif", "badge-ok"],
};

/** Pendaftaran pertama ke layanan push bisa lambat; setelah ini tombol bisa dicoba lagi. */
const BATAS_TUNGGU_MS = 90_000;

const kelasUtama = "btn btn-primer btn-44 self-start";

export function KartuNotifikasi() {
  const [keadaan, setKeadaan] = useState<Keadaan>("memeriksa");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    async function periksa(): Promise<Keadaan> {
      if (!pushDidukung()) return "tidak_didukung";
      if (Notification.permission === "denied") return "ditolak";
      if (Notification.permission !== "granted" || !(await langgananSekarang())) return "belum";
      // Sinkronkan dengan server: langganan mungkin berpindah akun atau pernah dinonaktifkan.
      await aktifkanLangganan();
      return "aktif";
    }
    periksa()
      .then((k) => !batal && setKeadaan(k))
      .catch((e: Error) => {
        if (batal) return;
        setKeadaan("belum");
        setGalat(e.message);
      });
    return () => {
      batal = true;
    };
  }, []);

  async function izinkan() {
    setSibuk(true);
    setGalat(null);
    setInfo(null);
    const lambat = setTimeout(() => setInfo("Masih menghubungkan ke layanan notifikasi browser…"), 5_000);
    const habis = setTimeout(() => {
      setSibuk(false);
      setInfo(null);
      setGalat("Layanan notifikasi browser belum merespons. Periksa internet lalu coba lagi.");
    }, BATAS_TUNGGU_MS);
    try {
      const izin = await Notification.requestPermission();
      if (izin === "denied") return setKeadaan("ditolak");
      if (izin !== "granted") return setGalat("Izin notifikasi belum diberikan.");
      await aktifkanLangganan();
      // Keberhasilan yang datang terlambat tetap diterima.
      setGalat(null);
      setKeadaan("aktif");
    } catch (err) {
      const nama = (err as Error).name;
      setGalat(
        nama === "AbortError" || nama === "NotAllowedError" || nama === "NotSupportedError"
          ? "Browser tidak bisa terhubung ke layanan notifikasi. Coba Chrome, Edge, Firefox, atau Safari terbaru."
          : (err as Error).message,
      );
    } finally {
      clearTimeout(lambat);
      clearTimeout(habis);
      setInfo(null);
      setSibuk(false);
    }
  }

  async function kirimUji() {
    setSibuk(true);
    setGalat(null);
    setInfo(null);
    try {
      const res = await fetch("/api/push/uji", { method: "POST" });
      const d = (await res.json().catch(() => ({}))) as { pesan?: string };
      if (!res.ok) throw new Error(d.pesan ?? "Notifikasi uji gagal dikirim.");
      setInfo("Notifikasi uji terkirim. Lihat di layar perangkat.");
    } catch (err) {
      setGalat((err as Error).message);
    } finally {
      setSibuk(false);
    }
  }

  const aktif = keadaan === "aktif";
  const [labelBadge, kelasBadge] = TEKS[keadaan];
  return (
    <section aria-labelledby="judul-notif" className="flex items-start gap-3 px-4 py-3">
      <Ikon nama="lonceng" className="mt-px" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2" aria-live="polite">
          <h2 id="judul-notif" className="font-semibold">
            Notifikasi tugas darurat
          </h2>
          <span className={`badge ${kelasBadge}`}>{labelBadge}</span>
        </div>
        {aktif ? (
          <p className="-mt-1.5 text-xs text-redup">Tugas baru muncul sebagai notifikasi di perangkat ini.</p>
        ) : (
          keadaan !== "memeriksa" && (
            <p className="-mt-1.5 text-xs text-redup">
              Tanpa izin notifikasi, tugas baru hanya terlihat saat halaman ini terbuka.
              {keadaan === "ditolak" && " Izinkan Notifikasi di pengaturan situs, lalu muat ulang."}
            </p>
          )
        )}
        {keadaan === "belum" && (
          <button type="button" onClick={izinkan} disabled={sibuk} aria-busy={sibuk} className={kelasUtama}>
            {sibuk ? "Memproses…" : "Izinkan notifikasi"}
          </button>
        )}
        {aktif && (
          <button type="button" onClick={kirimUji} disabled={sibuk} aria-busy={sibuk} className="btn btn-44 self-start">
            {sibuk ? "Mengirim…" : "Kirim notifikasi uji"}
          </button>
        )}
        {info && (
          <p role="status" className="pesan pesan-sukses text-xs">
            {info}
          </p>
        )}
        {galat && (
          <p role="alert" className="pesan pesan-bahaya text-xs">
            {galat}
          </p>
        )}
        <details className="text-xs text-redup">
          <summary className="inline-flex min-h-11 cursor-pointer items-center text-kuning-teks">Pakai iPhone?</summary>
          <p>
            Notifikasi website di iPhone hanya bisa setelah SIGAP dipasang ke layar utama: buka menu Bagikan, pilih Tambah ke
            Layar Utama, lalu buka SIGAP dari ikonnya dan izinkan notifikasi.
          </p>
        </details>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Pasang ke layar utama
// ---------------------------------------------------------------------------

type EventPasang = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

// Event bisa muncul sebelum kartu dirender, jadi ditangkap di tingkat modul.
let eventPasang: EventPasang | null = null;
let barusTerpasang = false;
const pendengar = new Set<() => void>();
const beriTahu = () => pendengar.forEach((f) => f());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    eventPasang = e as EventPasang;
    beriTahu();
  });
  window.addEventListener("appinstalled", () => {
    eventPasang = null;
    barusTerpasang = true;
    beriTahu();
  });
}
function langganan(f: () => void) {
  pendengar.add(f);
  return () => {
    pendengar.delete(f);
  };
}
type KeadaanPasang = "terpasang" | "siap" | "ios" | "manual";
function keadaanPasang(): KeadaanPasang {
  if (barusTerpasang || terpasang()) return "terpasang";
  if (eventPasang) return "siap";
  return perangkatIos() ? "ios" : "manual";
}

const TEKS_PASANG: Record<KeadaanPasang, string> = {
  terpasang: "Buka dari ikon agar notifikasi dan tampilan layar penuh berjalan.",
  siap: "Dibuka seperti aplikasi, tanpa toko aplikasi.",
  ios: "Buka menu Bagikan, lalu pilih Tambah ke Layar Utama.",
  manual: "Buka menu browser, lalu pilih Pasang aplikasi atau Tambahkan ke layar utama.",
};

export function KartuPasang() {
  const keadaan = useSyncExternalStore(langganan, keadaanPasang, () => "manual" as const);

  async function pasang() {
    const e = eventPasang;
    if (!e) return;
    eventPasang = null; // prompt() hanya bisa dipakai sekali
    await e.prompt();
    await e.userChoice;
    beriTahu();
  }

  return (
    <section aria-labelledby="judul-pasang" className="flex items-start gap-3 px-4 py-3">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="mt-px flex-none">
        <rect x="7" y="3" width="10" height="18" rx="2" />
        <path d="M11 18h2" />
      </svg>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 id="judul-pasang" className="font-semibold">
          {keadaan === "terpasang" ? "SIGAP terpasang di layar utama" : "Pasang SIGAP ke layar utama"}
        </h2>
        <p className="text-xs text-redup">{TEKS_PASANG[keadaan]}</p>
      </div>
      {keadaan === "siap" && (
        <button type="button" onClick={pasang} className="btn btn-primer btn-44 flex-none">
          Pasang
        </button>
      )}
    </section>
  );
}

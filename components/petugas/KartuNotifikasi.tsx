"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { aktifkanLangganan, langgananSekarang, perangkatIos, pushDidukung, terpasang } from "@/lib/push-klien";

type Keadaan = "memeriksa" | "tidak_didukung" | "belum" | "ditolak" | "aktif";

const TEKS: Record<Keadaan, string> = {
  memeriksa: "Memeriksa perangkat…",
  tidak_didukung: "Browser ini belum mendukung notifikasi",
  belum: "Belum diizinkan di browser ini",
  ditolak: "Diblokir di pengaturan browser",
  aktif: "Aktif di perangkat ini",
};

/** Pendaftaran pertama ke layanan push bisa lambat; setelah ini tombol bisa dicoba lagi. */
const BATAS_TUNGGU_MS = 90_000;

const kelasUtama = "min-h-12 rounded-xl bg-ink px-4 font-bold text-kuning hover:bg-[#2A303B] disabled:opacity-60";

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
  return (
    <section aria-labelledby="judul-notif" className="flex flex-col gap-2.5 rounded-2xl bg-permukaan p-4">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`flex size-10 flex-none items-center justify-center rounded-full ${aktif ? "bg-tersedia-latar text-tersedia" : "bg-berat-latar text-berat"}`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9M10 20a2.2 2.2 0 0 0 4 0" />
          </svg>
        </span>
        <span className="flex flex-col leading-snug" aria-live="polite">
          <strong id="judul-notif">Notifikasi tugas darurat</strong>
          <span className={`text-[13px] font-bold ${aktif ? "text-tersedia" : keadaan === "memeriksa" ? "text-redup" : "text-berat"}`}>{TEKS[keadaan]}</span>
        </span>
      </div>

      {(keadaan === "belum" || keadaan === "tidak_didukung" || keadaan === "ditolak") && (
        <p className="text-[13px] text-redup">
          Tanpa izin notifikasi, tugas baru hanya terlihat saat halaman ini sedang dibuka.
          {keadaan === "ditolak" && " Buka pengaturan situs di browser, izinkan Notifikasi, lalu muat ulang halaman ini."}
        </p>
      )}
      {keadaan === "belum" && (
        <button type="button" onClick={izinkan} disabled={sibuk} aria-busy={sibuk} className={kelasUtama}>
          {sibuk ? "Memproses…" : "Izinkan notifikasi"}
        </button>
      )}
      {aktif && (
        <button
          type="button"
          onClick={kirimUji}
          disabled={sibuk}
          aria-busy={sibuk}
          className="min-h-12 rounded-xl border-[1.5px] border-garis bg-permukaan px-4 font-bold text-ink hover:border-ink disabled:opacity-60"
        >
          {sibuk ? "Mengirim…" : "Kirim notifikasi uji"}
        </button>
      )}
      {info && (
        <p role="status" className="rounded-[10px] bg-tersedia-latar px-3 py-2.5 text-sm text-tersedia">
          {info}
        </p>
      )}
      {galat && (
        <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3 py-2.5 text-sm text-[#7A271A]">
          {galat}
        </p>
      )}

      <details className="text-[13px] text-redup">
        <summary className="min-h-11 cursor-pointer py-3.5 font-bold text-ink">Pakai iPhone?</summary>
        Notifikasi website di iPhone hanya bisa setelah SIGAP dipasang ke layar utama: buka menu Bagikan, pilih Tambah ke
        Layar Utama, lalu buka SIGAP dari ikonnya dan izinkan notifikasi.
      </details>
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
    <section aria-labelledby="judul-pasang" className="flex items-center gap-3 rounded-2xl bg-permukaan p-4">
      <span aria-hidden="true" className="flex size-10 flex-none items-center justify-center rounded-xl bg-ink">
        <svg width="24" height="24" viewBox="0 0 44 44">
          <rect x="7" y="7" width="30" height="30" rx="4" transform="rotate(45 22 22)" fill="#FFC72C" />
        </svg>
      </span>
      <span className="flex flex-1 flex-col leading-snug">
        <strong id="judul-pasang">{keadaan === "terpasang" ? "SIGAP terpasang di layar utama" : "Pasang SIGAP ke layar utama"}</strong>
        <span className="text-[13px] text-redup">{TEKS_PASANG[keadaan]}</span>
      </span>
      {keadaan === "siap" && (
        <button type="button" onClick={pasang} className="min-h-11 flex-none rounded-xl bg-ink px-4 font-bold text-kuning hover:bg-[#2A303B]">
          Pasang
        </button>
      )}
    </section>
  );
}

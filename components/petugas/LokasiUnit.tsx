"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Kirim lokasi paling sering tiap 30 detik (server menolak kiriman lebih rapat). */
const INTERVAL_KIRIM_MS = 30_000;

export type StatusLokasi = {
  keadaan: "menunggu" | "aktif" | "ditolak" | "tidak_didukung" | "gagal";
  terakhirTerkirim: Date | null;
  akurasi: number | null;
  galat: string | null;
};

// Store kecil agar status lokasi bisa dibaca kartu di halaman mana pun.
const AWAL: StatusLokasi = { keadaan: "menunggu", terakhirTerkirim: null, akurasi: null, galat: null };
let status: StatusLokasi = AWAL;
const pendengar = new Set<() => void>();
function ubah(perubahan: Partial<StatusLokasi>) {
  status = { ...status, ...perubahan };
  pendengar.forEach((f) => f());
}
function langganan(f: () => void) {
  pendengar.add(f);
  return () => pendengar.delete(f);
}

export function useLokasiUnit(): StatusLokasi {
  return useSyncExternalStore(langganan, () => status, () => AWAL);
}

/**
 * Memantau lokasi perangkat (watchPosition) selama halaman petugas terbuka dan
 * mengirimkannya ke /api/petugas/lokasi. Hanya dirender setelah role petugas dicek
 * di server. Geolocation tidak berjalan di latar belakang.
 */
export function PengirimLokasi() {
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      ubah({ keadaan: "tidak_didukung" });
      return;
    }
    let posisi: GeolocationPosition | null = null;
    let terakhir = 0;
    let mengirim = false;

    async function kirim() {
      if (!posisi || mengirim || Date.now() - terakhir < INTERVAL_KIRIM_MS) return;
      mengirim = true;
      const p = posisi;
      try {
        const res = await fetch("/api/petugas/lokasi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat: p.coords.latitude, lng: p.coords.longitude }),
        });
        if (res.ok) {
          terakhir = Date.now();
          ubah({ keadaan: "aktif", terakhirTerkirim: new Date(), akurasi: Math.round(p.coords.accuracy), galat: null });
        } else if (res.status === 429) {
          terakhir = Date.now(); // tab lain baru saja mengirim; tunggu putaran berikutnya
        } else {
          const d = (await res.json().catch(() => ({}))) as { pesan?: string };
          ubah({ galat: d.pesan ?? "Lokasi gagal terkirim." });
        }
      } catch {
        ubah({ galat: "Koneksi terputus, lokasi belum terkirim." });
      } finally {
        mengirim = false;
      }
    }

    const idPantau = navigator.geolocation.watchPosition(
      (p) => {
        posisi = p;
        ubah({ keadaan: "aktif", akurasi: Math.round(p.coords.accuracy) });
        void kirim();
      },
      (err) => ubah({ keadaan: err.code === err.PERMISSION_DENIED ? "ditolak" : "gagal" }),
      { enableHighAccuracy: true, maximumAge: 15_000, timeout: 30_000 },
    );
    const timer = setInterval(() => void kirim(), 5_000);
    return () => {
      navigator.geolocation.clearWatch(idPantau);
      clearInterval(timer);
    };
  }, []);
  return null;
}

"use client";

import createGlobe, { type Globe } from "cobe";
import { useEffect, useRef } from "react";
import { PUSAT_MALANG } from "@/lib/validasi-laporan";

const [LAT_MALANG, LNG_MALANG] = PUSAT_MALANG;

// Sudut cobe yang menghadapkan Malang ke depan layar.
const PHI_MALANG = Math.PI - ((LNG_MALANG * Math.PI) / 180 - Math.PI / 2);
const THETA_MALANG = (LAT_MALANG * Math.PI) / 180;
const THETA_PUTAR = 0.25;
const KECEPATAN = 0.00018; // radian per milidetik, kira-kira satu putaran per 35 detik
const LAMA_FOKUS = 1300;

/**
 * Sudut putar dari jam halaman (performance.now), bukan dari hitungan per bingkai.
 * Semua bumi di halaman (latar gelap, latar terang, layar transisi) jadi selalu sejajar.
 */
export function phiPutar(kini: number) {
  return PHI_MALANG - 1.2 + kini * KECEPATAN;
}
export { THETA_PUTAR };

export function kurangiGerak() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function adaWebgl() {
  const c = document.createElement("canvas");
  return !!(c.getContext("webgl2") ?? c.getContext("webgl"));
}

const halus = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

type Props = {
  /** true: berhenti berputar, putar ke Malang, lalu membesar. */
  fokus?: boolean;
  /** Skala akhir saat fokus. */
  skalaFokus?: number;
  /** Skala awal, relatif terhadap sisi pendek wadah. */
  skala?: number;
  /** true: kanvas menutup seluruh wadah (sisi panjang), agar bumi yang membesar tidak terpotong. */
  penuh?: boolean;
  onFokusSelesai?: () => void;
  /** Dipanggil bila WebGL tidak tersedia, agar pemanggil bisa melewati bagian bumi. */
  onTidakDidukung?: () => void;
  className?: string;
};

/**
 * Bumi titik-titik berputar (cobe/WebGL). Hanya hiasan: aria-hidden.
 * Canvas dibuat sendiri, bukan oleh React, karena cobe membungkus canvas dengan div miliknya.
 */
export function Bumi({ fokus = false, skalaFokus = 2.8, skala = 1, penuh = false, onFokusSelesai, onTidakDidukung, className }: Props) {
  const wadah = useRef<HTMLDivElement>(null);
  const fokusRef = useRef(fokus);
  const selesaiRef = useRef(onFokusSelesai);
  const tidakRef = useRef(onTidakDidukung);

  useEffect(() => {
    fokusRef.current = fokus;
    selesaiRef.current = onFokusSelesai;
    tidakRef.current = onTidakDidukung;
  });

  useEffect(() => {
    const el = wadah.current;
    if (!el) return;
    // Wadah disembunyikan (misalnya hidden di layar HP): jangan membuat WebGL dan loop animasi.
    if (el.clientWidth === 0 || el.clientHeight === 0) return;
    if (!adaWebgl()) {
      // Tanpa WebGL: lingkaran gelap diam sebagai pengganti.
      const ganti = document.createElement("div");
      ganti.style.cssText =
        "position:absolute;top:50%;left:50%;height:80%;aspect-ratio:1;max-width:100%;transform:translate(-50%,-50%);border-radius:50%;border:1px solid #3A414D;background:radial-gradient(circle at 35% 30%,#2A303B,#14181F 70%)";
      el.append(ganti);
      tidakRef.current?.();
      return () => el.replaceChildren();
    }

    const canvas = document.createElement("canvas");
    canvas.style.cssText = "width:100%;height:100%;display:block";
    const bingkai = document.createElement("div");
    bingkai.style.cssText = "position:absolute;top:50%;left:50%;transform:translate(-50%,-50%)";
    bingkai.append(canvas);
    el.append(bingkai);

    const sisi = () =>
      Math.max(1, Math.floor((penuh ? Math.max : Math.min)(el.clientWidth, el.clientHeight)));
    // Skala dihitung relatif terhadap sisi pendek, walau kanvasnya memakai sisi panjang.
    const rasio = penuh ? Math.min(el.clientWidth, el.clientHeight) / sisi() : 1;
    const UKURAN_TITIK = 0.07;
    let ukuran = sisi();
    bingkai.style.width = bingkai.style.height = `${ukuran}px`;

    let phi = phiPutar(performance.now());
    let theta = THETA_PUTAR;
    let skalaKini = skala * rasio;
    const skalaAkhir = skalaFokus * rasio;
    const globe: Globe = createGlobe(canvas, {
      width: ukuran,
      height: ukuran,
      devicePixelRatio: Math.min(2, window.devicePixelRatio || 1),
      phi,
      theta,
      scale: skalaKini,
      dark: 1,
      diffuse: 1.6,
      mapSamples: 16000,
      mapBrightness: 9,
      baseColor: [0.45, 0.49, 0.56],
      markerColor: [1, 0.78, 0.17],
      glowColor: [0.28, 0.31, 0.38],
      markers: [{ location: PUSAT_MALANG, size: UKURAN_TITIK }],
    });

    const ro = new ResizeObserver(() => {
      const baru = sisi();
      if (baru === ukuran) return;
      ukuran = baru;
      bingkai.style.width = bingkai.style.height = `${ukuran}px`;
      globe.update({ width: ukuran, height: ukuran });
    });
    ro.observe(el);

    const diam = kurangiGerak();
    let raf = 0;
    let mulaiFokus: { t: number; phi: number; theta: number; skala: number; tujuan: number } | null = null;
    let sudahSelesai = false;

    function bingkaiBerikut(kini: number) {
      if (fokusRef.current) {
        if (!mulaiFokus) {
          // Jalur terpendek ke Malang, selalu searah putaran agar tidak berbalik arah.
          let tujuan = PHI_MALANG;
          while (tujuan < phi) tujuan += 2 * Math.PI;
          if (tujuan - phi > 1.6 * Math.PI) tujuan -= 2 * Math.PI;
          mulaiFokus = { t: kini, phi, theta, skala: skalaKini, tujuan };
        }
        const p = diam ? 1 : Math.min(1, (kini - mulaiFokus.t) / LAMA_FOKUS);
        const e = halus(p);
        phi = mulaiFokus.phi + (mulaiFokus.tujuan - mulaiFokus.phi) * e;
        theta = mulaiFokus.theta + (THETA_MALANG - mulaiFokus.theta) * e;
        skalaKini = mulaiFokus.skala + (skalaAkhir - mulaiFokus.skala) * halus(Math.max(0, p * 1.4 - 0.4));
        // Titik Malang tidak ikut membesar bersama bumi.
        const titik = Math.max(0.012, (UKURAN_TITIK * mulaiFokus.skala) / skalaKini);
        globe.update({ phi, theta, scale: skalaKini, markers: [{ location: PUSAT_MALANG, size: titik }] });
        if (p >= 1 && !sudahSelesai) {
          sudahSelesai = true;
          selesaiRef.current?.();
        }
        if (p < 1) raf = requestAnimationFrame(bingkaiBerikut);
        return;
      }
      phi = phiPutar(kini);
      globe.update({ phi });
      if (!diam) raf = requestAnimationFrame(bingkaiBerikut);
    }

    function jalan() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(bingkaiBerikut);
    }
    // Hemat baterai: berhenti saat tab tidak terlihat.
    function saatVisibilitas() {
      if (document.hidden) cancelAnimationFrame(raf);
      else jalan();
    }
    document.addEventListener("visibilitychange", saatVisibilitas);
    jalan();

    // Saat prop fokus berubah, loop yang mungkin sudah berhenti (mode diam) dijalankan lagi.
    const pantau = window.setInterval(() => {
      if (fokusRef.current && !mulaiFokus && !document.hidden) jalan();
    }, 100);

    return () => {
      window.clearInterval(pantau);
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", saatVisibilitas);
      ro.disconnect();
      globe.destroy();
      el.replaceChildren();
    };
    // skala dan skalaFokus hanya dibaca saat bumi dibuat.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div aria-hidden="true" className={className ?? "relative"}>
      <div ref={wadah} className="absolute inset-0" />
    </div>
  );
}

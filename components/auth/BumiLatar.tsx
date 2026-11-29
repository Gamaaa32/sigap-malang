"use client";

import createGlobe, { type COBEOptions, type Globe } from "cobe";
import { useEffect, useRef } from "react";
import { adaWebgl, kurangiGerak, phiPutar, THETA_PUTAR } from "@/components/auth/Bumi";
import { PUSAT_MALANG } from "@/lib/validasi-laporan";

/*
 * Bumi raksasa di belakang halaman masuk/daftar. Pusatnya dekat pojok kiri atas,
 * tepinya melengkung melewati panel gelap dan area form.
 *
 * Dua kanvas, satu per area, berputar dari jam yang sama sehingga tampak satu bumi:
 * - di panel gelap: titik putih;
 * - di area terang: titik biru. Cobe tidak bisa menggambar titik gelap di bola terang,
 *   jadi bumi digambar dengan warna kebalikan (titik oranye di bola gelap), lalu dibalik
 *   dengan CSS invert(1) dan dibaurkan ke latar dengan mix-blend-mode: multiply.
 */

// Warna kebalikan: 1 - #1E4FD8 (biru fokus) dan 1 - #FFC72C (kuning).
const KEBALIKAN_BIRU: [number, number, number] = [0.88, 0.69, 0.15];
const KEBALIKAN_KUNING: [number, number, number] = [0, 0.22, 0.83];

const DASAR: Omit<COBEOptions, "width" | "height" | "devicePixelRatio" | "phi"> = {
  theta: THETA_PUTAR,
  mapSamples: 24000,
  dark: 1,
  diffuse: 1.6,
  mapBrightness: 9,
  baseColor: [0.45, 0.49, 0.56],
  markerColor: [1, 0.78, 0.17],
  glowColor: [0.28, 0.31, 0.38],
  markers: [{ location: PUSAT_MALANG, size: 0.025 }],
};

const TERANG: Partial<COBEOptions> = {
  // Titik tidak boleh jenuh (>1) agar warnanya tetap biru setelah dibalik.
  mapBrightness: 1,
  diffuse: 0.4,
  baseColor: KEBALIKAN_BIRU,
  markerColor: KEBALIKAN_KUNING,
  glowColor: [0, 0, 0],
};

type Tata = { lebar: number; tinggi: number; skala: number; offset: [number, number] };

/**
 * Ukuran kanvas dan posisi bumi untuk satu area. Radius bola cobe = 0,4 × skala × tinggi kanvas.
 * Pusat bumi di batas panel dan form; bagian bawah bumi tepat di tepi bawah halaman.
 */
/** Radius bumi dalam px; dipakai juga untuk garis tepi di area terang. */
const radiusBumi = (W: number, H: number) => Math.min(0.62 * H, 0.45 * W);

function hitung(kiriArea: number, lebarArea: number, W: number, H: number, lebarPanel: number): Tata {
  const R = radiusBumi(W, H);
  const cx = lebarPanel - kiriArea;
  const cy = H - R;
  const skala = R / (0.4 * H);
  return {
    lebar: Math.max(1, Math.round(lebarArea)),
    tinggi: Math.max(1, Math.round(H)),
    skala,
    offset: [(2 * (cx - lebarArea / 2)) / skala, (2 * (cy - H / 2)) / skala],
  };
}

export function BumiLatar() {
  const akar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = akar.current;
    const panel = el?.parentElement?.querySelector<HTMLElement>("[data-panel-merek]");
    if (!el || !panel || !adaWebgl()) return;

    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const lapis = (terang: boolean) => {
      const wadah = document.createElement("div");
      wadah.style.cssText = `position:absolute;top:0;height:100%;${
        terang ? "filter:invert(1);mix-blend-mode:multiply;opacity:.45" : "opacity:.55"
      }`;
      const canvas = document.createElement("canvas");
      canvas.style.cssText = "width:100%;height:100%;display:block";
      wadah.append(canvas);
      el.append(wadah);
      return { wadah, canvas };
    };
    const gelap = lapis(false);
    const terang = lapis(true);

    // Garis tepi bumi di area terang, warnanya mengikuti cahaya tepi bumi di panel gelap.
    const bingkaiGaris = document.createElement("div");
    bingkaiGaris.style.cssText = "position:absolute;top:0;height:100%;overflow:hidden";
    const garis = document.createElement("div");
    garis.style.cssText =
      "position:absolute;border-radius:50%;border:1.5px solid rgba(138,147,163,.6);box-shadow:0 0 14px rgba(138,147,163,.28)";
    bingkaiGaris.append(garis);
    el.append(bingkaiGaris);

    let bumi: Globe[] = [];
    let raf = 0;
    const diam = kurangiGerak();

    function gambar(kini: number) {
      const phi = phiPutar(kini);
      for (const g of bumi) g.update({ phi });
      if (!diam) raf = requestAnimationFrame(gambar);
    }
    function jalan() {
      cancelAnimationFrame(raf);
      if (bumi.length && !document.hidden) raf = requestAnimationFrame(gambar);
    }

    function tata() {
      const W = el!.clientWidth;
      const H = el!.clientHeight;
      const kotak = panel!.getBoundingClientRect();
      // Hanya saat panel dan form berdampingan; di layar sempit panel berada di atas form.
      const berdampingan = kotak.height >= H - 2 && kotak.width < W - 200;
      if (!berdampingan) {
        cancelAnimationFrame(raf);
        bumi.forEach((g) => g.destroy());
        bumi = [];
        el!.style.display = "none";
        return;
      }
      el!.style.display = "";
      const lebarPanel = kotak.width;
      const tg = hitung(0, lebarPanel, W, H, lebarPanel);
      const tt = hitung(lebarPanel, W - lebarPanel, W, H, lebarPanel);
      gelap.wadah.style.left = "0px";
      gelap.wadah.style.width = `${tg.lebar}px`;
      terang.wadah.style.left = `${lebarPanel}px`;
      terang.wadah.style.width = `${tt.lebar}px`;
      const R = radiusBumi(W, H);
      bingkaiGaris.style.left = `${lebarPanel}px`;
      bingkaiGaris.style.width = `${tt.lebar}px`;
      // Pusat bumi di batas panel (x = 0 di bingkai ini), bagian bawah di tepi bawah halaman.
      Object.assign(garis.style, { left: `${-R}px`, top: `${H - 2 * R}px`, width: `${2 * R}px`, height: `${2 * R}px` });
      const phi = phiPutar(performance.now());
      if (!bumi.length) {
        bumi = [
          createGlobe(gelap.canvas, { ...DASAR, phi, devicePixelRatio: dpr, width: tg.lebar, height: tg.tinggi, scale: tg.skala, offset: tg.offset }),
          createGlobe(terang.canvas, { ...DASAR, ...TERANG, phi, devicePixelRatio: dpr, width: tt.lebar, height: tt.tinggi, scale: tt.skala, offset: tt.offset }),
        ];
      } else {
        bumi[0].update({ width: tg.lebar, height: tg.tinggi, scale: tg.skala, offset: tg.offset, phi });
        bumi[1].update({ width: tt.lebar, height: tt.tinggi, scale: tt.skala, offset: tt.offset, phi });
      }
      jalan();
    }

    const ro = new ResizeObserver(tata);
    ro.observe(el);
    ro.observe(panel);
    tata();

    // Hemat baterai: berhenti saat tab tidak terlihat.
    const saatVisibilitas = () => (document.hidden ? cancelAnimationFrame(raf) : jalan());
    document.addEventListener("visibilitychange", saatVisibilitas);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", saatVisibilitas);
      ro.disconnect();
      bumi.forEach((g) => g.destroy());
      el.replaceChildren();
    };
  }, []);

  return <div ref={akar} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] overflow-hidden" />;
}

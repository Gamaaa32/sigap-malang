"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { TITIK_DUNIA, TITIK_INDONESIA } from "@/lib/globe-titik";

/*
 * Globe titik berputar (canvas 2D, tanpa library).
 * Berhenti saat tab tidak aktif dan diam bila prefers-reduced-motion.
 */

const MALANG: [number, number] = [112.63, -7.98];
const RAD = Math.PI / 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const diIndonesia = (lon: number, lat: number) => lon >= 94 && lon <= 142 && lat >= -12 && lat <= 7;

export type OpsiGlobe = { tilt?: number; start?: number; speed?: number; scale?: number };
export type KendaliGlobe = {
  fokusMalang: (o?: { durasi?: number; zoom?: number; onSelesai?: () => void }) => void;
  lewati: () => void;
};

type Fokus = { mulai: number; durasi: number; l0: number; p0: number; zoom: number; onSelesai?: () => void };

function proyeksi(lon: number, lat: number, l0: number, p0: number) {
  const l = (lon - l0) * RAD;
  const p = lat * RAD;
  const q = p0 * RAD;
  const cosc = Math.sin(q) * Math.sin(p) + Math.cos(q) * Math.cos(p) * Math.cos(l);
  const x = Math.cos(p) * Math.sin(l);
  const y = Math.cos(q) * Math.sin(p) - Math.sin(q) * Math.cos(p) * Math.cos(l);
  return [x, y, cosc] as const;
}

export const Globe = forwardRef<KendaliGlobe, OpsiGlobe & { className?: string }>(function Globe(
  { tilt = -8, start = 60, speed = 7, scale = 0.96, className },
  ref,
) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const kendali = useRef<KendaliGlobe>({ fokusMalang: () => {}, lewati: () => {} });
  useImperativeHandle(ref, () => ({
    fokusMalang: (o) => kendali.current.fokusMalang(o),
    lewati: () => kendali.current.lewati(),
  }));

  useEffect(() => {
    const canvas = kanvas.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lon0 = diam ? MALANG[0] : start;
    let lat0 = diam ? MALANG[1] : tilt;
    let zoom = 1;
    let w = 0;
    let h = 0;
    let raf = 0;
    let terakhir = 0;
    let berputar = !diam;
    let fokus: Fokus | null = null;
    const t0 = performance.now();

    function lapis(arr: readonly number[], ukuran: number, alpha: number, cx: number, cy: number, R: number, idMul?: number) {
      for (let i = 0; i < arr.length; i += 2) {
        const a = idMul !== undefined && diIndonesia(arr[i], arr[i + 1]) ? alpha * idMul : alpha;
        if (a <= 0.01) continue;
        const [x, y, c] = proyeksi(arr[i], arr[i + 1], lon0, lat0);
        if (c <= 0) continue;
        const sx = cx + R * x;
        const sy = cy - R * y;
        if (sx < -4 || sy < -4 || sx > w + 4 || sy > h + 4) continue;
        ctx!.fillStyle = `rgba(31,31,31,${((0.12 + 0.5 * c) * a).toFixed(3)})`;
        ctx!.beginPath();
        ctx!.arc(sx, sy, ukuran * (0.55 + 0.45 * c), 0, Math.PI * 2);
        ctx!.fill();
      }
    }

    function gambar(kini: number) {
      ctx!.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const R = (Math.min(w, h) / 2) * scale * zoom;

      const g = ctx!.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      g.addColorStop(0, "rgba(255,255,255,.95)");
      g.addColorStop(1, "rgba(232,232,228,.9)");
      ctx!.beginPath();
      ctx!.arc(cx, cy, R, 0, Math.PI * 2);
      ctx!.fillStyle = g;
      ctx!.fill();
      ctx!.lineWidth = 1;
      ctx!.strokeStyle = "rgba(0,0,0,.07)";
      ctx!.stroke();

      // Saat zoom, titik dunia di Indonesia memudar dan diganti titik rapat.
      const dasar = Math.max(0.9, Math.min(2.6, R / 260));
      const campur = Math.max(0, Math.min(1, (zoom - 1.3) / 0.8));
      lapis(TITIK_DUNIA, dasar * (1 + (zoom - 1) * 0.25), 1, cx, cy, R, 1 - campur);
      if (campur > 0) lapis(TITIK_INDONESIA, Math.max(1, R * 0.35 * RAD * 0.42), campur, cx, cy, R);

      const [mx, my, mc] = proyeksi(MALANG[0], MALANG[1], lon0, lat0);
      if (mc > 0) {
        const sx = cx + R * mx;
        const sy = cy - R * my;
        const denyut = diam ? 0 : ((kini - t0) % 1800) / 1800;
        const mr = 5 + campur * 3;
        ctx!.beginPath();
        ctx!.arc(sx, sy, mr + denyut * (18 + campur * 14), 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(242,183,5,${(0.35 * (1 - denyut) * mc).toFixed(3)})`;
        ctx!.fill();
        ctx!.beginPath();
        ctx!.arc(sx, sy, mr, 0, Math.PI * 2);
        ctx!.fillStyle = "rgb(242,183,5)";
        ctx!.fill();
        ctx!.lineWidth = 2;
        ctx!.strokeStyle = "#fff";
        ctx!.stroke();
      }
    }

    function bingkai(kini: number) {
      const dt = Math.min(0.05, (kini - (terakhir || kini)) / 1000);
      terakhir = kini;
      if (fokus) {
        const t = Math.min(1, (kini - fokus.mulai) / fokus.durasi);
        const e = ease(t);
        const dl = ((MALANG[0] - fokus.l0 + 540) % 360) - 180; // jalur terpendek
        lon0 = fokus.l0 + dl * e;
        lat0 = fokus.p0 + (MALANG[1] - fokus.p0) * e;
        zoom = 1 + (fokus.zoom - 1) * ease(Math.max(0, (t - 0.35) / 0.65));
        if (t >= 1) {
          const cb = fokus.onSelesai;
          fokus = null;
          cb?.();
        }
      } else if (berputar) {
        lon0 = (lon0 + speed * dt) % 360;
      }
      gambar(kini);
      raf = requestAnimationFrame(bingkai);
    }

    const jalan = () => {
      if (!raf) {
        terakhir = 0;
        raf = requestAnimationFrame(bingkai);
      }
    };
    const henti = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    function ukur() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas!.getBoundingClientRect();
      w = r.width;
      h = r.height;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      gambar(performance.now());
    }

    kendali.current = {
      fokusMalang: ({ durasi = 3200, zoom: z = 3.2, onSelesai } = {}) => {
        berputar = false;
        if (diam) {
          lon0 = MALANG[0];
          lat0 = MALANG[1];
          zoom = z;
          gambar(performance.now());
          onSelesai?.();
          return;
        }
        fokus = { mulai: performance.now(), durasi, l0: lon0, p0: lat0, zoom: z, onSelesai };
      },
      lewati: () => {
        if (fokus) fokus.mulai = -1e9;
      },
    };

    const saatVisibilitas = () => (document.hidden ? henti() : jalan());
    document.addEventListener("visibilitychange", saatVisibilitas);
    const ro = new ResizeObserver(ukur);
    ro.observe(canvas);
    ukur();
    if (!diam) jalan();

    return () => {
      henti();
      ro.disconnect();
      document.removeEventListener("visibilitychange", saatVisibilitas);
    };
  }, [tilt, start, speed, scale]);

  return <canvas ref={kanvas} aria-hidden="true" className={`block size-full ${className ?? ""}`} />;
});

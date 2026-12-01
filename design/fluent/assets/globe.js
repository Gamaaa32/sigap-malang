/* SIGAP — globe titik berputar (canvas, tanpa library).
   Pemakaian:
     const g = SigapGlobe(canvasEl, { tilt: -8 });        // berputar pelan
     g.focusMalang({ duration: 3200, zoom: 3.2, onDone }); // putar & zoom ke Malang
   Menghormati prefers-reduced-motion dan berhenti saat tab tidak aktif. */
(function () {
  const MALANG = [112.63, -7.98];
  const rad = Math.PI / 180;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  window.SigapGlobe = function (canvas, opts = {}) {
    const o = Object.assign({
      tilt: -8,               // lintang pusat pandang
      start: 60,              // bujur awal
      speed: 7,               // derajat per detik
      dot: '31,31,31',        // warna titik (rgb)
      accent: '242,183,5',    // kuning SIGAP
      scale: .96,
    }, opts);
    const dots = window.SIGAP_GLOBE_DOTS || [];
    const ctx = canvas.getContext('2d');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lon0 = reduce ? MALANG[0] : o.start, lat0 = reduce ? MALANG[1] : o.tilt, zoom = 1;
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0, spinning = !reduce, focus = null, t0 = performance.now();

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }

    function project(lon, lat, l0, p0) {
      const l = (lon - l0) * rad, p = lat * rad, q = p0 * rad;
      const cosc = Math.sin(q) * Math.sin(p) + Math.cos(q) * Math.cos(p) * Math.cos(l);
      const x = Math.cos(p) * Math.sin(l);
      const y = Math.cos(q) * Math.sin(p) - Math.sin(q) * Math.cos(p) * Math.cos(l);
      return [x, y, cosc];
    }

    function draw(now) {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      const R = Math.min(w, h) / 2 * o.scale * zoom;

      // bola
      const g = ctx.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R);
      g.addColorStop(0, 'rgba(255,255,255,.95)');
      g.addColorStop(1, 'rgba(232,232,228,.9)');
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,.07)'; ctx.stroke();

      // titik daratan; saat zoom, wilayah Indonesia memakai titik rapat (crossfade)
      const base = Math.max(.9, Math.min(2.6, R / 260));
      const mix = Math.max(0, Math.min(1, (zoom - 1.3) / .8)); // 0 = titik dunia, 1 = titik rapat
      const inID = (lon, lat) => lon >= 94 && lon <= 142 && lat >= -12 && lat <= 7;
      function layer(arr, size, alphaMul, idMul) {
        for (let i = 0; i < arr.length; i += 2) {
          const a = idMul !== undefined && inID(arr[i], arr[i + 1]) ? alphaMul * idMul : alphaMul;
          if (a <= .01) continue;
          const [x, y, c] = project(arr[i], arr[i + 1], lon0, lat0);
          if (c <= 0) continue;
          const sx = cx + R * x, sy = cy - R * y;
          if (sx < -4 || sy < -4 || sx > w + 4 || sy > h + 4) continue;
          ctx.fillStyle = `rgba(${o.dot},${((.12 + .5 * c) * a).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(sx, sy, size * (.55 + .45 * c), 0, Math.PI * 2); ctx.fill();
        }
      }
      const dense = window.SIGAP_GLOBE_DOTS_ID || [];
      const worldSize = base * (1 + (zoom - 1) * .25);
      layer(dots, worldSize, 1, dense.length ? 1 - mix : 1);      // titik dunia, memudar di Indonesia
      if (mix > 0 && dense.length) layer(dense, Math.max(1, R * .35 * rad * .42), mix); // titik rapat muncul

      // penanda Malang
      const [mx, my, mc] = project(MALANG[0], MALANG[1], lon0, lat0);
      if (mc > 0) {
        const sx = cx + R * mx, sy = cy - R * my;
        const pulse = reduce ? 0 : ((now - t0) % 1800) / 1800;
        const mr = 5 + mix * 3;
        ctx.beginPath(); ctx.arc(sx, sy, mr + pulse * (18 + mix * 14), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${o.accent},${(.35 * (1 - pulse) * mc).toFixed(3)})`; ctx.fill();
        ctx.beginPath(); ctx.arc(sx, sy, mr, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${o.accent})`; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke();
      }
    }

    function frame(now) {
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      if (focus) {
        const t = Math.min(1, (now - focus.start) / focus.duration), e = ease(t);
        let dl = ((MALANG[0] - focus.l0 + 540) % 360) - 180; // jalur terpendek
        lon0 = focus.l0 + dl * e;
        lat0 = focus.p0 + (MALANG[1] - focus.p0) * e;
        zoom = 1 + (focus.zoom - 1) * ease(Math.max(0, (t - .35) / .65));
        if (t >= 1) { const cb = focus.onDone; focus = null; cb && cb(); }
      } else if (spinning) {
        lon0 = (lon0 + o.speed * dt) % 360;
      }
      draw(now);
      raf = requestAnimationFrame(frame);
    }

    function start() { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } }
    function stop() { cancelAnimationFrame(raf); raf = 0; }

    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    new ResizeObserver(resize).observe(canvas);
    resize(); start();

    return {
      focusMalang({ duration = 3200, zoom: z = 3.2, onDone } = {}) {
        spinning = false;
        if (reduce) { lon0 = MALANG[0]; lat0 = MALANG[1]; zoom = z; draw(performance.now()); onDone && onDone(); return; }
        focus = { start: performance.now(), duration, l0: lon0, p0: lat0, zoom: z, onDone };
      },
      skip() { if (focus) { focus.start = -1e9; } },
      reset() { focus = null; zoom = 1; lon0 = o.start; lat0 = o.tilt; spinning = !reduce; },
    };
  };
})();

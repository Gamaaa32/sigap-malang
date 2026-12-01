"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { dalamMalang, MAKS_KORBAN, PUSAT_MALANG } from "@/lib/validasi-laporan";
import { Ikon, Pesan, PesanDarurat } from "@/components/ui";

const PetaPilihLokasi = dynamic(() => import("@/components/peta/PetaPilihLokasi"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-redup">Memuat peta…</div>,
});

type Jenis = { id: number; nama: string };
type Lokasi = { lat: number; lng: number; akurasi: number | null; sumber: "perangkat" | "manual" };
type StatusLokasi = "meminta" | "ok" | "ditolak" | "gagal" | "tidak_didukung";
type Terkirim = { kode: string; waktu: string };

const PESAN_LOKASI: Record<Exclude<StatusLokasi, "ok">, string> = {
  meminta: "Meminta lokasi perangkat…",
  ditolak: "Izin lokasi ditolak. Tekan Ubah titik lalu geser penanda ke lokasi kejadian.",
  gagal: "Lokasi perangkat tidak bisa didapat. Tekan Ubah titik lalu geser penanda ke lokasi kejadian.",
  tidak_didukung: "Browser ini tidak mendukung lokasi. Tekan Ubah titik lalu geser penanda ke lokasi kejadian.",
};

function jamSekarang(d: Date) {
  return new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(d);
}

export function FormLapor({ jenis }: { jenis: Jenis[] }) {
  const [lokasi, setLokasi] = useState<Lokasi | null>(null);
  const [statusLokasi, setStatusLokasi] = useState<StatusLokasi>("meminta");
  const [ubahTitik, setUbahTitik] = useState(false);
  const [kunciPusat, setKunciPusat] = useState(0);
  const [jenisId, setJenisId] = useState<number | "tidak_yakin" | null>(null);
  const [korban, setKorban] = useState(0);
  const [deskripsi, setDeskripsi] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [terkirim, setTerkirim] = useState<Terkirim | null>(null);

  const mintaLokasi = useCallback(() => {
    if (!("geolocation" in navigator)) {
      setStatusLokasi("tidak_didukung");
      return;
    }
    setStatusLokasi("meminta");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLokasi({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          akurasi: Math.round(pos.coords.accuracy),
          sumber: "perangkat",
        });
        setKunciPusat((k) => k + 1);
        setStatusLokasi("ok");
      },
      (err) => setStatusLokasi(err.code === err.PERMISSION_DENIED ? "ditolak" : "gagal"),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  }, []);

  useEffect(() => {
    // Lokasi diminta setelah halaman lapor dibuka; browser menampilkan dialog izin.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    mintaLokasi();
  }, [mintaLokasi]);

  const posisi: [number, number] = lokasi ? [lokasi.lat, lokasi.lng] : PUSAT_MALANG;
  const diLuarMalang = lokasi !== null && !dalamMalang(lokasi.lat, lokasi.lng);

  function ubahPosisi(lat: number, lng: number) {
    setLokasi({ lat, lng, akurasi: null, sumber: "manual" });
  }

  async function kirim(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setGalat(null);
    if (!lokasi) {
      setGalat("Tentukan lokasi kejadian dulu: izinkan lokasi atau tekan Ubah titik.");
      return;
    }
    if (diLuarMalang) {
      setGalat("Lokasi berada di luar Kota Malang. SIGAP hanya melayani wilayah Kota Malang.");
      return;
    }
    if (jenisId === null) {
      setGalat("Pilih apa yang terjadi. Pilih Tidak yakin jika ragu.");
      return;
    }
    if (deskripsi.trim().length < 10) {
      setGalat("Keterangan minimal 10 karakter, ceritakan singkat apa yang terjadi.");
      return;
    }
    setSibuk(true);
    try {
      const res = await fetch("/api/laporan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: Number(lokasi.lat.toFixed(6)),
          lng: Number(lokasi.lng.toFixed(6)),
          jenis_kejadian_id: jenisId === "tidak_yakin" ? null : jenisId,
          perkiraan_korban: korban,
          deskripsi: deskripsi.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { pesan?: string; kode?: string; waktu_masuk?: string };
      if (!res.ok || !data.kode) throw new Error(data.pesan ?? "Laporan gagal dikirim. Coba lagi.");
      setTerkirim({ kode: data.kode, waktu: jamSekarang(new Date(data.waktu_masuk ?? Date.now())) });
      window.scrollTo({ top: 0 });
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Laporan gagal dikirim. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  function laporanBaru() {
    setTerkirim(null);
    setJenisId(null);
    setKorban(0);
    setDeskripsi("");
    setGalat(null);
  }

  if (terkirim) return <LaporanTerkirim {...terkirim} onBaru={laporanBaru} />;

  const pilihanJenis = [
    ...jenis.map((j) => ({ nilai: j.id as number | "tidak_yakin", label: j.nama })),
    { nilai: "tidak_yakin" as const, label: "Tidak yakin" },
  ];

  return (
    <main>
      <div className="flex flex-col gap-2 pt-5 pb-4 sm:pt-7 sm:pb-5">
        <h1 className="t-display">Laporkan kecelakaan</h1>
        <p className="text-redup">Isi seperlunya. Operator akan menghubungimu bila butuh detail.</p>
      </div>

      <div className="flex flex-col gap-4">
        <PesanDarurat />

        <form className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" onSubmit={kirim} noValidate>
          <section aria-labelledby="judul-lokasi" className="kartu flex flex-col gap-4 px-5 py-4 lg:sticky lg:top-16">
            <div className="flex items-center justify-between gap-3">
              <h2 id="judul-lokasi" className="t-section">
                Lokasi kejadian
              </h2>
              <button
                type="button"
                onClick={() => {
                  if (!lokasi) setLokasi({ lat: PUSAT_MALANG[0], lng: PUSAT_MALANG[1], akurasi: null, sumber: "manual" });
                  setUbahTitik((v) => !v);
                }}
                aria-pressed={ubahTitik}
                className="btn btn-44"
              >
                <Ikon nama={ubahTitik ? "centang" : "pin"} ukuran={16} />
                {ubahTitik ? "Selesai" : "Ubah titik"}
              </button>
            </div>
            <div className={`relative overflow-hidden rounded-lg bg-[#eef0ec] ${ubahTitik ? "h-[340px]" : "h-[200px] sm:h-[340px]"}`}>
              <PetaPilihLokasi posisi={posisi} bisaDiubah={ubahTitik} onUbah={ubahPosisi} kunciPusat={kunciPusat} />
            </div>
            <div aria-live="polite" className="flex flex-col gap-0.5">
              {lokasi ? (
                <>
                  <span className="font-mono text-[13px] font-semibold">
                    {lokasi.lat.toFixed(5)}, {lokasi.lng.toFixed(5)}
                  </span>
                  <span className={`text-xs ${diLuarMalang ? "font-semibold text-berat" : "text-redup"}`}>
                    {diLuarMalang
                      ? "Di luar Kota Malang. Geser penanda ke lokasi kejadian."
                      : lokasi.sumber === "perangkat"
                        ? `Dari lokasi perangkat${lokasi.akurasi ? `, akurasi sekitar ${lokasi.akurasi} m` : ""}`
                        : "Titik dipilih manual di peta"}
                  </span>
                </>
              ) : statusLokasi === "meminta" ? (
                <span className="text-xs text-redup">{PESAN_LOKASI.meminta}</span>
              ) : null}
              {ubahTitik && <span className="text-xs text-redup">Geser penanda atau ketuk peta di lokasi kejadian.</span>}
            </div>
            {!lokasi && statusLokasi !== "meminta" && statusLokasi !== "ok" && (
              <Pesan jenis="peringatan">
                {PESAN_LOKASI[statusLokasi]}{" "}
                {statusLokasi !== "tidak_didukung" && (
                  <button type="button" onClick={mintaLokasi} className="text-kuning-teks underline-offset-2 hover:underline">
                    Coba ambil lokasi lagi
                  </button>
                )}
              </Pesan>
            )}
          </section>

          <section className="kartu flex flex-col gap-4 px-5 py-4">
            <fieldset className="grid gap-2">
              <legend className="label mb-2">
                Apa yang terjadi?<span className="wajib">*</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {pilihanJenis.map((j) => (
                  <label
                    key={String(j.nilai)}
                    className="chip inline-flex min-h-11 items-center has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-1 has-[:focus-visible]:outline-fokus"
                  >
                    <input
                      type="radio"
                      name="jenis"
                      className="sr-only"
                      checked={jenisId === j.nilai}
                      onChange={() => setJenisId(j.nilai)}
                    />
                    {j.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex items-center justify-between gap-3 border-y border-garis-lembut py-3">
              <div>
                <div id="judul-korban" className="label">
                  Perkiraan jumlah korban
                </div>
                <div className="hint">Isi 0 jika tidak ada yang terluka</div>
              </div>
              <div className="inline-flex flex-none items-center rounded border border-garis bg-permukaan">
                <button
                  type="button"
                  onClick={() => setKorban((k) => Math.max(0, k - 1))}
                  disabled={korban === 0}
                  aria-label="Kurangi jumlah korban"
                  className="size-11 text-lg text-teks-2 disabled:text-garis"
                >
                  −
                </button>
                <output
                  aria-live="polite"
                  aria-labelledby="judul-korban"
                  className="min-w-10 border-x border-garis-lembut text-center leading-[44px] font-semibold tabular-nums"
                >
                  {korban}
                </output>
                <button
                  type="button"
                  onClick={() => setKorban((k) => Math.min(MAKS_KORBAN, k + 1))}
                  disabled={korban === MAKS_KORBAN}
                  aria-label="Tambah jumlah korban"
                  className="size-11 text-lg text-teks-2 disabled:text-garis"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid gap-1">
              <label htmlFor="keterangan" className="label">
                Keterangan singkat<span className="wajib">*</span>
              </label>
              <textarea
                id="keterangan"
                rows={3}
                maxLength={500}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Contoh: motor dan mobil bertabrakan di depan kampus, satu orang belum sadar."
                className="input"
              />
              <span className="hint text-right">{deskripsi.length}/500</span>
            </div>

            {galat && (
              <Pesan jenis="bahaya" role="alert">
                {galat}
              </Pesan>
            )}

            <button type="submit" disabled={sibuk} aria-busy={sibuk} className="btn btn-primer btn-lg btn-44 w-full">
              {sibuk ? "Mengirim…" : "Kirim laporan"}
            </button>
            <p className="hint">Dengan mengirim, kamu menyatakan laporan ini benar. Laporan palsu akan ditolak operator.</p>
          </section>
        </form>
      </div>
    </main>
  );
}

function LaporanTerkirim({ kode, waktu, onBaru }: Terkirim & { onBaru: () => void }) {
  const langkah = [
    { label: "Laporan diterima", catatan: `Hari ini ${waktu}`, st: "selesai" },
    { label: "Diverifikasi operator", catatan: "Operator sedang memeriksa laporanmu", st: "sekarang" },
    { label: "Unit dikirim", catatan: "Ambulans dan polisi terdekat", st: "nanti" },
    { label: "Penanganan selesai", catatan: "Status ditutup operator", st: "nanti" },
  ] as const;
  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-4 pt-5 sm:pt-7">
      <h1 className="t-display">Laporan terkirim</h1>
      <Pesan jenis="sukses" role="status">
        Nomor laporan <span className="font-mono font-semibold">{kode}</span>. Operator sedang memeriksanya.
      </Pesan>
      <section className="kartu px-5 py-4">
        <h2 className="t-section mb-3">Status laporan</h2>
        <ol aria-label="Status laporan" className="grid grid-cols-4 gap-1">
          {langkah.map((l) => (
            <li key={l.label} className="grid content-start gap-1.5 text-xs">
              <span aria-hidden="true" className={`h-1 rounded-sm ${l.st === "nanti" ? "bg-permukaan-3" : "bg-kuning"}`} />
              <span className={l.st === "nanti" ? "text-redup" : "font-semibold"}>
                {l.label}
                <span className="sr-only">
                  {l.st === "selesai" ? " (sudah)" : l.st === "sekarang" ? " (sedang berlangsung)" : " (belum)"}
                </span>
              </span>
              <span className="text-redup">{l.catatan}</span>
            </li>
          ))}
        </ol>
      </section>
      <p className="text-redup">Jika kondisi korban memburuk, telepon 112. Laporan yang sama dari warga lain akan digabung oleh operator.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onBaru} className="btn btn-44">
          Buat laporan lain
        </button>
        <Link href="/laporanku" className="btn btn-primer btn-44">
          Pantau di Laporanku
        </Link>
      </div>
    </main>
  );
}

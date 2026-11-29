"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { dalamMalang, MAKS_KORBAN, PUSAT_MALANG } from "@/lib/validasi-laporan";

const PetaPilihLokasi = dynamic(() => import("@/components/peta/PetaPilihLokasi"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-redup">Memuat peta…</div>,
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

  const kelasChip =
    "inline-flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] px-3.5 text-sm font-bold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fokus";

  return (
    <main className="flex flex-col gap-5 px-4 py-5 lg:px-6 lg:py-7">
      <h1 className="font-judul text-[34px] leading-none font-black uppercase [font-stretch:78%]">Laporkan kecelakaan</h1>

      {/* Di layar lebar: peta di kolom kiri (menempel saat digulir), isian di kolom kanan. */}
      <form
        className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start lg:gap-x-8 lg:*:col-start-2"
        onSubmit={kirim}
        noValidate
      >
        <section
          aria-labelledby="judul-lokasi"
          className="flex flex-col gap-2 lg:sticky lg:top-4 lg:col-start-1! lg:row-span-6 lg:row-start-1"
        >
          <h2 id="judul-lokasi" className="text-[15px] font-extrabold">
            Lokasi kejadian
          </h2>
          <div
            className={`relative overflow-hidden rounded-[14px] border border-[#D7D4CB] bg-[#ECEAE3] ${
              ubahTitik ? "h-[320px] lg:h-[min(520px,60vh)]" : "h-[150px] lg:h-[min(520px,60vh)]"
            }`}
          >
            <PetaPilihLokasi posisi={posisi} bisaDiubah={ubahTitik} onUbah={ubahPosisi} kunciPusat={kunciPusat} />
          </div>
          <div className="flex items-center gap-2.5">
            <span className="flex flex-1 flex-col leading-snug" aria-live="polite">
              {lokasi ? (
                <>
                  <strong className="font-mono text-[15px]">
                    {lokasi.lat.toFixed(5)}, {lokasi.lng.toFixed(5)}
                  </strong>
                  <span className={`text-[13px] ${diLuarMalang ? "font-bold text-berat" : "text-redup"}`}>
                    {diLuarMalang
                      ? "Di luar Kota Malang. Geser penanda ke lokasi kejadian."
                      : lokasi.sumber === "perangkat"
                        ? `Dari lokasi perangkat (izin browser)${lokasi.akurasi ? ` · akurasi sekitar ${lokasi.akurasi} m` : ""}`
                        : "Titik dipilih manual di peta"}
                  </span>
                </>
              ) : (
                <span className="text-[13px] text-redup">{PESAN_LOKASI[statusLokasi as Exclude<StatusLokasi, "ok">]}</span>
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                if (!lokasi) setLokasi({ lat: PUSAT_MALANG[0], lng: PUSAT_MALANG[1], akurasi: null, sumber: "manual" });
                setUbahTitik((v) => !v);
              }}
              aria-pressed={ubahTitik}
              className="min-h-11 flex-none rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3.5 text-sm font-bold text-ink hover:border-ink"
            >
              {ubahTitik ? "Selesai" : "Ubah titik"}
            </button>
          </div>
          {ubahTitik && <p className="text-[13px] text-redup">Geser penanda atau ketuk peta di lokasi kejadian.</p>}
          {(statusLokasi === "ditolak" || statusLokasi === "gagal") && (
            <button
              type="button"
              onClick={mintaLokasi}
              className="min-h-11 self-start text-sm font-semibold text-fokus underline underline-offset-2"
            >
              Coba ambil lokasi perangkat lagi
            </button>
          )}
        </section>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-[15px] font-extrabold">Apa yang terjadi?</legend>
          <div className="flex flex-wrap gap-2">
            {[...jenis.map((j) => ({ nilai: j.id as number | "tidak_yakin", label: j.nama })), { nilai: "tidak_yakin" as const, label: "Tidak yakin" }].map(
              (j) => {
                const dipilih = jenisId === j.nilai;
                return (
                  <label key={String(j.nilai)}>
                    <input
                      type="radio"
                      name="jenis"
                      className="peer sr-only"
                      checked={dipilih}
                      onChange={() => setJenisId(j.nilai)}
                    />
                    <span
                      className={`${kelasChip} ${
                        dipilih ? "border-ink bg-ink text-kuning" : "border-garis bg-permukaan text-ink hover:border-ink"
                      }`}
                    >
                      {j.label}
                    </span>
                  </label>
                );
              },
            )}
          </div>
        </fieldset>

        <section
          aria-labelledby="judul-korban"
          className="flex items-center justify-between gap-3 rounded-[14px] bg-permukaan p-3.5"
        >
          <span className="flex flex-col leading-snug">
            <strong id="judul-korban" className="text-[15px]">
              Perkiraan jumlah korban
            </strong>
            <span className="text-[13px] text-redup">Isi 0 jika tidak ada yang terluka</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setKorban((k) => Math.max(0, k - 1))}
              disabled={korban === 0}
              aria-label="Kurangi jumlah korban"
              className="size-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan text-[22px] font-bold text-ink disabled:opacity-50"
            >
              −
            </button>
            <output aria-live="polite" aria-labelledby="judul-korban" className="w-10 text-center font-judul text-[26px] font-extrabold [font-stretch:85%]">
              {korban}
            </output>
            <button
              type="button"
              onClick={() => setKorban((k) => Math.min(MAKS_KORBAN, k + 1))}
              disabled={korban === MAKS_KORBAN}
              aria-label="Tambah jumlah korban"
              className="size-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan text-[22px] font-bold text-ink disabled:opacity-50"
            >
              +
            </button>
          </div>
        </section>

        <label className="flex flex-col gap-2 text-[15px] font-extrabold">
          Keterangan singkat
          <textarea
            rows={3}
            maxLength={500}
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder="Contoh: Motor dan mobil bertabrakan di depan kampus, satu orang belum sadar."
            className="resize-y rounded-xl border-[1.5px] border-garis bg-permukaan px-3.5 py-3 text-base leading-[1.45] font-normal text-ink placeholder:text-redup"
          />
          <span className="text-right text-[13px] font-normal text-redup">{deskripsi.length}/500</span>
        </label>

        {galat && (
          <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3.5 py-3 text-sm text-[#7A271A]">
            {galat}
          </p>
        )}

        <button
          type="submit"
          disabled={sibuk}
          aria-busy={sibuk}
          className="min-h-14 rounded-[14px] bg-ink font-judul text-[19px] font-extrabold tracking-[0.03em] text-kuning uppercase [font-stretch:85%] hover:bg-[#2A303B] disabled:opacity-60"
        >
          {sibuk ? "Mengirim…" : "Kirim laporan"}
        </button>
      </form>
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
    <main className="flex w-full flex-col gap-[18px] px-4 py-5 lg:mx-auto lg:max-w-[640px]">
      <div role="status" className="flex flex-col gap-1.5 rounded-2xl bg-tersedia-latar p-[18px] text-[#054F31]">
        <strong className="font-judul text-[26px] leading-[1.05] uppercase [font-stretch:80%]">Laporan terkirim</strong>
        <span className="text-[15px]">
          Nomor laporan <span className="font-mono font-bold">{kode}</span>. Operator sedang memeriksanya.
        </span>
      </div>
      <ol aria-label="Status laporan" className="flex flex-col rounded-2xl bg-permukaan p-[18px]">
        {langkah.map((l, i) => (
          <li key={l.label} className="flex gap-3.5">
            <span className="flex flex-col items-center">
              <span
                aria-hidden="true"
                className={`flex size-[26px] items-center justify-center rounded-full text-[13px] font-extrabold ${
                  l.st === "selesai"
                    ? "bg-tersedia text-permukaan"
                    : l.st === "sekarang"
                      ? "animate-pulse bg-sedang-titik text-permukaan"
                      : "bg-[#E7E5DD] text-redup"
                }`}
              >
                {l.st === "selesai" ? "✓" : i + 1}
              </span>
              {i < langkah.length - 1 && (
                <span aria-hidden="true" className={`min-h-[22px] w-0.5 flex-1 ${l.st === "selesai" ? "bg-tersedia" : "bg-[#E7E5DD]"}`} />
              )}
            </span>
            <span className="flex flex-col pb-3.5 leading-tight">
              <strong className={`text-[15px] ${l.st === "nanti" ? "text-redup" : "text-ink"}`}>
                {l.label}
                <span className="sr-only">
                  {l.st === "selesai" ? " (sudah)" : l.st === "sekarang" ? " (sedang berlangsung)" : " (belum)"}
                </span>
              </strong>
              <span className="text-[13px] text-redup">{l.catatan}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-redup">
        Jika kondisi korban memburuk, telepon 112. Laporan yang sama dari warga lain akan digabung oleh operator.
      </p>
      <div className="flex flex-col gap-2.5">
        <Link
          href="/laporanku"
          className="flex min-h-[52px] items-center justify-center rounded-[14px] bg-ink font-bold text-kuning no-underline"
        >
          Pantau di Laporanku
        </Link>
        <button
          type="button"
          onClick={onBaru}
          className="min-h-[52px] rounded-[14px] border-[1.5px] border-garis bg-permukaan text-base font-bold text-ink hover:border-ink"
        >
          Buat laporan lain
        </button>
      </div>
    </main>
  );
}

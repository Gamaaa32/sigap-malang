"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { kirimJson, umur } from "@/components/admin/kirim";
import { CHIP_ROLE, Galat, kelasInputAdmin } from "@/components/admin/TabMaster";
import type { Instansi, Unit } from "@/lib/queries/master";

const STATUS = {
  tersedia: { label: "Tersedia", titik: "bg-tersedia", teks: "text-tersedia" },
  bertugas: { label: "Bertugas", titik: "bg-sedang-titik", teks: "text-sedang" },
  nonaktif: { label: "Nonaktif", titik: "bg-nonaktif", teks: "text-redup" },
} as const;

function BarisUnit({ unit, sekarang }: { unit: Unit; sekarang: number }) {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const st = STATUS[unit.status];

  async function ubah() {
    setSibuk(true);
    setGalat(null);
    try {
      await kirimJson(`/api/admin/unit/${unit.id}`, "PATCH", { aktif: unit.status === "nonaktif" });
      router.refresh();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <tr className="border-b border-garis-lembut align-top last:border-0">
      <td className="py-2.5 pr-3 font-mono font-bold">{unit.kode_unit}</td>
      <td className="py-2.5 pr-3">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase ${CHIP_ROLE[unit.jenis]}`}>{unit.jenis}</span>
      </td>
      <td className="py-2.5 pr-3">{unit.instansi}</td>
      <td className="py-2.5 pr-3 font-mono text-[13px] whitespace-nowrap">{unit.plat_nomor}</td>
      <td className="py-2.5 pr-3">
        <span className={`inline-flex items-center gap-1.5 text-[13px] font-bold ${st.teks}`}>
          <span aria-hidden="true" className={`size-2.5 rounded-full ${st.titik}`} />
          {st.label}
        </span>
      </td>
      <td className="py-2.5 pr-3 text-[13px] whitespace-nowrap">
        {unit.lat !== null && unit.lng !== null ? (
          <>
            <span className="font-mono">
              {unit.lat.toFixed(4)}, {unit.lng.toFixed(4)}
            </span>
            {unit.lokasi_diperbarui_at && <span className="block text-redup">{umur(unit.lokasi_diperbarui_at, sekarang)} lalu</span>}
          </>
        ) : (
          <span className="text-redup">Belum pernah terkirim</span>
        )}
      </td>
      <td className="py-2.5 pr-3">{unit.petugas ?? <span className="text-redup">Belum ada</span>}</td>
      <td className="py-1 text-right">
        {unit.status === "bertugas" ? (
          <span className="inline-flex min-h-11 items-center text-[13px] text-redup">Sedang bertugas</span>
        ) : (
          <button
            type="button"
            onClick={ubah}
            disabled={sibuk}
            aria-label={`${unit.status === "nonaktif" ? "Aktifkan" : "Nonaktifkan"} unit ${unit.kode_unit}`}
            className={`min-h-11 rounded-lg px-2.5 text-[13px] font-bold hover:underline disabled:opacity-60 ${
              unit.status === "nonaktif" ? "text-tersedia" : "text-berat"
            }`}
          >
            {sibuk ? "Menyimpan…" : unit.status === "nonaktif" ? "Aktifkan" : "Nonaktifkan"}
          </button>
        )}
        {galat && (
          <span role="alert" className="block text-[13px] text-berat">
            {galat}
          </span>
        )}
      </td>
    </tr>
  );
}

function FormUnit({ instansi, onSelesai }: { instansi: Instansi[]; onSelesai: (kode: string | null) => void }) {
  const [kode, setKode] = useState("");
  const [jenis, setJenis] = useState<"ambulans" | "polisi">("ambulans");
  const [instansiId, setInstansiId] = useState<number | "">("");
  const [plat, setPlat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const pilihan = instansi.filter((i) => i.jenis === (jenis === "ambulans" ? "medis" : "polisi"));

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setGalat(null);
    if (instansiId === "") return setGalat("Pilih instansi.");
    setSibuk(true);
    try {
      const r = await kirimJson<{ kode_unit: string }>("/api/admin/unit", "POST", {
        kode_unit: kode,
        jenis,
        instansi_id: instansiId,
        plat_nomor: plat,
      });
      onSelesai(r.kode_unit);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Unit gagal ditambah.");
      setSibuk(false);
    }
  }

  return (
    <form onSubmit={simpan} noValidate className="flex flex-col gap-3 rounded-xl border-[1.5px] border-garis-lembut p-3.5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Kode unit
          <input type="text" autoComplete="off" maxLength={20} placeholder="AMB-PSC-03" value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} className={kelasInputAdmin} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Jenis
          <select
            value={jenis}
            onChange={(e) => {
              setJenis(e.target.value as "ambulans" | "polisi");
              setInstansiId("");
            }}
            className={kelasInputAdmin}
          >
            <option value="ambulans">Ambulans</option>
            <option value="polisi">Polisi</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Instansi
          <select value={instansiId} onChange={(e) => setInstansiId(e.target.value ? Number(e.target.value) : "")} className={kelasInputAdmin}>
            <option value="">Pilih instansi</option>
            {pilihan.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nama}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Plat nomor
          <input type="text" autoComplete="off" maxLength={12} placeholder="N 1234 AB" value={plat} onChange={(e) => setPlat(e.target.value.toUpperCase())} className={kelasInputAdmin} />
        </label>
      </div>
      <p className="text-[13px] text-redup">
        Unit baru muncul di saran penugasan setelah punya petugas dan mengirim lokasi pertama dari halaman petugas.
      </p>
      <Galat pesan={galat} />
      <div className="flex gap-2">
        <button type="submit" disabled={sibuk} className="min-h-11 rounded-[10px] bg-ink px-5 font-bold text-kuning disabled:opacity-60">
          {sibuk ? "Menyimpan…" : "Simpan unit"}
        </button>
        <button type="button" onClick={() => onSelesai(null)} className="min-h-11 rounded-[10px] border-[1.5px] border-garis px-5 font-bold">
          Batal
        </button>
      </div>
    </form>
  );
}

export function KelolaUnit({ unit, instansi, waktuServer }: { unit: Unit[]; instansi: Instansi[]; waktuServer: number }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  return (
    <section aria-labelledby="daftar-unit" className="flex min-w-0 flex-col gap-3 rounded-[18px] bg-permukaan p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="daftar-unit" className="font-judul text-xl font-extrabold uppercase [font-stretch:85%]">
          Unit
        </h2>
        {!buka && (
          <button
            type="button"
            onClick={() => {
              setInfo(null);
              setBuka(true);
            }}
            className="min-h-11 rounded-[10px] bg-ink px-4 font-bold text-kuning"
          >
            Tambah unit
          </button>
        )}
      </div>
      {buka && (
        <FormUnit
          instansi={instansi}
          onSelesai={(kode) => {
            setBuka(false);
            if (kode) {
              setInfo(`Unit ${kode} ditambahkan.`);
              router.refresh();
            }
          }}
        />
      )}
      {info && (
        <p role="status" className="rounded-[10px] bg-tersedia-latar px-3 py-2.5 text-sm text-tersedia">
          {info}
        </p>
      )}
      <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel unit, geser ke samping">
        <table className="w-full min-w-[960px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-garis-lembut text-xs tracking-[0.06em] text-redup">
              {["KODE", "JENIS", "INSTANSI", "PLAT", "STATUS", "LOKASI TERAKHIR", "PETUGAS"].map((k) => (
                <th key={k} scope="col" className="py-2 pr-3 font-extrabold">
                  {k}
                </th>
              ))}
              <th scope="col" className="py-2">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {unit.map((u) => (
              <BarisUnit key={u.id} unit={u} sekarang={waktuServer} />
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[13px] text-redup">
        Status bertugas dan tersedia diubah otomatis oleh trigger penugasan. Admin hanya mengubah unit menjadi nonaktif,
        misalnya saat servis.
      </p>
    </section>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { kirimJson, umur } from "@/components/admin/kirim";
import { CHIP_ROLE, Galat, kelasInputAdmin } from "@/components/admin/TabMaster";
import { LABEL_ROLE } from "@/lib/peran";
import { Ikon } from "@/components/ui";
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
    <tr>
      <td className="pl-5! font-mono font-semibold whitespace-nowrap">{unit.kode_unit}</td>
      <td>
        <span className={`badge ${CHIP_ROLE[unit.jenis]}`}>{LABEL_ROLE[unit.jenis]}</span>
      </td>
      <td>{unit.instansi}</td>
      <td className="font-mono text-[13px] whitespace-nowrap">{unit.plat_nomor}</td>
      <td>
        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${st.teks}`}>
          <span aria-hidden="true" className={`size-2 rounded-full ${st.titik}`} />
          {st.label}
        </span>
      </td>
      <td className="text-[13px] whitespace-nowrap">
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
      <td>{unit.petugas ?? <span className="text-redup">Belum ada</span>}</td>
      <td className="pr-3! text-right whitespace-nowrap">
        {unit.status === "bertugas" ? (
          <span className="inline-flex min-h-11 items-center text-xs text-redup">Sedang bertugas</span>
        ) : (
          <button
            type="button"
            onClick={ubah}
            disabled={sibuk}
            aria-label={`${unit.status === "nonaktif" ? "Aktifkan" : "Nonaktifkan"} unit ${unit.kode_unit}`}
            className={`btn btn-44 px-2 ${unit.status === "nonaktif" ? "btn-halus font-normal text-tersedia" : "btn-bahaya"}`}
          >
            {sibuk ? "Menyimpan…" : unit.status === "nonaktif" ? "Aktifkan" : "Nonaktifkan"}
          </button>
        )}
        {galat && (
          <span role="alert" className="block text-xs text-berat">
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
    <form onSubmit={simpan} noValidate className="flex flex-col gap-3 rounded-md border border-garis-lembut bg-permukaan-2 p-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="label flex flex-col gap-1">
          Kode unit
          <input type="text" autoComplete="off" maxLength={20} placeholder="AMB-PSC-03" value={kode} onChange={(e) => setKode(e.target.value.toUpperCase())} className={kelasInputAdmin} />
        </label>
        <label className="label flex flex-col gap-1">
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
        <label className="label flex flex-col gap-1">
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
        <label className="label flex flex-col gap-1">
          Plat nomor
          <input type="text" autoComplete="off" maxLength={12} placeholder="N 1234 AB" value={plat} onChange={(e) => setPlat(e.target.value.toUpperCase())} className={kelasInputAdmin} />
        </label>
      </div>
      <p className="text-xs text-redup">
        Unit baru muncul di saran penugasan setelah punya petugas dan mengirim lokasi pertama dari halaman petugas.
      </p>
      <Galat pesan={galat} />
      <div className="flex gap-2">
        <button type="submit" disabled={sibuk} className="btn btn-primer btn-44">
          {sibuk ? "Menyimpan…" : "Simpan unit"}
        </button>
        <button type="button" onClick={() => onSelesai(null)} className="btn btn-44">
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
    <section aria-labelledby="daftar-unit" className="kartu flex min-w-0 flex-col">
      <div className="kartu-kepala flex-wrap">
        <h2 id="daftar-unit" className="t-section">
          Unit <span className="badge ml-1 tabular-nums">{unit.length}</span>
        </h2>
        {!buka && (
          <button
            type="button"
            onClick={() => {
              setInfo(null);
              setBuka(true);
            }}
            className="btn btn-primer btn-44"
          >
            <Ikon nama="tambah" ukuran={16} />
            Tambah unit
          </button>
        )}
      </div>
      {buka && (
        <div className="px-5 pt-4">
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
        </div>
      )}
      {info && (
        <p role="status" className="pesan pesan-sukses mx-5 mt-4">
          {info}
        </p>
      )}
      <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel unit, geser ke samping">
        <table className="tabel min-w-[960px]">
          <thead>
            <tr>
              {["Kode", "Jenis", "Instansi", "Plat", "Status", "Lokasi terakhir", "Petugas"].map((k, i) => (
                <th key={k} scope="col" className={i === 0 ? "pl-5!" : ""}>
                  {k}
                </th>
              ))}
              <th scope="col" >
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
      <p className="border-t border-garis-lembut px-5 py-3 text-xs text-redup">
        Status bertugas dan tersedia diubah otomatis oleh trigger penugasan. Admin hanya mengubah unit menjadi nonaktif,
        misalnya saat servis.
      </p>
    </section>
  );
}

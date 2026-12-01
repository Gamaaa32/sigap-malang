"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { kirimJson } from "@/components/admin/kirim";
import { CHIP_ROLE, Galat, kelasInputAdmin } from "@/components/admin/TabMaster";
import { LABEL_ROLE } from "@/lib/peran";
import { Ikon } from "@/components/ui";
import type { Akun } from "@/lib/queries/master";

type PilihanUnit = { id: number; kode_unit: string; jenis: "ambulans" | "polisi"; instansi: string };
type SandiBaru = { judul: string; email: string; sandi: string };

/** Kata sandi sementara: hanya ada di memori halaman ini dan hilang saat ditutup. */
function KotakSandi({ data, onTutup }: { data: SandiBaru; onTutup: () => void }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <div role="status" className="pesan pesan-sukses flex-col">
      <strong className="text-base">{data.judul}</strong>
      <span className="font-mono break-all">{data.email}</span>
      <span>
        Kata sandi sementara: <strong className="font-mono text-base">{data.sandi}</strong>
      </span>
      <span>Catat sekarang, kata sandi ini tidak ditampilkan lagi. Petugas wajib menggantinya saat masuk.</span>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() =>
            navigator.clipboard.writeText(data.sandi).then(
              () => setTersalin(true),
              () => setTersalin(false),
            )
          }
          className="btn btn-primer btn-44"
        >
          {tersalin ? "Tersalin" : "Salin kata sandi"}
        </button>
        <button type="button" onClick={onTutup} className="btn btn-44">
          Sudah dicatat
        </button>
      </div>
    </div>
  );
}

function BarisAkun({ akun, idSendiri, onSandi }: { akun: Akun; idSendiri: number; onSandi: (s: SandiBaru) => void }) {
  const router = useRouter();
  const [konfirmasi, setKonfirmasi] = useState<"status" | "sandi" | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const sendiri = akun.id === idSendiri;

  async function jalankan() {
    setSibuk(true);
    setGalat(null);
    try {
      if (konfirmasi === "sandi") {
        const r = await kirimJson<{ email: string; sandi_sementara: string }>(`/api/admin/akun/${akun.id}/sandi`);
        onSandi({ judul: `Kata sandi ${akun.nama} direset`, email: r.email, sandi: r.sandi_sementara });
      } else {
        await kirimJson(`/api/admin/akun/${akun.id}`, "PATCH", { aktif: !akun.aktif });
        router.refresh();
      }
      setKonfirmasi(null);
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal menyimpan.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <tr>
      <td className="pl-5! font-semibold whitespace-nowrap">{akun.nama}</td>
      <td className="font-mono text-[13px] whitespace-nowrap">{akun.email}</td>
      <td>
        <span className={`badge ${CHIP_ROLE[akun.role]}`}>{LABEL_ROLE[akun.role]}</span>
      </td>
      <td className={`font-mono text-[13px] whitespace-nowrap ${akun.kode_unit ? "" : "text-redup"}`}>{akun.kode_unit ?? "Tidak ada"}</td>
      <td>
        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${akun.aktif ? "text-tersedia" : "text-redup"}`}>
          <span aria-hidden="true" className={`size-2 rounded-full ${akun.aktif ? "bg-tersedia" : "bg-nonaktif"}`} />
          {akun.aktif ? "Aktif" : "Nonaktif"}
        </span>
      </td>
      <td className="pr-3! text-right">
        {sendiri ? (
          <span className="inline-flex min-h-11 items-center text-xs text-redup">Akunmu</span>
        ) : konfirmasi ? (
          <span className="flex flex-col items-end gap-1.5">
            <span className="text-[13px]">
              {konfirmasi === "sandi"
                ? "Buat kata sandi sementara baru? Sesinya berakhir."
                : akun.aktif
                  ? "Nonaktifkan? Sesinya langsung berakhir."
                  : "Aktifkan lagi akun ini?"}
            </span>
            <span className="inline-flex gap-1">
              <button
                type="button"
                disabled={sibuk}
                onClick={jalankan}
                className={`btn btn-44 ${
                  konfirmasi === "status" && akun.aktif ? "border-transparent bg-berat text-white hover:bg-[#a50d1a] hover:text-white" : "btn-primer"
                }`}
              >
                {sibuk ? "Memproses…" : "Ya"}
              </button>
              <button type="button" onClick={() => setKonfirmasi(null)} className="btn btn-44">
                Batal
              </button>
            </span>
          </span>
        ) : (
          <span className="inline-flex justify-end gap-1 whitespace-nowrap">
            {akun.aktif && (
              <button
                type="button"
                onClick={() => setKonfirmasi("sandi")}
                aria-label={`Reset kata sandi ${akun.nama}`}
                className="btn btn-halus btn-44 px-2 font-normal"
              >
                Reset sandi
              </button>
            )}
            <button
              type="button"
              onClick={() => setKonfirmasi("status")}
              aria-label={`${akun.aktif ? "Nonaktifkan" : "Aktifkan"} akun ${akun.nama}`}
              className={`btn btn-44 px-2 ${akun.aktif ? "btn-bahaya" : "btn-halus font-normal text-tersedia"}`}
            >
              {akun.aktif ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </span>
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

const ROLE = [
  ["polisi", "Polisi"],
  ["ambulans", "Ambulans"],
  ["admin", "Admin"],
] as const;

export function KelolaAkun({ akun, unit, idSendiri }: { akun: Akun[]; unit: PilihanUnit[]; idSendiri: number }) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [role, setRole] = useState<"polisi" | "ambulans" | "admin">("ambulans");
  const [lokal, setLokal] = useState("");
  const [unitId, setUnitId] = useState<number | "">("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [sandi, setSandi] = useState<SandiBaru | null>(null);
  const pilihanUnit = unit.filter((u) => u.jenis === role);

  async function buat(e: FormEvent) {
    e.preventDefault();
    setGalat(null);
    if (role !== "admin" && unitId === "") return setGalat("Pilih unit untuk petugas.");
    setSibuk(true);
    try {
      const r = await kirimJson<{ email: string; sandi_sementara: string }>("/api/admin/akun", "POST", {
        nama,
        role,
        email_lokal: lokal,
        unit_id: role === "admin" ? null : unitId,
      });
      setSandi({ judul: "Akun dibuat", email: r.email, sandi: r.sandi_sementara });
      setNama("");
      setLokal("");
      setUnitId("");
      router.refresh();
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Akun gagal dibuat.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 min-[1360px]:grid-cols-[minmax(0,1fr)_320px]">
      <section aria-labelledby="daftar-akun" className="kartu flex min-w-0 flex-col">
        <div className="kartu-kepala">
          <h2 id="daftar-akun" className="t-section">
            Akun petugas
          </h2>
          <span className="badge tabular-nums">{akun.length}</span>
        </div>
        <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel akun petugas, geser ke samping">
          <table className="tabel min-w-[720px]">
            <thead>
              <tr>
                {["Nama", "Email", "Peran", "Unit", "Status"].map((k, i) => (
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
              {akun.map((a) => (
                <BarisAkun key={a.id} akun={a} idSendiri={idSendiri} onSandi={setSandi} />
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-garis-lembut px-5 py-3 text-xs text-redup">
          Akun tidak dihapus. Menonaktifkan akun mengisi users.aktif = false dan menonaktifkan login di Firebase, sedangkan
          riwayat penugasannya tetap tersimpan.
        </p>
      </section>

      <section aria-labelledby="buat-akun" className="kartu flex flex-col">
        <div className="kartu-kepala">
          <h2 id="buat-akun" className="t-section">
            Buat akun petugas
          </h2>
        </div>
        <div className="flex flex-col gap-3.5 px-5 py-4">
        {sandi && <KotakSandi key={sandi.sandi} data={sandi} onTutup={() => setSandi(null)} />}
        <form onSubmit={buat} noValidate className="flex flex-col gap-3.5">
          <label className="label flex flex-col gap-1">
            <span>
              Nama lengkap<span className="wajib">*</span>
            </span>
            <input type="text" autoComplete="off" maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} className={kelasInputAdmin} />
          </label>
          <fieldset>
            <legend className="label mb-1.5">
              Peran<span className="wajib">*</span>
            </legend>
            <div className="grid grid-cols-3 overflow-hidden rounded border border-garis">
              {ROLE.map(([nilai, label]) => (
                <label key={nilai} className="border-garis not-first:border-l">
                  <input
                    type="radio"
                    name="role"
                    className="peer sr-only"
                    checked={role === nilai}
                    onChange={() => {
                      setRole(nilai);
                      setUnitId("");
                    }}
                  />
                  <span
                    className={`flex min-h-11 cursor-pointer items-center justify-center peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-kuning ${
                      role === nilai ? "bg-ink font-semibold text-white" : "bg-white/70 text-teks-2 hover:bg-permukaan-2"
                    }`}
                  >
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email-lokal" className="label">
              Email<span className="wajib">*</span>
            </label>
            <div className="flex min-h-11 items-stretch overflow-hidden rounded border border-garis border-b-redup focus-within:border-b-2 focus-within:border-b-ink">
              <input
                id="email-lokal"
                type="text"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={60}
                value={lokal}
                onChange={(e) => setLokal(e.target.value.toLowerCase())}
                aria-describedby="catatan-email"
                className="min-h-11 min-w-0 flex-1 bg-permukaan px-2.5 font-normal outline-none"
              />
              <span className="flex items-center border-l border-garis bg-permukaan-3 px-2.5 font-mono text-xs text-redup">@{role}.sigap.id</span>
            </div>
            <span id="catatan-email" className="text-xs text-redup">
              Domain mengikuti peran (dijaga CHECK role_sesuai_email).
            </span>
          </div>
          {role !== "admin" && (
            <label className="label flex flex-col gap-1">
              Unit
              <select value={unitId} onChange={(e) => setUnitId(e.target.value ? Number(e.target.value) : "")} className={kelasInputAdmin}>
                <option value="">Pilih unit {role}</option>
                {pilihanUnit.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.kode_unit}, {u.instansi}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="pesan pesan-info text-xs">
            <Ikon nama="info" />
            <span>Kata sandi sementara dibuat otomatis dan ditampilkan sekali. Petugas wajib menggantinya saat login pertama.</span>
          </div>
          <Galat pesan={galat} />
          <button
            type="submit"
            disabled={sibuk || nama.trim().length < 3 || lokal.length === 0}
            className="btn btn-primer btn-lg btn-44 w-full"
          >
            {sibuk ? "Membuat…" : "Buat akun"}
          </button>
        </form>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { kirimJson } from "@/components/admin/kirim";
import { CHIP_ROLE, Galat, kelasInputAdmin } from "@/components/admin/TabMaster";
import type { Akun } from "@/lib/queries/master";

type PilihanUnit = { id: number; kode_unit: string; jenis: "ambulans" | "polisi"; instansi: string };
type SandiBaru = { judul: string; email: string; sandi: string };

/** Kata sandi sementara: hanya ada di memori halaman ini dan hilang saat ditutup. */
function KotakSandi({ data, onTutup }: { data: SandiBaru; onTutup: () => void }) {
  const [tersalin, setTersalin] = useState(false);
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl bg-tersedia-latar p-3.5 text-sm text-[#054F31]">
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
          className="min-h-11 rounded-[10px] bg-ink px-4 font-bold text-kuning"
        >
          {tersalin ? "Tersalin" : "Salin kata sandi"}
        </button>
        <button type="button" onClick={onTutup} className="min-h-11 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-4 font-bold text-ink">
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
    <tr className="border-b border-garis-lembut align-top last:border-0">
      <td className="py-2.5 pr-2 font-bold">{akun.nama}</td>
      <td className="py-2.5 pr-2 font-mono text-[13px]">{akun.email}</td>
      <td className="py-2.5 pr-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold uppercase ${CHIP_ROLE[akun.role]}`}>{akun.role}</span>
      </td>
      <td className="py-2.5 pr-2 font-mono text-[13px]">{akun.kode_unit ?? "—"}</td>
      <td className="py-2.5 pr-2">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-bold">
          <span aria-hidden="true" className={`size-2.5 rounded-full ${akun.aktif ? "bg-tersedia" : "bg-nonaktif"}`} />
          {akun.aktif ? "Aktif" : "Nonaktif"}
        </span>
      </td>
      <td className="py-1 text-right">
        {sendiri ? (
          <span className="inline-flex min-h-11 items-center text-[13px] text-redup">Akunmu</span>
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
                className={`min-h-11 rounded-lg px-3 text-[13px] font-bold disabled:opacity-60 ${
                  konfirmasi === "status" && akun.aktif ? "bg-berat text-permukaan" : "bg-ink text-kuning"
                }`}
              >
                {sibuk ? "Memproses…" : "Ya"}
              </button>
              <button type="button" onClick={() => setKonfirmasi(null)} className="min-h-11 rounded-lg border border-garis px-3 text-[13px] font-bold">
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
                className="min-h-11 rounded-lg px-1.5 text-[13px] font-bold text-fokus hover:underline"
              >
                Reset sandi
              </button>
            )}
            <button
              type="button"
              onClick={() => setKonfirmasi("status")}
              aria-label={`${akun.aktif ? "Nonaktifkan" : "Aktifkan"} akun ${akun.nama}`}
              className={`min-h-11 rounded-lg px-1.5 text-[13px] font-bold hover:underline ${akun.aktif ? "text-berat" : "text-tersedia"}`}
            >
              {akun.aktif ? "Nonaktifkan" : "Aktifkan"}
            </button>
          </span>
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
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <section aria-labelledby="daftar-akun" className="flex min-w-0 flex-col gap-3 rounded-[18px] bg-permukaan p-4">
        <h2 id="daftar-akun" className="font-judul text-xl font-extrabold uppercase [font-stretch:85%]">
          Akun petugas
        </h2>
        <div className="relative max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel akun petugas, geser ke samping">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-garis-lembut text-xs tracking-[0.06em] text-redup">
                {["NAMA", "EMAIL", "ROLE", "UNIT", "STATUS"].map((k) => (
                  <th key={k} scope="col" className="py-2 pr-2 font-extrabold">
                    {k}
                  </th>
                ))}
                <th scope="col" className="py-2">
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
        <p className="text-[13px] text-redup">
          Akun tidak dihapus. Menonaktifkan akun mengisi users.aktif = false dan menonaktifkan login di Firebase, sedangkan
          riwayat penugasannya tetap tersimpan.
        </p>
      </section>

      <section aria-labelledby="buat-akun" className="flex flex-col gap-3.5 rounded-[18px] bg-permukaan p-4">
        <h2 id="buat-akun" className="font-judul text-xl font-extrabold uppercase [font-stretch:85%]">
          Buat akun petugas
        </h2>
        {sandi && <KotakSandi key={sandi.sandi} data={sandi} onTutup={() => setSandi(null)} />}
        <form onSubmit={buat} noValidate className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Nama lengkap
            <input type="text" autoComplete="off" maxLength={100} value={nama} onChange={(e) => setNama(e.target.value)} className={kelasInputAdmin} />
          </label>
          <fieldset>
            <legend className="mb-1.5 text-sm font-bold">Role</legend>
            <div className="grid grid-cols-3 gap-2">
              {ROLE.map(([nilai, label]) => (
                <label key={nilai}>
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
                    className={`flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] text-sm font-bold peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-fokus ${
                      role === nilai ? `border-2 border-ink ${CHIP_ROLE[nilai]}` : "border-[1.5px] border-garis bg-permukaan text-[#3A404A]"
                    }`}
                  >
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email-lokal" className="text-sm font-bold">
              Email
            </label>
            <div className="flex min-h-11 items-stretch overflow-hidden rounded-[10px] border-[1.5px] border-garis focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-fokus">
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
                className="min-h-11 min-w-0 flex-1 bg-permukaan px-3 text-[15px] outline-none"
              />
              <span className="flex items-center bg-[#E7E5DD] px-2.5 font-mono text-xs">@{role}.sigap.id</span>
            </div>
            <span id="catatan-email" className="text-xs text-redup">
              Domain dikunci sesuai role (CHECK role_sesuai_email).
            </span>
          </div>
          {role !== "admin" && (
            <label className="flex flex-col gap-1.5 text-sm font-bold">
              Unit
              <select value={unitId} onChange={(e) => setUnitId(e.target.value ? Number(e.target.value) : "")} className={kelasInputAdmin}>
                <option value="">Pilih unit {role}</option>
                {pilihanUnit.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.kode_unit} · {u.instansi}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="rounded-xl bg-latar p-3 text-[13px] text-redup">
            Kata sandi sementara dibuat otomatis dan ditampilkan sekali. Petugas wajib menggantinya saat login pertama.
          </p>
          <Galat pesan={galat} />
          <button
            type="submit"
            disabled={sibuk || nama.trim().length < 3 || lokal.length === 0}
            className="min-h-[52px] rounded-xl bg-ink font-judul text-[17px] font-extrabold text-kuning uppercase [font-stretch:85%] hover:bg-[#2A303B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sibuk ? "Membuat…" : "Buat akun"}
          </button>
        </form>
      </section>
    </div>
  );
}

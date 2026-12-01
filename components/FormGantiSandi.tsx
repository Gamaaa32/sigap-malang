"use client";

import { useState, type FormEvent } from "react";

const kelasInput = "input input-44";

/**
 * Form ganti kata sandi. Server memeriksa sandi lama, menyimpan yang baru,
 * menghapus penanda kata sandi sementara, dan membuat sesi baru.
 */
export function FormGantiSandi({
  email,
  sementara = false,
  onBerhasil,
  onBatal,
}: {
  email: string;
  sementara?: boolean;
  onBerhasil: (tujuan: string) => void;
  onBatal?: () => void;
}) {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setGalat(null);
    if (!lama) return setGalat(sementara ? "Isi kata sandi sementara." : "Isi kata sandi lama.");
    if (baru.length < 8) return setGalat("Kata sandi baru minimal 8 karakter.");
    if (baru !== ulang) return setGalat("Ulangi kata sandi baru dengan benar.");
    if (baru === lama) return setGalat("Kata sandi baru harus berbeda dari yang lama.");
    setSibuk(true);
    try {
      const res = await fetch("/api/ganti-sandi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sandi_lama: lama, sandi_baru: baru }),
      });
      const d = (await res.json().catch(() => ({}))) as { pesan?: string; tujuan?: string };
      if (!res.ok) throw new Error(d.pesan ?? "Gagal mengganti kata sandi.");
      onBerhasil(d.tujuan ?? "/masuk");
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gagal mengganti kata sandi.");
      setSibuk(false);
    }
  }

  return (
    <form onSubmit={simpan} noValidate className="flex flex-col gap-4">
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <label className="label flex flex-col gap-1">
        {sementara ? "Kata sandi sementara dari admin" : "Kata sandi lama"}
        <input type="password" autoComplete="current-password" value={lama} onChange={(e) => setLama(e.target.value)} className={kelasInput} />
      </label>
      <label className="label flex flex-col gap-1">
        Kata sandi baru (minimal 8 karakter)
        <input type="password" autoComplete="new-password" value={baru} onChange={(e) => setBaru(e.target.value)} className={kelasInput} />
      </label>
      <label className="label flex flex-col gap-1">
        Ulangi kata sandi baru
        <input type="password" autoComplete="new-password" value={ulang} onChange={(e) => setUlang(e.target.value)} className={kelasInput} />
      </label>
      {galat && (
        <p role="alert" className="pesan pesan-bahaya">
          {galat}
        </p>
      )}
      <div className="flex gap-2">
        {onBatal && (
          <button type="button" onClick={onBatal} className="btn btn-44 flex-1">
            Batal
          </button>
        )}
        <button type="submit" disabled={sibuk} aria-busy={sibuk} className="btn btn-primer btn-44 flex-1">
          {sibuk ? "Menyimpan…" : "Simpan kata sandi"}
        </button>
      </div>
    </form>
  );
}

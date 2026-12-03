"use client";

import Link from "next/link";
import { useTransisiMasuk } from "@/components/auth/TransisiMasuk";
import { useEffect, useId, useState, type FormEvent } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { authKlien, firebaseSiap } from "@/lib/firebase-client";
import { LABEL_ROLE, perkiraanRoleDariEmail, PESAN_DOMAIN_PETUGAS } from "@/lib/peran";
import { LogoSigap, Pesan } from "@/components/ui";

type Mode = "masuk" | "daftar";

const PETUNJUK_ROLE = {
  admin: "Akun admin. Setelah masuk, kamu diarahkan ke dashboard verifikasi dan dispatch.",
  polisi: "Akun petugas polisi. Setelah masuk, kamu diarahkan ke tugas aktif unitmu.",
  ambulans: "Akun petugas ambulans. Setelah masuk, kamu diarahkan ke tugas aktif unitmu.",
  user: "Akun warga. Kamu bisa mengirim laporan dan memantau statusnya.",
} as const;

const GAYA_BADGE = {
  admin: "badge-gelap",
  polisi: "badge-biru",
  ambulans: "badge-teal",
  user: "badge-kuning",
} as const;

const PESAN_FIREBASE: Record<string, string> = {
  "auth/invalid-credential": "Email atau kata sandi salah.",
  "auth/wrong-password": "Email atau kata sandi salah.",
  "auth/user-not-found": "Email atau kata sandi salah.",
  "auth/invalid-email": "Format email tidak valid.",
  "auth/email-already-in-use": "Email ini sudah terdaftar. Silakan masuk.",
  "auth/weak-password": "Kata sandi minimal 6 karakter.",
  "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
  "auth/user-disabled": "Akun ini sudah dinonaktifkan. Hubungi admin SIGAP.",
  "auth/network-request-failed": "Koneksi internet bermasalah. Periksa jaringanmu lalu coba lagi.",
  "auth/popup-closed-by-user": "Jendela Google ditutup sebelum selesai.",
  "auth/cancelled-popup-request": "Jendela Google ditutup sebelum selesai.",
  "auth/popup-blocked": "Browser memblokir jendela Google. Izinkan pop-up lalu coba lagi.",
  "auth/operation-not-allowed": "Metode masuk ini belum diaktifkan di Firebase.",
};

class GalatSigap extends Error {
  constructor(
    message: string,
    public kode?: string,
  ) {
    super(message);
  }
}

function pesanGalat(err: unknown): string {
  if (err instanceof GalatSigap) return err.message;
  const kode = (err as { code?: string } | null)?.code;
  if (kode && PESAN_FIREBASE[kode]) return PESAN_FIREBASE[kode];
  return "Terjadi kesalahan. Coba lagi.";
}

async function kirim(url: string, method: "POST", body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { pesan?: string; kode?: string; tujuan?: string };
  if (!res.ok) throw new GalatSigap(data.pesan ?? "Terjadi kesalahan di server. Coba lagi.", data.kode);
  return data;
}

/** Tukar login Firebase menjadi session cookie, lalu pindah ke beranda sesuai role dari database. */
async function buatSesi(user: User, opsi: { daftarOtomatisWarga?: boolean } = {}) {
  const idToken = await user.getIdToken();
  try {
    const { tujuan } = await kirim("/api/session", "POST", { idToken });
    return tujuan ?? "/";
  } catch (err) {
    if (opsi.daftarOtomatisWarga && err instanceof GalatSigap && err.kode === "BELUM_TERDAFTAR") {
      const nama = user.displayName?.trim() || user.email?.split("@")[0] || "Warga";
      await kirim("/api/daftar", "POST", { idToken, nama });
      const { tujuan } = await kirim("/api/session", "POST", { idToken });
      return tujuan ?? "/";
    }
    throw err;
  }
}

export function FormAuth({ mode }: { mode: Mode }) {
  const transisi = useTransisiMasuk();
  const daftar = mode === "daftar";
  const id = useId();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const siap = firebaseSiap();

  // Halaman disimpan tersembunyi setelah pindah: buka lagi kunci form dan jangan simpan kata sandi.
  useEffect(
    () => () => {
      setSibuk(false);
      setSandi("");
    },
    [],
  );

  const perkiraan = perkiraanRoleDariEmail(email);
  const staf = perkiraan !== null && perkiraan !== "user";
  const diblokir = perkiraan === "tidak_dikenal" || (daftar && staf);

  let label: string;
  let gayaBadge: string;
  let petunjuk: string;
  let kotakGalat = false;
  if (perkiraan === null) {
    label = "";
    gayaBadge = "";
    petunjuk = daftar
      ? "Akun baru selalu terdaftar sebagai warga."
      : "Peranmu (warga, polisi, ambulans, atau admin) dikenali otomatis dari akunmu.";
  } else if (perkiraan === "tidak_dikenal") {
    label = "Tidak dikenal";
    gayaBadge = "badge-bahaya";
    petunjuk = "Domain ini bukan domain petugas SIGAP yang terdaftar.";
    kotakGalat = true;
  } else if (daftar && staf) {
    label = LABEL_ROLE[perkiraan];
    gayaBadge = "badge-bahaya";
    petunjuk = PESAN_DOMAIN_PETUGAS;
    kotakGalat = true;
  } else {
    label = LABEL_ROLE[perkiraan];
    gayaBadge = GAYA_BADGE[perkiraan];
    petunjuk = daftar ? "Akun baru selalu terdaftar sebagai warga." : PETUNJUK_ROLE[perkiraan];
  }

  async function jalankan(aksi: () => Promise<string>) {
    setGalat(null);
    setInfo(null);
    setSibuk(true);
    transisi.siapkan();
    try {
      const tujuan = await aksi();
      transisi.mulai(tujuan);
    } catch (err) {
      setGalat(pesanGalat(err));
      setSibuk(false);
      try {
        await signOut(await authKlien());
      } catch {
        // abaikan
      }
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (diblokir || sibuk) return;
    const emailBersih = email.trim().toLowerCase();

    if (!daftar) {
      void jalankan(async () => {
        const auth = await authKlien();
        const kred = await signInWithEmailAndPassword(auth, emailBersih, sandi);
        return buatSesi(kred.user);
      });
      return;
    }

    if (nama.trim().length < 2) {
      setGalat("Nama lengkap minimal 2 karakter.");
      return;
    }
    void jalankan(async () => {
      const auth = await authKlien();
      const kred = await createUserWithEmailAndPassword(auth, emailBersih, sandi);
      try {
        await updateProfile(kred.user, { displayName: nama.trim() });
        const idToken = await kred.user.getIdToken();
        await kirim("/api/daftar", "POST", { idToken, nama: nama.trim() });
      } catch (err) {
        // Pendaftaran di database gagal: hapus akun Firebase agar tidak menggantung.
        await kred.user.delete().catch(() => undefined);
        throw err;
      }
      return buatSesi(kred.user);
    });
  }

  function masukGoogle() {
    void jalankan(async () => {
      const auth = await authKlien();
      const kred = await signInWithPopup(auth, new GoogleAuthProvider());
      const e = kred.user.email?.toLowerCase() ?? "";
      if (e.endsWith(".sigap.id")) {
        throw new GalatSigap("Akun petugas masuk dengan email dan kata sandi, bukan Google.");
      }
      return buatSesi(kred.user, { daftarOtomatisWarga: true });
    });
  }

  async function lupaSandi() {
    setGalat(null);
    setInfo(null);
    const e = email.trim().toLowerCase();
    if (!perkiraan || perkiraan === "tidak_dikenal") {
      setGalat("Isi email akunmu dulu, lalu tekan Lupa kata sandi.");
      return;
    }
    try {
      await sendPasswordResetEmail(await authKlien(), e);
    } catch (err) {
      const kode = (err as { code?: string }).code;
      if (kode !== "auth/user-not-found") {
        setGalat(pesanGalat(err));
        return;
      }
    }
    setInfo("Jika email terdaftar, tautan untuk mengatur ulang kata sandi sudah dikirim.");
  }

  return (
    <section className="kartu bg-white/60 px-6 pt-8 pb-7 sm:px-10 sm:pt-9 sm:pb-8">
      <LogoSigap />
      <h1 className="t-title mt-4">{daftar ? "Buat akun warga" : "Masuk"}</h1>
      <p className="mt-1 mb-5 text-redup">
        {daftar
          ? "Untuk mengirim laporan kecelakaan dan memantau statusnya."
          : "Satu halaman masuk untuk warga, petugas, dan admin."}
      </p>

      {!siap && (
        <div className="mb-4">
          <Pesan jenis="bahaya" role="alert">
            Login belum bisa dipakai: konfigurasi Firebase (NEXT_PUBLIC_FIREBASE_*) belum diisi di .env.local.
          </Pesan>
        </div>
      )}

      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {daftar && (
          <div className="grid gap-1">
            <label className="label" htmlFor={`${id}-nama`}>
              Nama lengkap<span className="wajib">*</span>
            </label>
            <input
              id={`${id}-nama`}
              type="text"
              name="nama"
              autoComplete="name"
              placeholder="Sesuai KTP"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className="input input-44"
            />
          </div>
        )}

        <div className="grid gap-1">
          <label className="label" htmlFor={`${id}-email`}>
            Email{daftar && <span className="wajib">*</span>}
          </label>
          <input
            id={`${id}-email`}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            placeholder="nama@contoh.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby={`${id}-petunjuk`}
            className="input input-44"
          />
        </div>

        <div className="grid gap-1">
          <div className="flex items-center justify-between gap-3">
            <label className="label" htmlFor={`${id}-sandi`}>
              Kata sandi{daftar && <span className="wajib">*</span>}
            </label>
            {!daftar && (
              <button
                type="button"
                onClick={lupaSandi}
                disabled={!siap}
                className="min-h-8 text-xs text-kuning-teks hover:underline disabled:cursor-not-allowed disabled:text-redup"
              >
                Lupa kata sandi?
              </button>
            )}
          </div>
          <input
            id={`${id}-sandi`}
            type="password"
            name="sandi"
            autoComplete={daftar ? "new-password" : "current-password"}
            required
            minLength={6}
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            className="input input-44"
          />
          {daftar && <span className="hint">Minimal 6 karakter.</span>}
        </div>

        <p id={`${id}-petunjuk`} role="status" className={`flex items-start gap-2 text-xs ${kotakGalat ? "text-berat" : "text-redup"}`}>
          {label && <span className={`badge flex-none ${gayaBadge}`}>{label}</span>}
          <span>{petunjuk}</span>
        </p>

        {galat && (
          <Pesan jenis="bahaya" role="alert">
            {galat}
          </Pesan>
        )}
        {info && (
          <Pesan jenis="sukses" role="status">
            {info}
          </Pesan>
        )}

        {diblokir ? (
          <button type="button" disabled className="btn btn-lg btn-44 w-full">
            {daftar ? "Daftar tidak tersedia" : "Masuk tidak tersedia"}
          </button>
        ) : (
          <button type="submit" disabled={sibuk || !siap} aria-busy={sibuk} className="btn btn-primer btn-lg btn-44 w-full">
            {sibuk ? "Memproses…" : daftar ? "Buat akun" : "Masuk"}
          </button>
        )}

        {!daftar && (
          <>
            <div className="flex items-center gap-3 text-xs text-redup">
              <span className="h-px flex-1 bg-garis-lembut" />
              atau, khusus warga
              <span className="h-px flex-1 bg-garis-lembut" />
            </div>
            <button type="button" onClick={masukGoogle} disabled={sibuk || !siap} className="btn btn-lg btn-44 w-full">
              <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" />
                <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" />
                <path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" />
                <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10C7.2 7.7 9.4 6 12 6z" />
              </svg>
              Masuk dengan Google
            </button>
          </>
        )}

        <p className="hint">
          {daftar ? (
            "Akun polisi, ambulans, dan admin tidak dibuat dari sini. Hubungi admin SIGAP."
          ) : (
            <>
              Akun polisi, ambulans, dan admin dibuat oleh admin SIGAP. Email petugas memakai domain{" "}
              <span className="font-mono">@polisi.sigap.id</span>, <span className="font-mono">@ambulans.sigap.id</span>, atau{" "}
              <span className="font-mono">@admin.sigap.id</span>.
            </>
          )}
        </p>
      </form>

      <p className="mt-5 border-t border-garis-lembut pt-4 text-center">
        {daftar ? "Sudah punya akun? " : "Belum punya akun? "}
        <Link href={daftar ? "/masuk" : "/daftar"} className="inline-flex min-h-11 items-center">
          {daftar ? "Masuk" : "Buat akun warga"}
        </Link>
      </p>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useTransisiMasuk } from "@/components/auth/TransisiMasuk";
import { useId, useState, type FormEvent } from "react";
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

type Mode = "masuk" | "daftar";

const PETUNJUK_ROLE = {
  admin: "Akun admin. Setelah masuk, kamu diarahkan ke dashboard verifikasi dan dispatch.",
  polisi: "Akun petugas polisi. Setelah masuk, kamu diarahkan ke tugas aktif unitmu.",
  ambulans: "Akun petugas ambulans. Setelah masuk, kamu diarahkan ke tugas aktif unitmu.",
  user: "Akun warga. Kamu bisa mengirim laporan dan memantau statusnya.",
} as const;

const GAYA_BADGE = {
  admin: "bg-ink text-kuning",
  polisi: "bg-polisi-latar text-polisi",
  ambulans: "bg-ambulans-latar text-ambulans",
  user: "bg-[#E7E5DD] text-ink",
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

  const perkiraan = perkiraanRoleDariEmail(email);
  const staf = perkiraan !== null && perkiraan !== "user";
  const diblokir = perkiraan === "tidak_dikenal" || (daftar && staf);

  let label: string;
  let gayaBadge: string;
  let petunjuk: string;
  let kotakGalat = false;
  if (perkiraan === null) {
    label = "EMAIL";
    gayaBadge = "bg-[#E7E5DD] text-redup";
    petunjuk = "Peran akun ditentukan dari data akunmu setelah masuk.";
  } else if (perkiraan === "tidak_dikenal") {
    label = "TIDAK DIKENAL";
    gayaBadge = "bg-berat text-permukaan";
    petunjuk = "Domain ini bukan domain petugas SIGAP yang terdaftar.";
    kotakGalat = true;
  } else if (daftar && staf) {
    label = LABEL_ROLE[perkiraan];
    gayaBadge = "bg-berat text-permukaan";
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

  const kelasInput =
    "min-h-12 rounded-[10px] border-[1.5px] border-garis bg-permukaan px-3.5 text-base font-normal text-ink";

  return (
    <div className="flex w-full max-w-[440px] flex-col gap-6">
      <nav aria-label="Masuk atau daftar" className="grid grid-cols-2 gap-1 rounded-xl bg-[#E7E5DD] p-1">
        {(["masuk", "daftar"] as const).map((m) => (
          <Link
            key={m}
            href={`/${m}`}
            aria-current={mode === m ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-[9px] text-[15px] font-bold no-underline ${
              mode === m ? "bg-permukaan text-ink shadow-[0_1px_2px_rgba(20,24,31,0.12)]" : "text-redup hover:text-ink"
            }`}
          >
            {m === "masuk" ? "Masuk" : "Daftar"}
          </Link>
        ))}
      </nav>

      <div className="flex flex-col gap-1.5">
        <h2 className="font-judul text-[32px] leading-[1.1] font-extrabold [font-stretch:85%]">
          {daftar ? "Buat akun warga" : "Masuk ke SIGAP"}
        </h2>
        <p className="text-redup">
          {daftar
            ? "Untuk mengirim laporan kecelakaan dan memantau statusnya."
            : "Satu halaman masuk untuk warga, petugas, dan admin."}
        </p>
      </div>

      {!siap && (
        <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3.5 py-3 text-sm text-[#7A271A]">
          Login belum bisa dipakai: konfigurasi Firebase (NEXT_PUBLIC_FIREBASE_*) belum diisi di .env.local.
        </p>
      )}

      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        {daftar && (
          <label className="flex flex-col gap-1.5 text-sm font-bold">
            Nama lengkap
            <input
              type="text"
              name="nama"
              autoComplete="name"
              placeholder="Nama sesuai KTP"
              required
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              className={kelasInput}
            />
          </label>
        )}

        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-describedby={`${id}-petunjuk`}
            className={kelasInput}
          />
        </label>

        <div
          id={`${id}-petunjuk`}
          role="status"
          className={`flex items-start gap-2.5 rounded-[10px] border-[1.5px] px-3.5 py-3 text-sm leading-[1.4] ${
            kotakGalat ? "border-[#F4B4AE] bg-berat-latar text-[#7A271A]" : "border-[#D7D4CB] bg-permukaan text-ink"
          }`}
        >
          <span className={`flex-none rounded-full px-2 py-0.5 text-xs font-extrabold ${gayaBadge}`}>{label}</span>
          <span>{petunjuk}</span>
        </div>

        <label className="flex flex-col gap-1.5 text-sm font-bold">
          Kata sandi
          <input
            type="password"
            name="sandi"
            autoComplete={daftar ? "new-password" : "current-password"}
            required
            minLength={6}
            value={sandi}
            onChange={(e) => setSandi(e.target.value)}
            className={kelasInput}
          />
        </label>

        {!daftar && (
          <button
            type="button"
            onClick={lupaSandi}
            disabled={!siap}
            className="min-h-11 self-end px-1 text-sm font-semibold text-fokus underline-offset-2 hover:text-ink hover:underline disabled:cursor-not-allowed disabled:text-redup"
          >
            Lupa kata sandi?
          </button>
        )}

        {galat && (
          <p role="alert" className="rounded-[10px] border-[1.5px] border-[#F4B4AE] bg-berat-latar px-3.5 py-3 text-sm text-[#7A271A]">
            {galat}
          </p>
        )}
        {info && (
          <p role="status" className="rounded-[10px] border-[1.5px] border-[#A6E9C1] bg-tersedia-latar px-3.5 py-3 text-sm text-tersedia">
            {info}
          </p>
        )}

        {diblokir ? (
          <button
            type="button"
            disabled
            className="min-h-[52px] cursor-not-allowed rounded-xl bg-[#D7D4CB] font-judul text-lg font-extrabold text-redup uppercase [font-stretch:85%]"
          >
            {daftar ? "Daftar tidak tersedia" : "Masuk tidak tersedia"}
          </button>
        ) : (
          <button
            type="submit"
            disabled={sibuk || !siap}
            aria-busy={sibuk}
            className="min-h-[52px] rounded-xl bg-ink font-judul text-lg font-extrabold tracking-[0.03em] text-kuning uppercase [font-stretch:85%] hover:bg-[#2A303B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sibuk ? "Memproses…" : daftar ? "Daftar" : "Masuk"}
          </button>
        )}
      </form>

      {!daftar && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 text-[13px] text-redup">
            <span className="h-px flex-1 bg-[#D7D4CB]" />
            atau, khusus warga
            <span className="h-px flex-1 bg-[#D7D4CB]" />
          </div>
          <button
            type="button"
            onClick={masukGoogle}
            disabled={sibuk || !siap}
            className="flex min-h-12 items-center justify-center gap-2.5 rounded-xl border-[1.5px] border-garis bg-permukaan font-bold text-ink hover:border-ink disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v8M8 12h8" />
            </svg>
            Masuk dengan Google
          </button>
        </div>
      )}

      <p className="text-[13px] text-redup">
        Akun polisi, ambulans, dan admin dibuat oleh admin SIGAP. Email petugas memakai domain{" "}
        <span className="font-mono text-xs">@polisi.sigap.id</span>,{" "}
        <span className="font-mono text-xs">@ambulans.sigap.id</span>, atau{" "}
        <span className="font-mono text-xs">@admin.sigap.id</span>.
      </p>
    </div>
  );
}

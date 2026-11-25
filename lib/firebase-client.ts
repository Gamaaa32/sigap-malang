"use client";

import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, inMemoryPersistence, setPersistence, type Auth } from "firebase/auth";

// Nilai NEXT_PUBLIC_* ditanam saat build; harus ditulis lengkap agar Next.js menggantinya.
const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export function firebaseSiap(): boolean {
  return Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
}

function app(): FirebaseApp {
  if (!firebaseSiap()) {
    throw new Error(
      "Konfigurasi Firebase klien belum lengkap. Isi NEXT_PUBLIC_FIREBASE_* di .env.local lalu jalankan ulang server.",
    );
  }
  return getApps().length ? getApp() : initializeApp(config);
}

let authSiap: Promise<Auth> | undefined;

/**
 * Auth klien. Sesi sebenarnya disimpan di cookie httpOnly oleh server,
 * jadi Firebase klien tidak perlu menyimpan login di browser (inMemoryPersistence).
 */
export function authKlien(): Promise<Auth> {
  authSiap ??= (async () => {
    const auth = getAuth(app());
    auth.languageCode = "id";
    await setPersistence(auth, inMemoryPersistence);
    return auth;
  })();
  return authSiap;
}

import "server-only";
import { cert, getApp, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";
import { getEnvAuth } from "@/lib/env";

const NAMA_APP = "sigap-admin";

function appAdmin(): App {
  if (getApps().some((a) => a.name === NAMA_APP)) return getApp(NAMA_APP);
  const env = getEnvAuth();
  return initializeApp(
    {
      credential: cert({
        projectId: env.FIREBASE_ADMIN_PROJECT_ID,
        clientEmail: env.FIREBASE_ADMIN_CLIENT_EMAIL,
        privateKey: env.FIREBASE_ADMIN_PRIVATE_KEY,
      }),
      projectId: env.FIREBASE_ADMIN_PROJECT_ID,
    },
    NAMA_APP,
  );
}

/** Firebase Admin Auth (verifikasi token, session cookie, kelola akun). */
export function adminAuth(): Auth {
  return getAuth(appAdmin());
}

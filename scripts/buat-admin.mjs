// Membuat akun admin pertama (misalnya di database produksi yang belum punya admin).
// Jalankan: npm run admin:buat -- "Nama Lengkap" nama.email
// Email menjadi nama.email@admin.sigap.id. Kata sandi sementara dicetak sekali dan wajib diganti saat masuk.
import { randomInt } from "node:crypto";
import pg from "pg";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function wajib(nama) {
  const nilai = process.env[nama]?.trim();
  if (!nilai) {
    console.error(`${nama} belum diisi.`);
    process.exit(1);
  }
  return nilai;
}

const [nama, lokal] = process.argv.slice(2).map((a) => a.trim());
if (!nama || nama.length < 3 || !/^[a-z0-9]+([._-][a-z0-9]+)*$/.test(lokal ?? "")) {
  console.error('Pemakaian: npm run admin:buat -- "Nama Lengkap" nama.email');
  process.exit(1);
}
const email = `${lokal}@admin.sigap.id`;
const HURUF = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const blok = () => Array.from({ length: 4 }, () => HURUF[randomInt(HURUF.length)]).join("");
const sandi = `Sgp-${blok()}-${blok()}-${blok()}`;

const url = wajib("DATABASE_URL");
const auth = getAuth(
  initializeApp({
    credential: cert({
      projectId: wajib("FIREBASE_ADMIN_PROJECT_ID"),
      clientEmail: wajib("FIREBASE_ADMIN_CLIENT_EMAIL"),
      privateKey: wajib("FIREBASE_ADMIN_PRIVATE_KEY").replace(/^"|"$/g, "").replace(/\\n/g, "\n"),
    }),
  }),
);
const pool = new pg.Pool({
  connectionString: url,
  ssl: /[?&]sslmode=require(&|$)/.test(url) ? { rejectUnauthorized: true } : false,
});

let uid;
try {
  uid = (await auth.createUser({ email, displayName: nama, password: sandi, emailVerified: true })).uid;
  await auth.setCustomUserClaims(uid, { wajib_ganti_sandi: true });
  await pool.query("INSERT INTO users (firebase_uid, nama, email, role) VALUES ($1, $2, $3, 'admin')", [uid, nama, email]);
  console.log(`Admin dibuat: ${email}`);
  console.log(`Kata sandi sementara: ${sandi}`);
} catch (err) {
  if (uid) await auth.deleteUser(uid).catch(() => console.error(`Akun Firebase ${uid} gagal dihapus, hapus manual.`));
  console.error("Gagal membuat admin:", err?.code ?? "", err?.message ?? err);
  process.exitCode = 1;
} finally {
  await pool.end();
}

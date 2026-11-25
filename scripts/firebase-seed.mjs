// Membuat akun Firebase untuk akun contoh di db/03_seed.sql.
// uid Firebase dibuat SAMA dengan users.firebase_uid ('seed-...'), jadi tabel users tidak diubah.
// Jalankan: npm run firebase:seed   (membaca .env.local)
// Aman dijalankan berulang: akun yang sudah ada dilewati.
import pg from "pg";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

function wajib(nama) {
  const nilai = process.env[nama]?.trim();
  if (!nilai) {
    console.error(`${nama} belum diisi di .env.local.`);
    process.exit(1);
  }
  return nilai;
}

const databaseUrl = wajib("DATABASE_URL");
const sandi = wajib("SEED_PASSWORD");
if (sandi.length < 6) {
  console.error("SEED_PASSWORD minimal 6 karakter.");
  process.exit(1);
}

// Semua akun contoh memakai satu kata sandi, jadi tidak boleh ada di proyek produksi.
if (process.env.VERCEL || !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(new URL(databaseUrl).hostname)) {
  console.error("firebase:seed hanya untuk database lokal. Untuk produksi pakai npm run admin:buat.");
  process.exit(1);
}

const app = initializeApp({
  credential: cert({
    projectId: wajib("FIREBASE_ADMIN_PROJECT_ID"),
    clientEmail: wajib("FIREBASE_ADMIN_CLIENT_EMAIL"),
    privateKey: wajib("FIREBASE_ADMIN_PRIVATE_KEY").replace(/^"|"$/g, "").replace(/\\n/g, "\n"),
  }),
});
const auth = getAuth(app);

const pool = new pg.Pool({
  connectionString: databaseUrl,
  ssl: /[?&]sslmode=require(&|$)/.test(databaseUrl) ? { rejectUnauthorized: true } : false,
});

try {
  const { rows } = await pool.query(
    `SELECT firebase_uid, nama, email, role
       FROM users
      WHERE firebase_uid LIKE 'seed-%'
      ORDER BY id`,
  );
  if (rows.length === 0) {
    console.error("Tidak ada akun seed di tabel users. Jalankan db/03_seed.sql dulu.");
    process.exit(1);
  }

  let dibuat = 0;
  for (const u of rows) {
    try {
      const ada = await auth.getUser(u.firebase_uid);
      if (ada.email?.toLowerCase() !== u.email) {
        // Email akun contoh berubah di 03_seed.sql: samakan dan lepaskan login Google yang mungkin tertaut.
        await auth.updateUser(u.firebase_uid, {
          email: u.email,
          emailVerified: u.role !== "user",
          providersToUnlink: ada.providerData.some((x) => x.providerId === "google.com") ? ["google.com"] : [],
        });
        await auth.revokeRefreshTokens(u.firebase_uid);
        console.log(`~ ${u.email.padEnd(28)} ${u.role.padEnd(9)} email diperbarui`);
      } else {
        console.log(`= ${u.email.padEnd(28)} ${u.role.padEnd(9)} sudah ada`);
      }
      continue;
    } catch (err) {
      if (err?.code !== "auth/user-not-found") throw err;
    }
    try {
      await auth.createUser({
        uid: u.firebase_uid,
        email: u.email,
        displayName: u.nama,
        password: sandi,
        emailVerified: u.role !== "user",
      });
      dibuat++;
      console.log(`+ ${u.email.padEnd(28)} ${u.role.padEnd(9)} dibuat`);
    } catch (err) {
      if (err?.code === "auth/email-already-exists") {
        console.warn(`! ${u.email}: email sudah dipakai akun Firebase lain dengan uid berbeda. Hapus akun itu di Firebase Console lalu ulangi.`);
        continue;
      }
      throw err;
    }
  }
  console.log(`\nSelesai. ${dibuat} akun baru, ${rows.length - dibuat} dilewati. Kata sandi semua akun = SEED_PASSWORD.`);
} catch (err) {
  console.error("Gagal membuat akun seed:", err?.message ?? err);
  process.exitCode = 1;
} finally {
  await pool.end();
}

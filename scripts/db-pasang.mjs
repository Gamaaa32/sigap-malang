// Memasang db/01..03 dan 05_data_cctv ke database produksi yang MASIH KOSONG (misalnya Neon).
// Jalankan: npm run db:pasang   (membaca DATABASE_URL dari .env.neon, bukan .env.local)
// 01_schema.sql diawali DROP TABLE, jadi skrip ini menolak database yang sudah berisi tabel.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const mentah = process.env.DATABASE_URL?.trim();
if (!mentah) {
  console.error("DATABASE_URL belum diisi di .env.neon.");
  process.exit(1);
}
let url;
try {
  url = new URL(mentah);
} catch {
  console.error("DATABASE_URL di .env.neon tidak valid. Salin hanya bagian postgresql://..., tanpa kata psql atau tanda kutip.");
  process.exit(1);
}
const namaDb = url.pathname.slice(1);
if (!/\.neon\.tech$/.test(url.hostname) || namaDb !== "sigap") {
  console.error(`Ditolak: host harus *.neon.tech dan database harus "sigap" (sekarang "${namaDb}").`);
  process.exit(1);
}

function cariPsql() {
  if (spawnSync("psql", ["--version"], { stdio: "ignore" }).status === 0) return "psql";
  const akar = path.join(process.env.ProgramFiles ?? "C:\\Program Files", "PostgreSQL");
  if (process.platform === "win32" && existsSync(akar)) {
    for (const v of readdirSync(akar).sort((a, b) => Number(b) - Number(a))) {
      const p = path.join(akar, v, "bin", "psql.exe");
      if (existsSync(p)) return p;
    }
  }
  return null;
}
const psql = cariPsql();
if (!psql) {
  console.error("psql tidak ditemukan.");
  process.exit(1);
}

const klien = new pg.Client({ connectionString: mentah, ssl: { rejectUnauthorized: true } });
try {
  await klien.connect();
  const { rows } = await klien.query(
    "SELECT current_database() AS db, (SELECT COUNT(*)::int FROM pg_tables WHERE schemaname = 'public') AS tabel",
  );
  if (rows[0].db !== "sigap" || rows[0].tabel > 0) {
    console.error(`Ditolak: database "${rows[0].db}" sudah berisi ${rows[0].tabel} tabel.`);
    process.exit(1);
  }
} catch (err) {
  console.error("Gagal terhubung:", err?.code ?? "", err?.message ?? err);
  process.exit(1);
} finally {
  await klien.end().catch(() => {});
}

// Kata sandi lewat environment, bukan argumen, agar tidak terlihat di daftar proses.
const env = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || "5432",
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
  PGDATABASE: namaDb,
  PGSSLMODE: "require",
  PGCLIENTENCODING: "UTF8",
};
for (const f of ["01_schema.sql", "02_logic.sql", "03_seed.sql", "05_data_cctv.sql"]) {
  const r = spawnSync(psql, ["-X", "-q", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=terse", "-f", path.join("db", f)], {
    env: { ...env, PGOPTIONS: "" },
    encoding: "utf8",
  });
  if (r.status !== 0) {
    console.error(`${f} GAGAL:\n${r.stderr}`);
    process.exit(1);
  }
  console.log(`${f} selesai`);
}

// Menjalankan satu file migrasi ke database yang sudah berisi data.
// Pakai: npm run db:migrasi -- db/migrasi/<file>.sql            (DATABASE_URL dari .env.local)
//        npm run db:migrasi:neon -- db/migrasi/<file>.sql       (DATABASE_URL dari .env.neon)
// File migrasi harus aman dijalankan ulang (IF NOT EXISTS, ON CONFLICT DO NOTHING).
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const url = process.env.DATABASE_URL?.trim();
const file = process.argv[2];
if (!url) {
  console.error("DATABASE_URL belum diisi.");
  process.exit(1);
}
if (!file || !file.split(path.sep).join("/").startsWith("db/migrasi/") || !existsSync(file)) {
  console.error("Sebutkan file di folder db/migrasi/, contoh: npm run db:migrasi -- db/migrasi/2026-12-01_cctv.sql");
  process.exit(1);
}

function cariPsql() {
  if (spawnSync("psql", ["--version"], { stdio: "ignore" }).status === 0) return "psql";
  const akar = path.join(process.env.ProgramFiles ?? "C:\\Program Files", "PostgreSQL");
  if (process.platform === "win32" && existsSync(akar)) {
    for (const v of readdirSync(akar).filter((v) => /^\d+$/.test(v)).sort((a, b) => Number(b) - Number(a))) {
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

const host = new URL(url).hostname;
console.log(`Migrasi ${file} ke ${host}`);
const hasil = spawnSync(psql, [url, "-X", "-q", "-v", "ON_ERROR_STOP=1", "-f", file], { stdio: "inherit" });
process.exit(hasil.status ?? 1);

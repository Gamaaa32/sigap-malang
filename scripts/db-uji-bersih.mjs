// Menguji skema dari nol tanpa menyentuh data yang sedang dipakai:
// membuat database sementara di server PostgreSQL LOKAL yang sama dengan DATABASE_URL (.env.local),
// memasang 01, 02, 03, 05, menjalankan 04_uji.sql, lalu menghapus database sementara.
// Jalankan: npm run db:uji:bersih
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import pg from "pg";

const mentah = process.env.DATABASE_URL?.trim();
if (!mentah) {
  console.error("DATABASE_URL belum diisi di .env.local.");
  process.exit(1);
}
const url = new URL(mentah);
if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname)) {
  console.error(`Ditolak: hanya untuk server lokal (sekarang ${url.hostname}).`);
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

const namaUji = `sigap_uji_${Date.now()}`;
const admin = new pg.Client({ connectionString: mentah });
await admin.connect();
await admin.query(`CREATE DATABASE ${namaUji}`);
await admin.end();

const urlUji = new URL(mentah);
urlUji.pathname = `/${namaUji}`;
let status = 0;
try {
  for (const f of ["01_schema.sql", "02_logic.sql", "03_seed.sql", "05_data_cctv.sql"]) {
    const r = spawnSync(psql, [urlUji.toString(), "-X", "-q", "-v", "ON_ERROR_STOP=1", "-f", path.join("db", f)], {
      encoding: "utf8",
    });
    if (r.status !== 0) {
      console.error(`${f} GAGAL:\n${r.stderr}`);
      status = 1;
      break;
    }
  }
  if (status === 0) {
    const r = spawnSync(psql, [urlUji.toString(), "-X", "-f", path.join("db", "04_uji.sql")], { stdio: "inherit" });
    status = r.status ?? 1;
  }
} finally {
  const bersih = new pg.Client({ connectionString: mentah });
  await bersih.connect();
  await bersih.query(`DROP DATABASE IF EXISTS ${namaUji} WITH (FORCE)`);
  await bersih.end();
}
process.exit(status);

// Menjalankan: psql "$DATABASE_URL" -f db/04_uji.sql
// Dipanggil lewat `npm run db:uji` (node --env-file=.env.local), sehingga
// DATABASE_URL terbaca dari .env.local dan perintahnya jalan di Windows maupun Unix.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const url = process.env.DATABASE_URL?.trim();
if (!url) {
  console.error("DATABASE_URL belum diisi. Salin .env.example menjadi .env.local lalu isi nilainya.");
  process.exit(1);
}

/** Cari psql: pertama dari PATH, lalu dari folder instalasi PostgreSQL di Windows. */
function cariPsql() {
  const cek = spawnSync("psql", ["--version"], { stdio: "ignore", shell: false });
  if (!cek.error && cek.status === 0) return "psql";

  if (process.platform === "win32") {
    const akar = path.join(process.env.ProgramFiles ?? "C:\\Program Files", "PostgreSQL");
    if (existsSync(akar)) {
      const versi = readdirSync(akar)
        .filter((v) => /^\d+$/.test(v))
        .sort((a, b) => Number(b) - Number(a));
      for (const v of versi) {
        const kandidat = path.join(akar, v, "bin", "psql.exe");
        if (existsSync(kandidat)) return kandidat;
      }
    }
  }
  return null;
}

const psql = cariPsql();
if (!psql) {
  console.error(
    "psql tidak ditemukan. Pasang PostgreSQL atau tambahkan folder bin-nya ke PATH " +
      "(mis. C:\\Program Files\\PostgreSQL\\18\\bin).",
  );
  process.exit(1);
}

const hasil = spawnSync(psql, [url, "-f", path.join("db", "04_uji.sql")], {
  stdio: "inherit",
  shell: false,
});

if (hasil.error) {
  console.error(`Gagal menjalankan psql: ${hasil.error.message}`);
  process.exit(1);
}
process.exit(hasil.status ?? 1);

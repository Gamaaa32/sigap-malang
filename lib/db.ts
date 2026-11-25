import "server-only";
import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { getEnv } from "@/lib/env";

/*
 * Satu Pool untuk seluruh proses. Disimpan di globalThis agar hot reload
 * `next dev` tidak membuat Pool baru (dan koneksi bocor) setiap kali modul dimuat ulang.
 */
const globalUntukDb = globalThis as unknown as { sigapPool?: Pool };

function buatPool(): Pool {
  const { DATABASE_URL } = getEnv();
  // SSL hanya untuk Neon (connection string memuat sslmode=require); lokal tanpa SSL.
  const pakaiSsl = /[?&]sslmode=require(&|$)/.test(DATABASE_URL);
  const pool = new Pool({
    connectionString: DATABASE_URL,
    ssl: pakaiSsl ? { rejectUnauthorized: true } : false,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
  pool.on("error", (err) => {
    console.error("[db] Error pada koneksi idle:", err.message);
  });
  return pool;
}

export function getPool(): Pool {
  if (!globalUntukDb.sigapPool) {
    globalUntukDb.sigapPool = buatPool();
  }
  return globalUntukDb.sigapPool;
}

/** Menjalankan satu query berparameter ($1, $2, ...) dan mengembalikan barisnya. */
export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: unknown[] = [],
): Promise<T[]> {
  const hasil = await getPool().query<T>(sql, params);
  return hasil.rows;
}

/**
 * Menjalankan `fn` dalam satu transaksi. `app.user_id` diatur dengan
 * set_config(..., true) (setara SET LOCAL) agar trigger bisa mengisi `diubah_oleh`.
 * COMMIT jika berhasil, ROLLBACK jika gagal; client selalu dikembalikan ke Pool.
 */
export async function withTransaction<T>(
  userId: number | string,
  fn: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, true)", [String(userId)]);
    const hasil = await fn(client);
    await client.query("COMMIT");
    return hasil;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch (errRollback) {
      console.error("[db] ROLLBACK gagal:", errRollback);
    }
    throw err;
  } finally {
    client.release();
  }
}

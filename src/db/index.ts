import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { drizzle as drizzlePg, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type AppDatabase =
  | PostgresJsDatabase<typeof schema>
  | PgliteDatabase<typeof schema>;

const EMBEDDED_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    nama TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    gender TEXT NOT NULL DEFAULT 'L',
    role TEXT NOT NULL DEFAULT 'mahasiswa',
    pairing_code TEXT NOT NULL UNIQUE,
    no_sos TEXT,
    current_streak INTEGER NOT NULL DEFAULT 0,
    last_log_date DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS daily_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tanggal DATE NOT NULL,
    sleep_hours INTEGER NOT NULL,
    nutrition_status TEXT NOT NULL DEFAULT 'none',
    mood TEXT NOT NULL,
    stamina_score INTEGER NOT NULL DEFAULT 0,
    is_validated BOOLEAN NOT NULL DEFAULT FALSE,
    parent_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  CREATE UNIQUE INDEX IF NOT EXISTS daily_logs_user_date_idx ON daily_logs(user_id, tanggal);

  CREATE TABLE IF NOT EXISTS food_master (
    id TEXT PRIMARY KEY,
    nama_menu TEXT NOT NULL,
    kategori TEXT NOT NULL,
    kalori INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS food_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    food_master_id TEXT,
    nama_menu TEXT NOT NULL,
    porsi DOUBLE PRECISION NOT NULL,
    total_kalori DOUBLE PRECISION NOT NULL,
    harga DOUBLE PRECISION NOT NULL DEFAULT 0,
    warna_kategori TEXT NOT NULL,
    tanggal DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    food_log_id INTEGER REFERENCES food_logs(id) ON DELETE CASCADE,
    jenis TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'lainnya',
    nominal DOUBLE PRECISION NOT NULL,
    keterangan TEXT NOT NULL,
    tanggal DATE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
  ALTER TABLE transactions ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'lainnya';

  CREATE TABLE IF NOT EXISTS kos_bills (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    due_day INTEGER NOT NULL DEFAULT 1,
    is_recurring BOOLEAN NOT NULL DEFAULT TRUE,
    paid_month TEXT,
    transaction_id INTEGER REFERENCES transactions(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS care_requests (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    note TEXT,
    amount DOUBLE PRECISION,
    status TEXT NOT NULL DEFAULT 'open',
    parent_note TEXT,
    transaction_id INTEGER REFERENCES transactions(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
  );

  CREATE TABLE IF NOT EXISTS calorie_targets (
    user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    bb DOUBLE PRECISION NOT NULL,
    tb DOUBLE PRECISION NOT NULL,
    umur INTEGER NOT NULL,
    gender TEXT NOT NULL,
    activity_level DOUBLE PRECISION NOT NULL DEFAULT 1.375,
    goal TEXT NOT NULL DEFAULT 'maintenance',
    target INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS todos (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task TEXT NOT NULL,
    is_done BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS cycle_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    start_date DATE NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS cycle_logs_user_date_idx ON cycle_logs(user_id, start_date);

  CREATE TABLE IF NOT EXISTS chats (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    sender_role TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS sos_events (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'active',
    reason TEXT NOT NULL,
    triggered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
  );
`;

const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
  pglite: PGlite | undefined;
  db: PostgresJsDatabase<typeof schema> | undefined;
};

const connectionString =
  process.env.DATABASE_URL ?? "pglite://./.koscare-db";

function createDatabase(): PostgresJsDatabase<typeof schema> {
  if (connectionString.startsWith("pglite://")) {
    const dataDir = connectionString.slice("pglite://".length) || "./.koscare-db";
    const client = globalForDb.pglite ?? new PGlite(dataDir);
    if (!globalForDb.pglite) {
      globalForDb.pglite = client;
      void client.exec(EMBEDDED_SCHEMA_SQL);
    }
    return drizzlePglite(client, { schema }) as unknown as PostgresJsDatabase<
      typeof schema
    >;
  }

  const conn =
    globalForDb.conn ??
    postgres(connectionString, {
      prepare: false,
    });

  if (process.env.NODE_ENV !== "production") {
    globalForDb.conn = conn;
  }

  return drizzlePg(conn, { schema });
}

function getOrCreateDatabase(): PostgresJsDatabase<typeof schema> {
  if (globalForDb.db) return globalForDb.db;
  const instance = createDatabase();
  globalForDb.db = instance;
  return instance;
}

export const db: PostgresJsDatabase<typeof schema> = new Proxy(
  {} as PostgresJsDatabase<typeof schema>,
  {
    get(_target, prop, receiver) {
      const instance = getOrCreateDatabase();
      const value = Reflect.get(instance, prop, receiver);
      return typeof value === "function" ? value.bind(instance) : value;
    },
  }
);

export { schema };

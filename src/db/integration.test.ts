import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { and, eq, gte, lte } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as schema from "./schema";

describe("PostgreSQL Drizzle relational integrity", () => {
  let client: PGlite;
  let testDb: ReturnType<typeof drizzle<typeof schema>>;

  beforeAll(async () => {
    client = new PGlite();
    await client.exec(`
      CREATE TABLE users (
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
      CREATE TABLE food_logs (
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
      CREATE TABLE transactions (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        food_log_id INTEGER REFERENCES food_logs(id) ON DELETE CASCADE,
        jenis TEXT NOT NULL,
        nominal DOUBLE PRECISION NOT NULL,
        keterangan TEXT NOT NULL,
        tanggal DATE NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    testDb = drizzle(client, { schema });
  });

  afterAll(async () => {
    await client.close();
  });

  it("cascades linked transaction deletion when a food log is deleted", async () => {
    const [user] = await testDb
      .insert(schema.users)
      .values({
        nama: "Budi",
        username: "budi_kos",
        passwordHash: "hash",
        pairingCode: "KOS-TEST1234",
      })
      .returning();

    const [food] = await testDb
      .insert(schema.foodLogs)
      .values({
        userId: user.id,
        foodMasterId: "nasi_ayam_geprek",
        namaMenu: "Nasi Ayam Geprek",
        porsi: 1,
        totalKalori: 550,
        harga: 18000,
        warnaKategori: "warning",
        tanggal: "2026-12-01",
      })
      .returning();

    await testDb.insert(schema.transactions).values({
      userId: user.id,
      foodLogId: food.id,
      jenis: "pengeluaran",
      nominal: 18000,
      keterangan: "Makan: Nasi Ayam Geprek",
      tanggal: "2026-12-01",
    });

    await testDb
      .delete(schema.foodLogs)
      .where(and(eq(schema.foodLogs.id, food.id), eq(schema.foodLogs.userId, user.id)));

    const remainingTrx = await testDb
      .select()
      .from(schema.transactions)
      .where(eq(schema.transactions.userId, user.id));

    expect(remainingTrx).toHaveLength(0);
  });

  it("isolates monthly balance strictly by both month and year", async () => {
    const [user] = await testDb
      .insert(schema.users)
      .values({
        nama: "Ani",
        username: "ani_kos",
        passwordHash: "hash",
        pairingCode: "KOS-TEST5678",
      })
      .returning();

    await testDb.insert(schema.transactions).values([
      {
        userId: user.id,
        jenis: "pemasukan",
        nominal: 500000,
        keterangan: "Kiriman Des 2025",
        tanggal: "2025-12-05",
      },
      {
        userId: user.id,
        jenis: "pemasukan",
        nominal: 1000000,
        keterangan: "Kiriman Des 2026",
        tanggal: "2026-12-01",
      },
    ]);

    const dec2026 = await testDb
      .select()
      .from(schema.transactions)
      .where(
        and(
          eq(schema.transactions.userId, user.id),
          gte(schema.transactions.tanggal, "2026-12-01"),
          lte(schema.transactions.tanggal, "2026-12-31")
        )
      );

    expect(dec2026).toHaveLength(1);
    expect(dec2026[0].nominal).toBe(1000000);
  });
});

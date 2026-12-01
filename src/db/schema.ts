import {
  boolean,
  date,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  nama: text("nama").notNull(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  gender: text("gender").notNull().default("L"),
  role: text("role").notNull().default("mahasiswa"),
  pairingCode: text("pairing_code").notNull().unique(),
  noSos: text("no_sos"),
  currentStreak: integer("current_streak").notNull().default(0),
  lastLogDate: date("last_log_date"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const dailyLogs = pgTable(
  "daily_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tanggal: date("tanggal").notNull(),
    sleepHours: integer("sleep_hours").notNull(),
    nutritionStatus: text("nutrition_status").notNull().default("none"),
    mood: text("mood").notNull(),
    staminaScore: integer("stamina_score").notNull().default(0),
    isValidated: boolean("is_validated").notNull().default(false),
    parentMessage: text("parent_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("daily_logs_user_date_idx").on(table.userId, table.tanggal)]
);

export const foodMaster = pgTable("food_master", {
  id: text("id").primaryKey(),
  namaMenu: text("nama_menu").notNull(),
  kategori: text("kategori").notNull(),
  kalori: integer("kalori").notNull(),
});

export const foodLogs = pgTable("food_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  foodMasterId: text("food_master_id"),
  namaMenu: text("nama_menu").notNull(),
  porsi: doublePrecision("porsi").notNull(),
  totalKalori: doublePrecision("total_kalori").notNull(),
  harga: doublePrecision("harga").notNull().default(0),
  warnaKategori: text("warna_kategori").notNull(),
  tanggal: date("tanggal").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  foodLogId: integer("food_log_id").references(() => foodLogs.id, {
    onDelete: "cascade",
  }),
  jenis: text("jenis").notNull(),
  category: text("category").notNull().default("lainnya"),
  nominal: doublePrecision("nominal").notNull(),
  keterangan: text("keterangan").notNull(),
  tanggal: date("tanggal").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const kosBills = pgTable("kos_bills", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  amount: doublePrecision("amount").notNull(),
  dueDay: integer("due_day").notNull().default(1),
  isRecurring: boolean("is_recurring").notNull().default(true),
  paidMonth: text("paid_month"),
  transactionId: integer("transaction_id").references(() => transactions.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const careRequests = pgTable("care_requests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  note: text("note"),
  amount: doublePrecision("amount"),
  status: text("status").notNull().default("open"),
  parentNote: text("parent_note"),
  transactionId: integer("transaction_id").references(() => transactions.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const calorieTargets = pgTable("calorie_targets", {
  userId: integer("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  bb: doublePrecision("bb").notNull(),
  tb: doublePrecision("tb").notNull(),
  umur: integer("umur").notNull(),
  gender: text("gender").notNull(),
  activityLevel: doublePrecision("activity_level").notNull().default(1.375),
  goal: text("goal").notNull().default("maintenance"),
  target: integer("target").notNull(),
});

export const todos = pgTable("todos", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  task: text("task").notNull(),
  isDone: boolean("is_done").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const cycleLogs = pgTable(
  "cycle_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    startDate: date("start_date").notNull(),
  },
  (table) => [uniqueIndex("cycle_logs_user_date_idx").on(table.userId, table.startDate)]
);

export const chats = pgTable("chats", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  senderRole: text("sender_role").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sosEvents = pgTable("sos_events", {
  id: serial("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("active"),
  reason: text("reason").notNull(),
  triggeredAt: timestamp("triggered_at", { withTimezone: true }).defaultNow().notNull(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

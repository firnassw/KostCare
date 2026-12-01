import { z } from "zod";

export const TRANSACTION_CATEGORIES = [
  "makan",
  "kos_tagihan",
  "transport",
  "kuliah",
  "kesehatan",
  "kiriman",
  "lainnya",
] as const;

export type TransactionCategory = (typeof TRANSACTION_CATEGORIES)[number];

export const registerSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  username: z
    .string()
    .trim()
    .min(3, "Username minimal 3 karakter")
    .max(40)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username hanya boleh huruf, angka, titik, _ dan -"),
  password: z.string().min(6, "Password minimal 6 karakter").max(100),
  gender: z.enum(["L", "P"]).default("L"),
});

export const loginSchema = z.object({
  username: z.string().trim().min(1, "Username wajib diisi"),
  password: z.string().min(1, "Password wajib diisi"),
  remember: z.boolean().optional().default(true),
});

export const updateProfileSchema = z.object({
  nama: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  noSos: z.string().trim().max(30).nullable().optional(),
  password: z.string().max(100).optional().default(""),
});

export const submitJournalSchema = z.object({
  sleepHours: z.coerce.number().int().min(1).max(12),
  mood: z.enum(["excellent", "good", "tired", "stressed"]),
});

export const addTransactionSchema = z.object({
  jenis: z.enum(["pemasukan", "pengeluaran"]),
  category: z.enum(TRANSACTION_CATEGORIES).optional().default("lainnya"),
  nominal: z.coerce.number().positive("Nominal harus lebih dari 0"),
  keterangan: z.string().trim().min(1, "Keterangan wajib diisi").max(160),
});

export const submitFoodSchema = z
  .object({
    foodMasterId: z.string().trim().max(80).optional(),
    customName: z.string().trim().max(120).optional(),
    customCalories: z.coerce.number().min(0).max(5000).optional(),
    mealKind: z.enum(["heavy", "side", "snack", "drink"]).optional().default("heavy"),
    porsi: z.coerce.number().positive().max(20),
    harga: z.coerce.number().min(0).optional().default(0),
  })
  .refine(
    (v) =>
      Boolean(v.foodMasterId && v.foodMasterId.length > 0) ||
      Boolean(v.customName && v.customName.length >= 2),
    { message: "Pilih menu atau ketik nama makanan." }
  );

export const calorieTargetSchema = z.object({
  bb: z.coerce.number().positive().max(400),
  tb: z.coerce.number().positive().max(260),
  umur: z.coerce.number().int().min(10).max(120),
  gender: z.enum(["L", "P"]),
  activityLevel: z.coerce.number().min(1.1).max(2.2).optional().default(1.375),
  goal: z.enum(["cutting", "maintenance", "bulking"]),
});

export const createBillSchema = z.object({
  title: z.string().trim().min(2, "Nama tagihan minimal 2 karakter").max(100),
  amount: z.coerce.number().positive("Nominal tagihan harus lebih dari 0"),
  dueDay: z.coerce.number().int().min(1).max(31).default(1),
  isRecurring: z.boolean().optional().default(true),
});

export const createCareRequestSchema = z.object({
  type: z.enum(["kiriman", "kesehatan", "kabar"]),
  title: z.string().trim().min(2, "Judul wajib diisi").max(100),
  note: z.string().trim().max(300).optional().default(""),
  amount: z.coerce.number().min(0).optional().nullable(),
});

export const respondCareRequestSchema = z.object({
  action: z.enum(["fulfill", "dismiss"]),
  parentNote: z.string().trim().max(250).optional().default(""),
  amount: z.coerce.number().min(0).optional().nullable(),
});

export const parentAllowanceSchema = z.object({
  amount: z.coerce.number().positive("Nominal kiriman harus lebih dari 0"),
  note: z.string().trim().max(160).optional().default("Kiriman uang saku"),
});

export const todoCreateSchema = z.object({
  task: z.string().trim().min(1, "Tugas tidak boleh kosong").max(200),
});

export const todoToggleSchema = z.object({
  isDone: z.boolean(),
});

export const sosTriggerSchema = z.object({
  reason: z.string().trim().min(3).max(200),
});

export const pairParentSchema = z.object({
  pairingCode: z.string().trim().min(4).max(32),
  remember: z.boolean().optional().default(true),
});

export const validateStreakSchema = z.object({
  message: z.string().trim().min(1).max(250).default("Semangat terus ya!"),
});

export const sendChatSchema = z.object({
  message: z.string().trim().min(1).max(1000),
});

"use client";

import React, { useMemo, useState } from "react";
import { Download, Loader2, Plus, Trash2 } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Modal } from "@/components/shared/modal";
import { INDONESIAN_MONTHS } from "@/lib/health";
import { CATEGORY_LABELS } from "@/lib/insights";
import { useChartColors } from "@/lib/use-chart-colors";
import { formatNumberDots, formatRupiah, parseNumberDots } from "@/lib/utils";
import type { StudentBootstrapData } from "./types";

interface WalletCardProps {
  finances: StudentBootstrapData["finances"];
  onUpdated: () => Promise<void>;
  onNotify?: (msg: string) => void;
  chartAside?: React.ReactNode;
}

const TABS = [
  { key: "semua", label: "Semua" },
  { key: "masuk", label: "Masuk" },
  { key: "keluar", label: "Keluar" },
] as const;

const EXPENSE_CATEGORIES = [
  { value: "makan", label: "Makan & Minum" },
  { value: "kos_tagihan", label: "Kos & Tagihan" },
  { value: "transport", label: "Transportasi" },
  { value: "kuliah", label: "Kuliah & Tugas" },
  { value: "kesehatan", label: "Kesehatan" },
  { value: "lainnya", label: "Lainnya" },
] as const;

const QUICK_PRESETS = [
  { label: "Galon", nominal: 20000, category: "kos_tagihan", keterangan: "Isi ulang galon" },
  { label: "Laundry", nominal: 15000, category: "kos_tagihan", keterangan: "Laundry baju" },
  { label: "Kopi", nominal: 15000, category: "makan", keterangan: "Kopi harian" },
  { label: "Transport", nominal: 10000, category: "transport", keterangan: "Ongkos / bensin" },
] as const;

export function WalletCard({ finances, onUpdated, onNotify, chartAside }: WalletCardProps) {
  const colors = useChartColors();
  const [jenis, setJenis] = useState<"pengeluaran" | "pemasukan">("pengeluaran");
  const [category, setCategory] = useState<string>("makan");
  const [nominalText, setNominalText] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<"semua" | "masuk" | "keluar">("semua");

  const now = new Date();
  const [reportOpen, setReportOpen] = useState(false);
  const [repMonth, setRepMonth] = useState(now.getMonth() + 1);
  const [repYear, setRepYear] = useState(now.getFullYear());
  const [repTotalKeluar, setRepTotalKeluar] = useState<number | null>(null);
  const [repLabel, setRepLabel] = useState("");

  const yearOptions = useMemo(() => {
    const cur = new Date().getFullYear();
    return [cur - 1, cur, cur + 1];
  }, []);

  const filteredHistory = useMemo(() => {
    if (tab === "masuk") return finances.history.filter((t) => t.jenis === "pemasukan");
    if (tab === "keluar") return finances.history.filter((t) => t.jenis === "pengeluaran");
    return finances.history;
  }, [finances.history, tab]);

  const weekTotal = finances.chartSeries.reduce((s, p) => s + Number(p.amount || 0), 0);
  const chartEmpty = weekTotal === 0;
  const totalFlow = finances.totalIn + finances.totalOut;
  const inRatio = totalFlow > 0 ? Math.round((finances.totalIn / totalFlow) * 100) : 50;
  const { plan } = finances;

  const healthTag =
    plan.budgetHealth === "safe"
      ? { cls: "tag-ok", label: "Ritme aman" }
      : plan.budgetHealth === "tight"
      ? { cls: "tag-warn", label: "Perlu hemat" }
      : plan.budgetHealth === "critical"
      ? { cls: "tag-danger", label: "Rawan habis" }
      : { cls: "", label: "Belum ada kiriman" };

  const submitTransaction = async (payload: {
    jenis: "pengeluaran" | "pemasukan";
    category: string;
    nominal: number;
    keterangan: string;
  }) => {
    setSaving(true);
    try {
      const res = await fetch("/api/student/finances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setNominalText("");
        setKeterangan("");
        await onUpdated();
        onNotify?.(`${payload.keterangan} (${formatRupiah(payload.nominal)}) dicatat.`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const nominal = parseNumberDots(nominalText);
    if (nominal <= 0 || !keterangan.trim()) return;
    await submitTransaction({
      jenis,
      category: jenis === "pemasukan" ? "kiriman" : category,
      nominal,
      keterangan: keterangan.trim(),
    });
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/student/finances/${id}`, { method: "DELETE" });
    if (res.ok) {
      await onUpdated();
      onNotify?.("Transaksi dihapus.");
    }
  };

  const loadReport = async () => {
    const res = await fetch(
      `/api/parent/report?role=mahasiswa&month=${repMonth}&year=${repYear}`
    );
    if (res.ok) {
      const json = (await res.json()) as {
        report?: { pengeluaran: number; bulan: string };
      };
      if (json.report) {
        setRepTotalKeluar(json.report.pengeluaran);
        setRepLabel(json.report.bulan);
      }
    }
  };

  return (
    <div id="section-dompet" className="space-y-6">
      {/* Safe-to-Spend & Financial Runway Banner in Jamie Windell Bento */}
      <div className="kos-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-2xl text-kos-text">
              Perencanaan keuangan bulan ini
            </h2>
            <p className="text-sm text-[var(--color-ink-2)] mt-0.5">{plan.headline}</p>
          </div>
          <span className={`tag ${healthTag.cls}`}>{healthTag.label}</span>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t-2 border-[var(--color-rule-strong)]">
          <div className="p-4 rounded-[16px] bg-[#25d572] text-[#252122] border-2 border-[#252122]">
            <div className="text-xs font-semibold mb-1">Jatah aman hari ini</div>
            <div className="font-display text-3xl leading-none">
              {formatRupiah(plan.dailySafeLimit)}
            </div>
            <div className="text-xs font-semibold mt-1.5">
              {plan.remainingToday >= 0 ? (
                <>
                  Sisa hari ini <span className="dose-register-label">{formatRupiah(plan.remainingToday)}</span>
                </>
              ) : (
                <>
                  Lewat <span className="dose-register-label">{formatRupiah(Math.abs(plan.remainingToday))}</span>
                </>
              )}
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-[#91ceef] text-[#252122] border-2 border-[#252122]">
            <div className="text-xs font-semibold mb-1">Proyeksi ketahanan saldo</div>
            <div className="font-display text-xl leading-tight">
              {plan.projectedRunoutLabel}
            </div>
            <div className="text-xs font-semibold mt-1.5">
              Rata-rata <span className="dose-register-label">{formatRupiah(plan.avgDailySpend)}</span>/hari,{" "}
              <span className="dose-register-label">{plan.remainingDaysInMonth}</span> hari tersisa
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-[#f1e044] text-[#252122] border-2 border-[#252122]">
            <div className="text-xs font-semibold mb-1">Dana bebas setelah tagihan</div>
            <div
              className={`font-display text-3xl leading-none ${
                plan.availableAfterBills < 0 ? "text-[#b32319]" : ""
              }`}
            >
              {formatRupiah(plan.availableAfterBills)}
            </div>
            <div className="text-xs font-semibold mt-1.5">
              {plan.unpaidBillsCount > 0 ? (
                <>
                  <span className="dose-register-label">{plan.unpaidBillsCount}</span> tagihan belum lunas ({formatRupiah(plan.unpaidBillsTotal)})
                </>
              ) : (
                "Semua tagihan tercatat aman"
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Ledger balance & quick entry */}
        <div className="lg:col-span-5 kos-card p-6 flex flex-col">
          <span className="font-display text-base font-bold text-kos-text mb-4">Dompet kos</span>

          <div className="mb-5">
            <div className="text-xs text-[var(--color-muted)] mb-1">Saldo bulan ini</div>
            <div
              className={`font-display text-[32px] leading-none font-bold tabular-nums ${
                finances.saldo < 0 ? "text-kos-danger" : "text-kos-text"
              }`}
            >
              {formatRupiah(finances.saldo)}
            </div>

            <div className="mt-3.5 space-y-1.5">
              <div className="h-2 rounded-full overflow-hidden bg-[var(--color-error-soft)] flex">
                <div
                  className="h-full w-full bg-teal origin-left transition-transform duration-500"
                  style={{ transform: `scaleX(${inRatio / 100})` }}
                />
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-teal font-medium">
                  Masuk <span className="dose-register-label">{formatRupiah(finances.totalIn)}</span>
                </span>
                <span className="text-[var(--color-ink-2)]">
                  Keluar <span className="dose-register-label">{formatRupiah(finances.totalOut)}</span>
                </span>
              </div>
            </div>
          </div>

          {/* 1-tap kos expense presets */}
          <div className="mb-4">
            <div className="text-xs text-[var(--color-muted)] mb-1.5">Catat cepat pengeluaran kos</div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    submitTransaction({
                      jenis: "pengeluaran",
                      category: p.category,
                      nominal: p.nominal,
                      keterangan: p.keterangan,
                    })
                  }
                  className="px-3 py-1.5 rounded-[10px] text-xs font-medium bg-[var(--color-paper-2)] border border-[var(--color-rule)] hover:border-teal transition-colors cursor-pointer"
                >
                  {p.label} {Math.round(p.nominal / 1000)}rb
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAdd} className="space-y-3 mt-auto">
            <div className="seg grid-cols-2">
              <button
                type="button"
                data-active={jenis === "pengeluaran"}
                onClick={() => setJenis("pengeluaran")}
                className="seg-item"
              >
                Pengeluaran
              </button>
              <button
                type="button"
                data-active={jenis === "pemasukan"}
                onClick={() => setJenis("pemasukan")}
                className="seg-item"
              >
                Pemasukan
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--color-muted)]">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Nominal"
                  value={nominalText}
                  onChange={(e) => setNominalText(formatNumberDots(e.target.value))}
                  placeholder="Nominal"
                  className="kos-input pl-9 dose-register-label"
                  required
                />
              </div>

              {jenis === "pengeluaran" ? (
                <select
                  aria-label="Kategori pengeluaran"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="kos-input"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="h-11 px-3 rounded-[10px] bg-[var(--color-paper-2)] border border-[var(--color-rule)] flex items-center text-xs text-[var(--color-ink-2)]">
                  Kiriman / Pemasukan
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Keterangan"
                value={keterangan}
                onChange={(e) => setKeterangan(e.target.value)}
                placeholder="Keterangan"
                className="kos-input"
                required
              />
              <button
                type="submit"
                disabled={saving}
                aria-label="Tambah transaksi"
                className="btn btn-primary btn-icon h-11 w-11 flex-shrink-0"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" strokeWidth={2} />
                )}
              </button>
            </div>
          </form>
        </div>

        {/* History + Category Breakdown */}
        <div className="lg:col-span-7 kos-card flex flex-col">
          <div className="kos-card-head">
            <span className="font-display text-base font-bold text-kos-text">Riwayat transaksi</span>
            <button
              type="button"
              onClick={() => {
                setReportOpen(true);
                loadReport();
              }}
              className="btn btn-secondary btn-sm"
            >
              Laporan bulanan
            </button>
          </div>

          <div className="px-6 pt-4 space-y-3">
            <div className="seg grid-cols-3">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  data-active={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className="seg-item"
                >
                  {t.label}
                </button>
              ))}
            </div>

            {plan.categoryBreakdown.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pb-1">
                {plan.categoryBreakdown.slice(0, 4).map((b) => (
                  <span
                    key={b.category}
                    className="tag"
                  >
                    <span>{b.label}</span>
                    <span className="dose-register-label text-kos-text font-medium">{formatRupiah(b.total)}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex-1 max-h-72 overflow-y-auto px-6 pb-2">
            {filteredHistory.length === 0 ? (
              <p className="text-center text-sm text-[var(--color-muted)] py-12">
                Belum ada transaksi di kategori ini
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-rule)]">
                {filteredHistory.map((trx) => {
                  const isIncome = trx.jenis === "pemasukan";
                  const catLabel = CATEGORY_LABELS[trx.category] ?? trx.category;
                  return (
                    <li key={trx.id} className="group h-14 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-kos-text truncate">{trx.keterangan}</div>
                        <div className="text-xs text-[var(--color-muted)]">
                          <span className="dose-register-label">{trx.tanggal}</span>, {catLabel}
                        </div>
                      </div>
                      <span
                        className={`dose-register-label text-sm font-medium ${
                          isIncome ? "text-teal" : "text-kos-text"
                        }`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatRupiah(trx.nominal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(trx.id)}
                        aria-label={`Hapus transaksi ${trx.keterangan}`}
                        className="btn btn-ghost btn-icon w-9 h-9 opacity-65 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className={`grid gap-6 ${chartAside ? "lg:grid-cols-12" : ""}`}>
        <div className={`kos-card p-6 ${chartAside ? "lg:col-span-7" : ""}`}>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <div className="text-[15px] font-semibold">Pengeluaran 7 hari</div>
              <div className="kos-meta">Per hari, termasuk makan yang dicatat</div>
            </div>
            <div className="text-right">
              <div className="font-display text-xl font-bold tabular-nums">
                {formatRupiah(weekTotal)}
              </div>
              <div className="kos-meta">total 7 hari</div>
            </div>
          </div>
          <div className="relative h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={finances.chartSeries} margin={{ top: 8, right: 4, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={colors.accent} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={colors.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: colors.tick, fontSize: 12, fontFamily: "var(--font-outlier)" }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tick={{ fill: colors.tick, fontSize: 12, fontFamily: "var(--font-outlier)" }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                  allowDecimals={false}
                  domain={chartEmpty ? [0, 100000] : [0, "auto"]}
                  tickFormatter={(v) => (Number(v) === 0 ? "0" : `${Math.round(Number(v) / 1000)} rb`)}
                />
                {!chartEmpty && (
                  <Tooltip
                    cursor={{ stroke: colors.border }}
                    contentStyle={{
                      backgroundColor: colors.surface,
                      border: `1px solid ${colors.border}`,
                      borderRadius: "10px",
                      fontSize: "12px",
                      color: colors.text,
                    }}
                    formatter={(val) => [formatRupiah(Number(val)), "Pengeluaran"]}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke={chartEmpty ? colors.grid : colors.accent}
                  strokeWidth={2.2}
                  fill={chartEmpty ? "transparent" : "url(#expenseFill)"}
                  activeDot={{ r: 4.5, fill: colors.accent, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
            {chartEmpty && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-[13px] text-[var(--c-muted)] bg-[var(--c-surface)] px-3 py-1 rounded-lg border border-[var(--c-border)]">
                  Belum ada pengeluaran dalam 7 hari terakhir
                </p>
              </div>
            )}
          </div>
        </div>

        {chartAside && <div className="lg:col-span-5">{chartAside}</div>}
      </div>

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Laporan keuangan bulanan">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <select
              aria-label="Bulan"
              value={repMonth}
              onChange={(e) => setRepMonth(Number(e.target.value))}
              className="kos-input"
            >
              {INDONESIAN_MONTHS.slice(1).map((m, idx) => (
                <option key={m} value={idx + 1}>
                  {m}
                </option>
              ))}
            </select>
            <select
              aria-label="Tahun"
              value={repYear}
              onChange={(e) => setRepYear(Number(e.target.value))}
              className="kos-input font-mono"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="p-5 rounded-xl bg-[var(--c-raised)] border border-[var(--c-border)]">
            <div className="kos-meta mb-2">
              Total pengeluaran {repLabel || `${INDONESIAN_MONTHS[repMonth]} ${repYear}`}
            </div>
            <div className="font-display text-[30px] leading-none font-bold tabular-nums">
              {formatRupiah(repTotalKeluar ?? finances.totalOut)}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={loadReport} className="btn btn-primary">
              Tampilkan
            </button>
            <a
              href={`/api/export/finance?month=${repMonth}&year=${repYear}`}
              className="btn btn-secondary"
            >
              <Download className="w-4 h-4" strokeWidth={1.6} />
              Unduh .csv
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}

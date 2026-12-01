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
import { useChartColors } from "@/lib/use-chart-colors";
import { formatNumberDots, formatRupiah, parseNumberDots } from "@/lib/utils";
import type { StudentBootstrapData } from "./types";

interface WalletCardProps {
  finances: StudentBootstrapData["finances"];
  onUpdated: () => Promise<void>;
  /** Rendered next to the expense chart on wide screens */
  chartAside?: React.ReactNode;
}

const TABS = [
  { key: "semua", label: "Semua" },
  { key: "masuk", label: "Masuk" },
  { key: "keluar", label: "Keluar" },
] as const;

export function WalletCard({ finances, onUpdated, chartAside }: WalletCardProps) {
  const colors = useChartColors();
  const [jenis, setJenis] = useState<"pengeluaran" | "pemasukan">("pengeluaran");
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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const nominal = parseNumberDots(nominalText);
    if (nominal <= 0 || !keterangan.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/student/finances", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis, nominal, keterangan: keterangan.trim() }),
      });
      if (res.ok) {
        setNominalText("");
        setKeterangan("");
        await onUpdated();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    const res = await fetch(`/api/student/finances/${id}`, { method: "DELETE" });
    if (res.ok) await onUpdated();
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
    <div className="space-y-6">
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Balance and quick entry */}
        <div className="lg:col-span-5 kos-card p-6 flex flex-col">
          <span className="text-[15px] font-medium mb-6">Dompet kos</span>

          <div className="mb-6">
            <div className="kos-meta mb-2">Saldo bulan ini</div>
            <div
              className={`font-mono text-[32px] leading-none font-medium tabular-nums ${
                finances.saldo < 0 ? "text-kos-danger" : ""
              }`}
            >
              {formatRupiah(finances.saldo)}
            </div>
            <div className="kos-meta mt-2">
              Keluar bulan ini{" "}
              <span className="font-mono tabular-nums text-[var(--c-text-2)]">
                {formatRupiah(finances.totalOut)}
              </span>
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

            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-[var(--c-muted)]">
                Rp
              </span>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Nominal"
                value={nominalText}
                onChange={(e) => setNominalText(formatNumberDots(e.target.value))}
                placeholder="Nominal"
                className="kos-input pl-9 font-mono tabular-nums"
                required
              />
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
                className="btn btn-primary btn-icon h-10 w-10 flex-shrink-0"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Plus className="w-4 h-4" strokeWidth={2} />
                )}
              </button>
            </div>
          </form>
        </div>

        {/* History */}
        <div className="lg:col-span-7 kos-card flex flex-col">
          <div className="kos-card-head">
            <span className="kos-card-title">Riwayat transaksi</span>
            <button
              type="button"
              onClick={() => {
                setReportOpen(true);
                loadReport();
              }}
              className="btn btn-ghost btn-sm"
            >
              Laporan bulanan
            </button>
          </div>

          <div className="px-6 pt-4">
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
          </div>

          <div className="flex-1 max-h-72 overflow-y-auto px-6 pb-2">
            {filteredHistory.length === 0 ? (
              <p className="text-center text-[13px] text-[var(--c-muted)] py-12">
                Belum ada transaksi
              </p>
            ) : (
              <ul className="divide-y divide-[var(--c-border)]">
                {filteredHistory.map((trx) => {
                  const isIncome = trx.jenis === "pemasukan";
                  return (
                    <li key={trx.id} className="group h-14 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm truncate">{trx.keterangan}</div>
                        <div className="kos-meta font-mono tabular-nums">{trx.tanggal}</div>
                      </div>
                      <span
                        className={`font-mono text-sm tabular-nums ${
                          isIncome ? "text-teal" : "text-[var(--c-text)]"
                        }`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatRupiah(trx.nominal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDelete(trx.id)}
                        aria-label={`Hapus transaksi ${trx.keterangan}`}
                        className="btn btn-ghost btn-icon w-8 h-8 opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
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
        {/* Main chart: 7-day spending */}
        <div className={`kos-card p-6 ${chartAside ? "lg:col-span-8" : ""}`}>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <div className="text-[15px] font-medium">Pengeluaran 7 hari</div>
              <div className="kos-meta">Per hari, termasuk makan yang dicatat</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-xl font-medium tabular-nums">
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
                    <stop offset="0%" stopColor={colors.accent} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={colors.grid} vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: colors.tick, fontSize: 11, fontFamily: "var(--font-mono)" }}
                  axisLine={false}
                  tickLine={false}
                  tickMargin={8}
                />
                <YAxis
                  tick={{ fill: colors.tick, fontSize: 11, fontFamily: "var(--font-mono)" }}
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
                  strokeWidth={2}
                  fill={chartEmpty ? "transparent" : "url(#expenseFill)"}
                  activeDot={{ r: 4, fill: colors.accent, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
            {chartEmpty && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <p className="text-[13px] text-[var(--c-muted)] bg-[var(--c-surface)] px-3">
                  Belum ada pengeluaran dalam 7 hari terakhir
                </p>
              </div>
            )}
          </div>
        </div>

        {chartAside && <div className="lg:col-span-4">{chartAside}</div>}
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
            <div className="font-mono text-[28px] leading-none font-medium tabular-nums">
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
              <Download className="w-4 h-4" strokeWidth={1.5} />
              Unduh .csv
            </a>
          </div>
        </div>
      </Modal>
    </div>
  );
}

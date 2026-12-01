"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Flame,
  Loader2,
  MessageCircle,
  Phone,
  ShieldAlert,
} from "lucide-react";
import { useChartColors } from "@/lib/use-chart-colors";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChatWidget } from "@/components/shared/chat-widget";
import { Modal } from "@/components/shared/modal";
import { Navbar } from "@/components/shared/navbar";
import { INDONESIAN_MONTHS } from "@/lib/health";
import { formatRupiah } from "@/lib/utils";

interface ParentStatusData {
  studentId: number;
  nama: string;
  pairingCode: string;
  currentStreak: number;
  colorCode: "green" | "yellow" | "red";
  desc: string;
  needsValidation: boolean;
  trend: Array<{ tanggal: string; score: number }>;
  lastLog: string;
  financeWeekly: number;
  emergencyStatus: boolean;
  emergencyReason: string | null;
  noSos: string;
}

interface MonthlyReportData {
  pengeluaran: number;
  avgKalori: number;
  avgSleep: number;
  dominantMood: string;
  bulan: string;
}

const CHEER_OPTIONS = [
  "Jangan telat makan ya, jaga kesehatan",
  "Tugasnya dicicil, jangan lupa istirahat",
  "Semangat terus belajarnya, kamu pasti bisa",
];

export default function ParentMonitorPage() {
  const router = useRouter();
  const colors = useChartColors();
  const [statusData, setStatusData] = useState<ParentStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsPairing, setNeedsPairing] = useState(false);

  const [pairingCode, setPairingCode] = useState("");
  const [remember, setRemember] = useState(true);
  const [pairError, setPairError] = useState("");
  const [pairing, setPairing] = useState(false);

  const [customCheer, setCustomCheer] = useState("");
  const [validating, setValidating] = useState(false);
  const [validatedFeedback, setValidatedFeedback] = useState<string | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatSignal, setChatSignal] = useState(0);

  const now = new Date();
  const [reportOpen, setReportOpen] = useState(false);
  const [repMonth, setRepMonth] = useState(now.getMonth() + 1);
  const [repYear, setRepYear] = useState(now.getFullYear());
  const [report, setReport] = useState<MonthlyReportData | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const yearOptions = useMemo(() => {
    const cur = new Date().getFullYear();
    return [cur - 1, cur, cur + 1];
  }, []);

  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/parent/status");
      if (res.status === 401) {
        setNeedsPairing(true);
        setStatusData(null);
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as {
        status: string;
        data?: ParentStatusData;
      };
      if (json.status === "success" && json.data) {
        setNeedsPairing(false);
        setStatusData(json.data);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  // Real-time SSE listener for parent monitor (SOS, journal submission, chat)
  useEffect(() => {
    if (needsPairing || !statusData) return;
    const es = new EventSource("/api/realtime/stream?role=orang_tua");

    es.addEventListener("chat_message", () => {
      setChatSignal((s) => s + 1);
    });
    es.addEventListener("journal_submitted", () => {
      setValidatedFeedback(null);
      fetchStatus();
    });
    es.addEventListener("sos_triggered", () => {
      fetchStatus();
    });
    es.addEventListener("sos_resolved", () => {
      fetchStatus();
    });

    return () => {
      es.close();
    };
  }, [needsPairing, statusData?.studentId, fetchStatus]);

  const handlePair = async (e: React.FormEvent) => {
    e.preventDefault();
    setPairError("");
    const code = pairingCode.trim().toUpperCase();
    if (!code) {
      setPairError("Mohon masukkan kode pairing.");
      return;
    }
    setPairing(true);
    try {
      const res = await fetch("/api/parent/pair", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pairingCode: code, remember }),
      });
      const json = (await res.json()) as { status: string; message?: string };
      if (!res.ok || json.status !== "success") {
        setPairError(json.message ?? "Kode pairing tidak valid.");
        return;
      }
      await fetchStatus();
    } catch {
      setPairError("Gagal menghubungi server.");
    } finally {
      setPairing(false);
    }
  };

  const handleValidate = async (message: string) => {
    setValidating(true);
    try {
      const res = await fetch("/api/parent/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const json = (await res.json()) as {
        status: string;
        newStreak?: number;
      };
      if (res.ok && json.status === "success") {
        setValidatedFeedback(`Pesan terkirim. Streak sekarang ${json.newStreak} hari`);
        setCustomCheer("");
        await fetchStatus();
      }
    } finally {
      setValidating(false);
    }
  };

  const handleResolveSos = async () => {
    const res = await fetch("/api/parent/sos/resolve", { method: "POST" });
    if (res.ok) await fetchStatus();
  };

  const fetchReport = async (m = repMonth, y = repYear) => {
    setLoadingReport(true);
    try {
      const res = await fetch(
        `/api/parent/report?role=orang_tua&month=${m}&year=${y}`
      );
      if (res.ok) {
        const json = (await res.json()) as {
          status: string;
          report?: MonthlyReportData;
        };
        if (json.status === "success" && json.report) {
          setReport(json.report);
        }
      }
    } finally {
      setLoadingReport(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "orang_tua" }),
    });
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--c-muted)]" />
      </div>
    );
  }

  if (needsPairing || !statusData) {
    return (
      <div className="min-h-screen flex flex-col">
        <Navbar mode="public" />

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="kos-card w-full max-w-[400px] p-6 sm:p-8 kos-rise">
            <h1 className="text-2xl font-medium mb-1">Portal orang tua</h1>
            <p className="text-sm text-[var(--c-text-2)] mb-6">
              Masukkan kode pairing yang diberikan anak Anda. Kode ada di
              dashboard mahasiswa, di samping tanggal.
            </p>

            <form onSubmit={handlePair} className="space-y-4">
              {pairError && (
                <div className="px-3 py-2.5 rounded-lg text-[13px] bg-kos-danger/10 text-kos-danger border border-kos-danger/20">
                  {pairError}
                </div>
              )}

              <label className="kos-ticket w-full h-12 text-base focus-within:border-teal">
                <span className="kos-ticket-label">Kode</span>
                <input
                  type="text"
                  value={pairingCode}
                  onChange={(e) => setPairingCode(e.target.value.toUpperCase())}
                  placeholder="KOS-XXXXXXXX"
                  aria-label="Kode pairing"
                  autoCapitalize="characters"
                  spellCheck={false}
                  className="kos-ticket-code flex-1 min-w-0 bg-transparent outline-none uppercase placeholder:text-[var(--c-muted)]"
                  required
                />
              </label>

              <label className="flex items-center gap-2 text-[13px] text-[var(--c-text-2)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-teal"
                />
                Tetap masuk di perangkat ini
              </label>

              <button type="submit" disabled={pairing} className="btn btn-primary w-full">
                {pairing && <Loader2 className="w-4 h-4 animate-spin" />}
                Hubungkan
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const indicator =
    statusData.colorCode === "green"
      ? { rgb: "var(--accent-rgb)", title: "Aman dan stabil", tag: "tag-ok" }
      : statusData.colorCode === "yellow"
      ? { rgb: "var(--warn-rgb)", title: "Perlu perhatian", tag: "tag-warn" }
      : { rgb: "var(--danger-rgb)", title: "Peringatan dini", tag: "tag-danger" };

  return (
    <div className="min-h-screen flex flex-col pb-24">
      <Navbar mode="parent" onLogout={handleLogout} />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 kos-rise">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-sm text-[var(--c-text-2)] mb-1">Memantau</div>
            <h1 className="text-[28px] sm:text-[32px] leading-tight font-medium">
              {statusData.nama}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm text-[var(--c-text-2)]">
              <span className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-[var(--c-muted)]" strokeWidth={1.5} />
                <span className="font-mono tabular-nums text-[var(--c-text)]">
                  {statusData.currentStreak}
                </span>
                hari beruntun
              </span>
              <span className="kos-ticket h-7 text-xs">
                <span className="kos-ticket-label">Kode</span>
                <span className="kos-ticket-code">{statusData.pairingCode}</span>
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setReportOpen(true);
              fetchReport(repMonth, repYear);
            }}
            className="btn btn-secondary"
          >
            Rapor bulanan
          </button>
        </div>

        {(statusData.needsValidation || validatedFeedback) && (
          <div className="kos-card p-6">
            {validatedFeedback ? (
              <div className="flex items-center gap-3 text-sm">
                <Check className="w-4 h-4 text-teal" strokeWidth={2} />
                {validatedFeedback}
              </div>
            ) : (
              <div className="grid lg:grid-cols-[1fr_1.4fr] gap-6 items-start">
                <div>
                  <span className="tag tag-warn mb-2">Menunggu validasi</span>
                  <h2 className="text-lg font-medium mt-2 mb-1">
                    Jurnal hari ini sudah diisi
                  </h2>
                  <p className="text-[13px] text-[var(--c-text-2)]">
                    Kirim pesan semangat untuk memvalidasi. Streak anak bertambah
                    setelah Anda mengirim.
                  </p>
                </div>

                <div className="space-y-2">
                  {CHEER_OPTIONS.map((msg) => (
                    <button
                      key={msg}
                      type="button"
                      disabled={validating}
                      onClick={() => handleValidate(msg)}
                      className="w-full h-11 px-4 rounded-lg text-left text-sm border border-[var(--c-border)] bg-[var(--c-raised)] hover:border-[var(--c-border-strong)] transition-colors disabled:opacity-50"
                    >
                      {msg}
                    </button>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (customCheer.trim()) handleValidate(customCheer.trim());
                    }}
                    className="flex gap-2 pt-1"
                  >
                    <input
                      type="text"
                      aria-label="Pesan semangat sendiri"
                      value={customCheer}
                      onChange={(e) => setCustomCheer(e.target.value)}
                      placeholder="Atau tulis pesan sendiri"
                      className="kos-input"
                    />
                    <button
                      type="submit"
                      disabled={validating || !customCheer.trim()}
                      className="btn btn-primary flex-shrink-0"
                    >
                      Kirim
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6">
          {/* Main chart: stamina trend */}
          <div className="lg:col-span-8 kos-card p-6">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <div className="text-[15px] font-medium">Stamina 7 hari terakhir</div>
                <div className="kos-meta">
                  Jurnal terakhir{" "}
                  <span className="text-[var(--c-text-2)]">{statusData.lastLog}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono text-xl font-medium tabular-nums">
                  {formatRupiah(statusData.financeWeekly)}
                </div>
                <div className="kos-meta">pengeluaran 7 hari</div>
              </div>
            </div>

            <div className="h-72 w-full">
              {statusData.trend.length === 0 ? (
                <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-[var(--c-border-strong)]">
                  <p className="text-[13px] text-[var(--c-muted)]">
                    Grafik muncul setelah anak mengisi jurnal pertama
                  </p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={statusData.trend} margin={{ top: 8, right: 4, left: -16, bottom: 0 }}>
                    <defs>
                      <linearGradient id="healthFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={colors.accent} stopOpacity={0.18} />
                        <stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={colors.grid} vertical={false} />
                    <XAxis
                      dataKey="tanggal"
                      tick={{ fill: colors.tick, fontSize: 11, fontFamily: "var(--font-mono)" }}
                      axisLine={false}
                      tickLine={false}
                      tickMargin={8}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: colors.tick, fontSize: 11, fontFamily: "var(--font-mono)" }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      cursor={{ stroke: colors.border }}
                      contentStyle={{
                        backgroundColor: colors.surface,
                        border: `1px solid ${colors.border}`,
                        borderRadius: "10px",
                        fontSize: "12px",
                        color: colors.text,
                      }}
                      formatter={(val) => [`${val}%`, "Stamina"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke={colors.accent}
                      strokeWidth={2}
                      fill="url(#healthFill)"
                      activeDot={{ r: 4, fill: colors.accent, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Current condition */}
          <div className="lg:col-span-4 kos-card p-6 flex flex-col">
            <span className="text-[15px] font-medium mb-8">Kondisi saat ini</span>

            <div className="flex-1 flex flex-col items-center text-center">
              <div
                className="w-28 h-28 rounded-full flex items-center justify-center mb-6"
                style={{
                  background: `rgb(${indicator.rgb} / 0.10)`,
                  boxShadow: `inset 0 0 0 1px rgb(${indicator.rgb} / 0.35)`,
                }}
              >
                <div
                  className="w-12 h-12 rounded-full"
                  style={{ background: `rgb(${indicator.rgb})` }}
                />
              </div>
              <h2 className="text-xl font-medium mb-2">{indicator.title}</h2>
              <p className="text-sm text-[var(--c-text-2)] max-w-[28ch] mb-8">
                {statusData.desc}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="btn btn-secondary w-full"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.5} />
              Buka obrolan keluarga
            </button>
          </div>
        </div>
      </main>

      <ChatWidget
        role="orang_tua"
        isOpen={chatOpen}
        onToggle={() => setChatOpen((o) => !o)}
        incomingSignal={chatSignal}
      />

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`Rapor bulanan${report ? ` · ${report.bulan}` : ""}`}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <select
              aria-label="Bulan"
              value={repMonth}
              onChange={(e) => setRepMonth(Number(e.target.value))}
              className="kos-input col-span-2"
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

          <button
            type="button"
            onClick={() => fetchReport(repMonth, repYear)}
            className="btn btn-primary w-full"
          >
            {loadingReport && <Loader2 className="w-4 h-4 animate-spin" />}
            Tampilkan
          </button>

          {report && (
            <dl className="grid grid-cols-2 gap-px rounded-xl overflow-hidden border border-[var(--c-border)] bg-[var(--c-border)]">
              {[
                ["Total pengeluaran", formatRupiah(report.pengeluaran)],
                ["Rata-rata makan", `${report.avgKalori} kkal/hari`],
                ["Rata-rata tidur", `${report.avgSleep} jam/hari`],
                ["Mood dominan", report.dominantMood],
              ].map(([k, v]) => (
                <div key={k} className="p-4 bg-[var(--c-surface)]">
                  <dt className="kos-meta mb-1">{k}</dt>
                  <dd className="font-mono text-[15px] tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Modal>

      {statusData.emergencyStatus && (
        <div
          role="alertdialog"
          aria-labelledby="sos-title"
          className="fixed inset-0 z-[100] sos-flash-bg flex flex-col items-center justify-center text-white text-center p-6"
        >
          <ShieldAlert className="w-14 h-14 mb-6" strokeWidth={1.5} />
          <h1 id="sos-title" className="text-[40px] sm:text-[56px] leading-none font-medium tracking-[-0.02em] mb-3">
            Status darurat
          </h1>
          <p className="text-lg mb-8 opacity-90">
            {statusData.nama} menekan tombol SOS
          </p>
          <div className="p-5 rounded-xl bg-black/20 border border-white/25 max-w-md w-full mb-8 text-left">
            <div className="text-[13px] opacity-80 mb-1">Alasan</div>
            <div className="text-xl font-medium">{statusData.emergencyReason}</div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
            <a
              href={`tel:${statusData.noSos}`}
              className="btn btn-lg flex-1 bg-white text-[#1c1b18] hover:bg-white/90"
            >
              <Phone className="w-4 h-4" strokeWidth={1.5} />
              Telepon sekarang
            </a>
            <button
              type="button"
              onClick={handleResolveSos}
              className="btn btn-lg flex-1 border border-white/60 text-white hover:bg-white/10"
            >
              Tandai sudah aman
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

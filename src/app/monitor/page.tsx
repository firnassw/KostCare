"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Flame,
  Loader2,
  MessageCircle,
  Phone,
  Send,
  ShieldAlert,
  ShieldCheck,
  Wallet,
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
import { formatNumberDots, formatRupiah, parseNumberDots } from "@/lib/utils";

interface ParentStatusData {
  studentId: number;
  nama: string;
  pairingCode: string;
  currentStreak: number;
  colorCode: "green" | "yellow" | "red";
  headline: string;
  desc: string;
  signals: Array<{
    area: string;
    level: "ok" | "warn" | "alert";
    text: string;
  }>;
  suggestedAction: string;
  needsValidation: boolean;
  trend: Array<{ tanggal: string; score: number }>;
  lastLog: string;
  financeWeekly: number;
  financialSummary: {
    saldo: number;
    availableAfterBills: number;
    dailySafeLimit: number;
    projectedRunoutLabel: string;
    budgetHealth: string;
    unpaidBillsTotal: number;
  };
  careRequests: Array<{
    id: number;
    type: string;
    title: string;
    note: string | null;
    amount: number | null;
    status: string;
    parentNote: string | null;
    createdAt: string;
  }>;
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

  const [allowanceOpen, setAllowanceOpen] = useState(false);
  const [allowanceAmountText, setAllowanceAmountText] = useState("");
  const [allowanceNote, setAllowanceNote] = useState("Kiriman uang saku");
  const [sendingAllowance, setSendingAllowance] = useState(false);
  const [respondingReqId, setRespondingReqId] = useState<number | null>(null);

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
    es.addEventListener("care_request_created", () => {
      fetchStatus();
    });
    es.addEventListener("care_request_updated", () => {
      fetchStatus();
    });
    es.addEventListener("finance_updated", () => {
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

  const handleRespondRequest = async (
    id: number,
    action: "fulfill" | "dismiss",
    amount?: number | null
  ) => {
    setRespondingReqId(id);
    try {
      const res = await fetch(`/api/parent/requests/${id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          amount: amount ?? null,
          parentNote:
            action === "fulfill" && amount && amount > 0
              ? "Sudah dicatat kirim ke dompet kos"
              : action === "fulfill"
              ? "Sudah dibaca orang tua"
              : "",
        }),
      });
      if (res.ok) await fetchStatus();
    } finally {
      setRespondingReqId(null);
    }
  };

  const handleSendAllowance = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseNumberDots(allowanceAmountText);
    if (amount <= 0) return;
    setSendingAllowance(true);
    try {
      const res = await fetch("/api/parent/allowance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          note: allowanceNote.trim() || "Kiriman uang saku",
        }),
      });
      if (res.ok) {
        setAllowanceAmountText("");
        setAllowanceOpen(false);
        await fetchStatus();
      }
    } finally {
      setSendingAllowance(false);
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
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-[var(--color-muted)]" />
      </div>
    );
  }

  if (needsPairing || !statusData) {
    return (
      <div className="min-h-dvh flex flex-col">
        <Navbar mode="public" />

        <main className="flex-1 container py-10 sm:py-16 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 hidden lg:block space-y-6">
            <div className="relative max-w-sm">
              <div
                className="absolute inset-0 -translate-x-3 translate-y-3 rounded-[20px] border-2 border-[#252122] rotate-2"
                style={{ backgroundColor: "var(--pop-mint)" }}
                aria-hidden="true"
              />
              <figure className="relative jw-photo-frame rotate-2 aspect-[4/3]">
                <img
                  src="/assets/parent-care.jpg"
                  alt="Orang tua tersenyum tenang memantau kabar anak lewat ponsel"
                  width={800}
                  height={600}
                  className="w-full h-full object-cover"
                />
              </figure>
            </div>

            <div className="pt-2 space-y-3">
              <span
                className="jw-sticker-tag -rotate-1 border-2 border-[#252122]"
                style={{ backgroundColor: "var(--pop-yellow)" }}
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={2.2} />
                Pantauan keluarga real-time
              </span>
              <h2 className="font-display text-4xl text-kos-text">
                Pantau kondisi anak kos tanpa mengganggu privasinya.
              </h2>
              <p className="text-sm font-medium text-[var(--color-ink-2)] leading-relaxed">
                Masukkan kode pairing delapan karakter dari halaman mahasiswa. Anda akan melihat analisis tidur, mood, asupan makan, ketahanan uang saku, dan menerima kabar atau SOS secara langsung.
              </p>
              <div className="kos-ticket h-10 text-xs">
                <span className="kos-ticket-label">Format kode</span>
                <span className="kos-ticket-code">KOS-XXXXXXXX</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 max-w-xl w-full lg:ml-auto kos-card p-6 sm:p-9 kos-rise">
            <h1 className="font-display text-4xl text-kos-text mb-1">
              Portal orang tua
            </h1>
            <p className="text-sm text-[var(--color-ink-2)] mb-6">
              Masukkan kode pairing yang diberikan anak Anda.
            </p>

            <form onSubmit={handlePair} className="space-y-4">
              {pairError && (
                <div role="alert" className="px-4 py-3 rounded-[12px] text-sm font-semibold bg-[var(--pop-orange)] text-[#fafafa] border-2 border-[#252122]">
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
                  className="kos-ticket-code flex-1 min-w-0 bg-transparent outline-none uppercase placeholder:text-[var(--color-muted)]"
                  required
                />
              </label>

              <label className="flex items-center gap-2.5 text-sm text-[var(--color-ink-2)] cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-[#252122]"
                />
                Tetap masuk di perangkat ini
              </label>

              <button type="submit" disabled={pairing} className="btn btn-primary btn-lg w-full">
                {pairing && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
                Hubungkan sekarang
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const indicator =
    statusData.colorCode === "green"
      ? {
          rgb: "var(--accent-rgb)",
          Icon: ShieldCheck,
          cardClass: "kos-card-tinted",
        }
      : statusData.colorCode === "yellow"
      ? {
          rgb: "var(--warm-rgb)",
          Icon: AlertTriangle,
          cardClass: "kos-card-warm",
        }
      : {
          rgb: "var(--danger-rgb)",
          Icon: ShieldAlert,
          cardClass: "kos-card border-kos-danger/40",
        };
  const StatusIcon = indicator.Icon;
  const openRequests = statusData.careRequests.filter((r) => r.status === "open");

  return (
    <div className="min-h-dvh flex flex-col pb-24">
      <Navbar mode="parent" onLogout={handleLogout} />

      <main className="flex-1 container py-8 sm:py-10 space-y-6 kos-rise">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--color-rule)]">
          <div>
            <h1 className="font-display text-[32px] sm:text-[38px] leading-[1.06] font-bold text-kos-text">
              {statusData.nama}
            </h1>
            <p className="text-sm text-[var(--color-ink-2)] mt-1">
              Status harian dan pantauan keluarga
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
              <span className="tag tag-warn">
                <Flame className="w-3.5 h-3.5" strokeWidth={2} />
                <span className="dose-register-label">{statusData.currentStreak}</span>
                <span>hari beruntun</span>
              </span>
              <span className="kos-ticket h-8 text-xs">
                <span className="kos-ticket-label">Kode</span>
                <span className="kos-ticket-code">{statusData.pairingCode}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setAllowanceOpen(true)}
              className="btn btn-primary"
            >
              <Wallet className="w-4 h-4" />
              Catat kiriman uang
            </button>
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
        </div>

        {/* Open Care Requests from Student (non-SOS) */}
        {openRequests.length > 0 && (
          <div className="kos-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="font-display text-2xl text-kos-text">
                Permintaan dan kabar butuh respons ({openRequests.length})
              </h2>
              <span className="tag tag-warn">Menunggu rumah</span>
            </div>

            <div className="divide-y-2 divide-[var(--color-rule)]">
              {openRequests.map((req) => (
                <div
                  key={req.id}
                  className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-bold text-kos-text">{req.title}</div>
                    {req.note && (
                      <div className="text-xs text-[var(--color-ink-2)] mt-0.5">{req.note}</div>
                    )}
                    {req.amount && req.amount > 0 && (
                      <div className="text-xs text-amber-warm font-semibold mt-1">
                        Perkiraan nominal: <span className="dose-register-label">{formatRupiah(req.amount)}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 flex-shrink-0">
                    {req.type === "kiriman" && req.amount && req.amount > 0 ? (
                      <button
                        type="button"
                        disabled={respondingReqId === req.id}
                        onClick={() => handleRespondRequest(req.id, "fulfill", req.amount)}
                        className="btn btn-primary btn-sm whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Kirim dan catat
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={respondingReqId === req.id}
                        onClick={() => handleRespondRequest(req.id, "fulfill")}
                        className="btn btn-primary btn-sm whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Tandai direspons
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={respondingReqId === req.id}
                      onClick={() => handleRespondRequest(req.id, "dismiss")}
                      className="btn btn-ghost btn-sm"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(statusData.needsValidation || validatedFeedback) && (
          <div className="kos-card-warm p-5 sm:p-6">
            {validatedFeedback ? (
              <div className="flex items-center gap-3 text-sm font-bold text-[#252122]">
                <Check className="w-4 h-4" strokeWidth={2.5} />
                {validatedFeedback}
              </div>
            ) : (
              <div className="grid lg:grid-cols-[1fr_1.4fr] gap-6 items-start">
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <h2 className="font-display text-2xl text-[#252122]">
                      Jurnal hari ini sudah diisi
                    </h2>
                    <span className="tag tag-ok">Perlu validasi</span>
                  </div>
                  <p className="text-sm font-medium text-[#252122]/85">
                    Kirim pesan semangat untuk memvalidasi. Streak anak bertambah setelah Anda mengirim.
                  </p>
                </div>

                <div className="space-y-2">
                  {CHEER_OPTIONS.map((msg) => (
                    <button
                      key={msg}
                      type="button"
                      disabled={validating}
                      onClick={() => handleValidate(msg)}
                      className="w-full min-h-[46px] px-4 rounded-full text-left text-sm font-semibold border-2 border-[#252122] bg-[#fbf8f5] text-[#252122] hover:bg-[#91ceef] transition-colors disabled:opacity-50"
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
                      className="btn btn-mint flex-shrink-0"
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
          <div className="lg:col-span-7 kos-card p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-[15px] font-semibold">Stamina 7 hari terakhir</div>
                <div className="kos-meta">
                  Jurnal terakhir{" "}
                  <span className="text-[var(--c-text-2)]">{statusData.lastLog}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-xl font-bold tabular-nums">
                  {formatRupiah(statusData.financeWeekly)}
                </div>
                <div className="kos-meta">pengeluaran 7 hari</div>
              </div>
            </div>

            <div className="h-64 w-full">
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
                        <stop offset="0%" stopColor={colors.accent} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke={colors.grid} vertical={false} />
                    <XAxis
                      dataKey="tanggal"
                      tick={{ fill: colors.tick, fontSize: 12, fontFamily: "var(--font-outlier)" }}
                      axisLine={false}
                      tickLine={false}
                      tickMargin={8}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: colors.tick, fontSize: 12, fontFamily: "var(--font-outlier)" }}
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
                      strokeWidth={2.2}
                      fill="url(#healthFill)"
                      activeDot={{ r: 4.5, fill: colors.accent, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Parent financial runway snapshot */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[var(--c-border)]">
              <div>
                <div className="kos-meta">Saldo bersih</div>
                <div className="font-mono text-sm font-semibold tabular-nums mt-0.5">
                  {formatRupiah(statusData.financialSummary.availableAfterBills)}
                </div>
              </div>
              <div>
                <div className="kos-meta">Jatah aman/hari</div>
                <div className="font-mono text-sm font-semibold tabular-nums text-teal mt-0.5">
                  {formatRupiah(statusData.financialSummary.dailySafeLimit)}
                </div>
              </div>
              <div>
                <div className="kos-meta">Ketahanan</div>
                <div className="text-xs font-medium mt-0.5">
                  {statusData.financialSummary.projectedRunoutLabel}
                </div>
              </div>
            </div>
          </div>

          {/* Multi-signal Condition Breakdown (hairline divided inside single card, zero nested cards) */}
          <div className={`${indicator.cardClass} lg:col-span-5 p-6 flex flex-col`}>
            <div className="flex items-center justify-between mb-4">
              <span className="font-display text-base font-bold text-kos-text">Analisis kondisi saat ini</span>
              <StatusIcon
                className="w-5 h-5 flex-shrink-0"
                style={{ color: `rgb(${indicator.rgb})` }}
                strokeWidth={1.8}
              />
            </div>

            <h2 className="font-display text-2xl font-bold text-kos-text mb-1.5">{statusData.headline}</h2>
            <p className="text-sm text-[var(--color-ink-2)] mb-5">{statusData.desc}</p>

            <div className="divide-y divide-[var(--color-rule)] border-y border-[var(--color-rule)] mb-5 flex-1">
              {statusData.signals.map((sig, idx) => {
                const tagCls =
                  sig.level === "ok"
                    ? "tag-ok"
                    : sig.level === "warn"
                    ? "tag-warn"
                    : "tag-danger";
                return (
                  <div
                    key={`${sig.area}-${idx}`}
                    className="py-3 flex items-start gap-3"
                  >
                    <span className={`tag ${tagCls} capitalize flex-shrink-0`}>{sig.area}</span>
                    <span className="text-sm text-[var(--color-ink-2)] leading-relaxed">
                      {sig.text}
                    </span>
                  </div>
                );
              })}
            </div>

            <p className="text-xs text-[var(--color-muted)] mb-4">
              Saran: {statusData.suggestedAction}
            </p>

            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="btn btn-secondary w-full"
            >
              <MessageCircle className="w-4 h-4" strokeWidth={1.75} />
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

      {/* Send Allowance Modal */}
      <Modal
        open={allowanceOpen}
        onClose={() => setAllowanceOpen(false)}
        title="Catat kiriman uang saku"
      >
        <form onSubmit={handleSendAllowance} className="space-y-4">
          <p className="text-[13px] text-[var(--c-text-2)] -mt-1">
            Nominal yang dicatat langsung masuk sebagai pemasukan di Dompet Kos {statusData.nama}.
          </p>
          <div>
            <label className="kos-label" htmlFor="allowanceNominal">
              Nominal kiriman
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-[var(--c-muted)]">
                Rp
              </span>
              <input
                id="allowanceNominal"
                type="text"
                inputMode="numeric"
                value={allowanceAmountText}
                onChange={(e) => setAllowanceAmountText(formatNumberDots(e.target.value))}
                placeholder="500.000"
                className="kos-input pl-10 font-mono tabular-nums"
                required
              />
            </div>
          </div>
          <div>
            <label className="kos-label" htmlFor="allowanceNote">
              Keterangan
            </label>
            <input
              id="allowanceNote"
              type="text"
              value={allowanceNote}
              onChange={(e) => setAllowanceNote(e.target.value)}
              className="kos-input"
            />
          </div>
          <button type="submit" disabled={sendingAllowance} className="btn btn-primary w-full whitespace-nowrap">
            {sendingAllowance && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            Catat ke dompet anak
          </button>
        </form>
      </Modal>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title={`Rapor bulanan${report ? `, ${report.bulan}` : ""}`}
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
              className="kos-input dose-register-label"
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
            {loadingReport && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            Tampilkan
          </button>

          {report && (
            <dl className="grid grid-cols-2 gap-px rounded-[10px] overflow-hidden border border-[var(--color-rule)] bg-[var(--color-rule)]">
              {[
                ["Total pengeluaran", formatRupiah(report.pengeluaran), true],
                ["Rata-rata makan", `${report.avgKalori} kkal/hari`, true],
                ["Rata-rata tidur", `${report.avgSleep} jam/hari`, true],
                ["Mood dominan", report.dominantMood, false],
              ].map(([k, v, isNum]) => (
                <div key={String(k)} className="p-4 bg-[var(--color-surface)]">
                  <dt className="text-xs text-[var(--color-muted)] mb-1">{k}</dt>
                  <dd className={`${isNum ? "dose-register-label" : ""} text-sm font-medium text-kos-text`}>
                    {v}
                  </dd>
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
          className="fixed inset-0 z-[500] sos-flash-bg flex flex-col items-center justify-center text-[var(--color-error-ink)] text-center p-6"
        >
          <ShieldAlert className="w-14 h-14 mb-6" strokeWidth={1.75} />
          <h1 id="sos-title" className="font-display text-[40px] sm:text-[56px] leading-none font-bold tracking-[-0.02em] mb-3">
            Status darurat
          </h1>
          <p className="text-lg mb-8 opacity-95">
            {statusData.nama} menekan tombol SOS
          </p>
          <div className="p-5 rounded-[12px] bg-[var(--shadow-ink)]/35 border border-[var(--color-error-ink)]/35 max-w-md w-full mb-8 text-left">
            <div className="text-xs opacity-90 mb-1">Alasan</div>
            <div className="text-xl font-semibold">{statusData.emergencyReason}</div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-md">
            <a
              href={`tel:${statusData.noSos}`}
              className="btn btn-lg flex-1 bg-[var(--color-surface)] text-kos-text"
            >
              <Phone className="w-4 h-4" strokeWidth={1.75} />
              Telepon sekarang
            </a>
            <button
              type="button"
              onClick={handleResolveSos}
              className="btn btn-lg flex-1 border border-[var(--color-error-ink)]/70 text-[var(--color-error-ink)]"
            >
              Tandai sudah aman
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

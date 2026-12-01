"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BellRing, CheckCircle2, Loader2, Sparkles, Trash2 } from "lucide-react";
import { ChatWidget } from "@/components/shared/chat-widget";
import { Modal } from "@/components/shared/modal";
import { Navbar } from "@/components/shared/navbar";
import { StaminaCard, StudentHeader } from "@/components/student/character-card";
import { DailyJournal } from "@/components/student/daily-journal";
import { NutritionCard } from "@/components/student/nutrition-card";
import { TodoCard } from "@/components/student/todo-card";
import type { StudentBootstrapData } from "@/components/student/types";
import { WalletCard } from "@/components/student/wallet-card";
import { formatNumberDots, formatRupiah, parseNumberDots } from "@/lib/utils";

const SOS_REASONS = [
  "Kondisi medis (sakit parah, butuh dokter)",
  "Keamanan (ada bahaya atau kejahatan)",
  "Urgensi lain (butuh bantuan segera)",
];

const CARE_PRESETS = [
  { type: "kiriman" as const, title: "Minta kiriman uang makan", defaultAmount: "200.000" },
  { type: "kiriman" as const, title: "Bayar sewa kos / token listrik", defaultAmount: "500.000" },
  { type: "kesehatan" as const, title: "Lagi kurang enak badan, butuh istirahat", defaultAmount: "" },
  { type: "kabar" as const, title: "Lagi banyak tugas kuliah minggu ini", defaultAmount: "" },
];

export default function StudentDashboardPage() {
  const router = useRouter();
  const [data, setData] = useState<StudentBootstrapData | null>(null);
  const [loading, setLoading] = useState(true);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatSignal, setChatSignal] = useState(0);

  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [sosReason, setSosReason] = useState(SOS_REASONS[0]);
  const [sendingSos, setSendingSos] = useState(false);

  const [careOpen, setCareOpen] = useState(false);
  const [careType, setCareType] = useState<"kiriman" | "kesehatan" | "kabar">("kiriman");
  const [careTitle, setCareTitle] = useState("");
  const [careAmountText, setCareAmountText] = useState("");
  const [careNote, setCareNote] = useState("");
  const [sendingCare, setSendingCare] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [editNama, setEditNama] = useState("");
  const [editNoSos, setEditNoSos] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [cycleModalOpen, setCycleModalOpen] = useState(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [quickIncomeText, setQuickIncomeText] = useState("");
  const [quickRentText, setQuickRentText] = useState("");
  const [quickRentDay, setQuickRentDay] = useState("1");
  const [savingQuick, setSavingQuick] = useState(false);
  const [quickDismissed, setQuickDismissed] = useState(false);

  const [validatedPopup, setValidatedPopup] = useState<{
    message: string;
    streak: number;
  } | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch("/api/student/bootstrap");
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (!res.ok) return;
      const json = (await res.json()) as {
        status: string;
        data?: StudentBootstrapData;
      };
      if (json.status === "success" && json.data) {
        setData(json.data);
        setEditNama(json.data.user.nama);
        setEditNoSos(json.data.user.noSos ?? "");
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  useEffect(() => {
    const es = new EventSource("/api/realtime/stream?role=mahasiswa");

    es.addEventListener("chat_message", () => {
      setChatSignal((s) => s + 1);
    });

    es.addEventListener("journal_validated", (evt) => {
      try {
        const parsed = JSON.parse(evt.data) as {
          data?: { newStreak?: number; parentMessage?: string };
        };
        setValidatedPopup({
          message: parsed.data?.parentMessage ?? "Semangat terus ya",
          streak: parsed.data?.newStreak ?? 1,
        });
      } catch {
        // ignore parse error
      }
      fetchBootstrap();
    });

    es.addEventListener("sos_resolved", () => {
      fetchBootstrap();
    });
    es.addEventListener("care_request_updated", () => {
      fetchBootstrap();
    });
    es.addEventListener("finance_updated", () => {
      fetchBootstrap();
    });

    return () => {
      es.close();
    };
  }, [fetchBootstrap]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "mahasiswa" }),
    });
    router.push("/");
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: editNama,
          noSos: editNoSos || null,
          password: editPassword,
        }),
      });
      if (res.ok) {
        setEditPassword("");
        setProfileOpen(false);
        await fetchBootstrap();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleTriggerSos = async () => {
    setSendingSos(true);
    try {
      const res = await fetch("/api/student/sos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: sosReason }),
      });
      if (res.ok) {
        setSosModalOpen(false);
        await fetchBootstrap();
      }
    } finally {
      setSendingSos(false);
    }
  };

  const handleSendCareRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!careTitle.trim()) return;
    setSendingCare(true);
    try {
      const amount =
        careType === "kiriman" ? parseNumberDots(careAmountText) : null;
      const res = await fetch("/api/student/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: careType,
          title: careTitle.trim(),
          note: careNote.trim(),
          amount: amount && amount > 0 ? amount : null,
        }),
      });
      if (res.ok) {
        setCareTitle("");
        setCareAmountText("");
        setCareNote("");
        await fetchBootstrap();
      }
    } finally {
      setSendingCare(false);
    }
  };

  const handleDeleteRequest = async (id: number) => {
    const res = await fetch(`/api/student/requests/${id}`, { method: "DELETE" });
    if (res.ok) await fetchBootstrap();
  };

  const handleLogCycle = async () => {
    const res = await fetch("/api/student/cycle", { method: "POST" });
    if (res.ok) {
      await fetchBootstrap();
      notify("Siklus tercatat secara privat.");
    }
  };

  const handleQuickSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const income = parseNumberDots(quickIncomeText);
    const rent = parseNumberDots(quickRentText);
    if (income <= 0 && rent <= 0) return;

    setSavingQuick(true);
    try {
      if (income > 0) {
        await fetch("/api/student/finances", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jenis: "pemasukan",
            category: "kiriman",
            nominal: income,
            keterangan: "Saldo / Uang saku bulan ini",
          }),
        });
      }
      if (rent > 0) {
        await fetch("/api/student/bills", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: "Sewa kamar kos",
            amount: rent,
            dueDay: Number(quickRentDay) || 1,
            isRecurring: true,
          }),
        });
      }
      setQuickIncomeText("");
      setQuickRentText("");
      setQuickDismissed(true);
      await fetchBootstrap();
      notify("Setup selesai! Jatah aman harianmu sudah aktif.");
    } finally {
      setSavingQuick(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="w-6 h-6 motion-safe:animate-spin text-[var(--color-muted)]" />
      </div>
    );
  }

  const openRequestsCount = data.careRequests.filter((r) => r.status === "open").length;
  const showQuickSetup =
    !quickDismissed && data.finances.totalIn === 0 && data.finances.bills.length === 0;

  return (
    <div className="min-h-dvh flex flex-col pb-24">
      <Navbar
        mode="student"
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={handleLogout}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed top-20 right-4 sm:right-6 z-[500] px-4 py-2.5 rounded-[12px] bg-[var(--color-surface)] border border-teal/40 shadow-[var(--shadow-lift)] flex items-center gap-2 text-xs font-semibold text-kos-text kos-rise"
        >
          <CheckCircle2 className="w-4 h-4 text-teal flex-shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <main className="flex-1 container py-8 sm:py-10 space-y-6 kos-rise">
        <StudentHeader
          user={data.user}
          cyclePrediction={data.cyclePrediction}
          onLogCycle={handleLogCycle}
          onOpenCycleModal={() => setCycleModalOpen(true)}
          onOpenCareRequest={() => setCareOpen(true)}
          openRequestsCount={openRequestsCount}
        />

        {/* Today's Quick Status Strip */}
        <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-rule)] rounded-[14px] border border-[var(--color-rule)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] overflow-hidden">
          <a
            href="#section-jurnal"
            className="px-5 py-3.5 hover:bg-[var(--color-paper-2)] transition-colors flex items-center justify-between gap-3"
          >
            <span className="text-sm text-[var(--color-ink-2)]">Jurnal hari ini</span>
            <span className={`tag ${data.journal.isValidated ? "tag-ok" : data.journal.hasLog ? "tag-warn" : "tag-danger"}`}>
              {data.journal.isValidated ? "Valid" : data.journal.hasLog ? "Menunggu" : "Isi sekarang"}
            </span>
          </a>
          <a
            href="#section-makan"
            className="px-5 py-3.5 hover:bg-[var(--color-paper-2)] transition-colors flex items-center justify-between gap-3"
          >
            <span className="text-sm text-[var(--color-ink-2)]">Asupan hari ini</span>
            <span className="text-xs font-semibold text-teal whitespace-nowrap">
              <span className="dose-register-label">{data.nutrition.consumed} / {data.nutrition.target}</span> kkal
            </span>
          </a>
          <a
            href="#section-dompet"
            className="px-5 py-3.5 hover:bg-[var(--color-paper-2)] transition-colors flex items-center justify-between gap-3"
          >
            <span className="text-sm text-[var(--color-ink-2)]">Jatah aman hari ini</span>
            {data.finances.totalIn > 0 ? (
              <span className="dose-register-label text-xs font-semibold text-kos-text">
                {formatRupiah(data.finances.plan.dailySafeLimit)}
              </span>
            ) : (
              <span className="text-xs font-medium text-[var(--color-muted)]">
                Belum diset
              </span>
            )}
          </a>
        </div>

        {/* 1-Minute Quick Start Onboarding for New Users */}
        {showQuickSetup && (
          <div className="kos-card-warm p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-2xl text-[#252122] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 flex-shrink-0" />
                  Atur uang saku dan sewa kos agar Jatah Aman aktif
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setQuickDismissed(true)}
                className="btn btn-secondary btn-sm text-xs"
              >
                Lewati dulu
              </button>
            </div>

            <form onSubmit={handleQuickSetup} className="grid sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-4">
                <label className="block text-xs font-bold text-[#252122] mb-1.5" htmlFor="quickIncome">
                  Uang saku / saldo awal bulan ini
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-muted)]">
                    Rp
                  </span>
                  <input
                    id="quickIncome"
                    type="text"
                    inputMode="numeric"
                    value={quickIncomeText}
                    onChange={(e) => setQuickIncomeText(formatNumberDots(e.target.value))}
                    placeholder="1.500.000"
                    className="kos-input pl-9 dose-register-label"
                  />
                </div>
              </div>
              <div className="sm:col-span-4">
                <label className="block text-xs font-bold text-[#252122] mb-1.5" htmlFor="quickRent">
                  Sewa kos bulanan (opsional)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[var(--color-muted)]">
                    Rp
                  </span>
                  <input
                    id="quickRent"
                    type="text"
                    inputMode="numeric"
                    value={quickRentText}
                    onChange={(e) => setQuickRentText(formatNumberDots(e.target.value))}
                    placeholder="750.000"
                    className="kos-input pl-9 dose-register-label"
                  />
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#252122] mb-1.5" htmlFor="quickRentDay">
                  Tgl bayar
                </label>
                <input
                  id="quickRentDay"
                  type="number"
                  min={1}
                  max={31}
                  value={quickRentDay}
                  onChange={(e) => setQuickRentDay(e.target.value)}
                  className="kos-input dose-register-label text-center"
                />
              </div>
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={savingQuick || (!quickIncomeText && !quickRentText)}
                  className="btn btn-mint w-full"
                >
                  {savingQuick ? <Loader2 className="w-4 h-4 motion-safe:animate-spin" /> : "Aktifkan"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-6 pt-1">
          <div className="lg:col-span-4">
            <StaminaCard
              streak={data.user.currentStreak}
              stamina={data.journal.stamina}
              hasLog={data.journal.hasLog}
            />
          </div>
          <div className="lg:col-span-8">
            <DailyJournal journal={data.journal} onSaved={fetchBootstrap} />
          </div>
        </div>

        <NutritionCard
          nutrition={data.nutrition}
          defaultGender={data.user.gender}
          onUpdated={fetchBootstrap}
          onNotify={notify}
        />

        <WalletCard
          finances={data.finances}
          onUpdated={fetchBootstrap}
          onNotify={notify}
          chartAside={
            <TodoCard
              todos={data.todos}
              bills={data.finances.bills}
              onUpdated={fetchBootstrap}
              onNotify={notify}
            />
          }
        />
      </main>

      <button
        type="button"
        onClick={() => setSosModalOpen(true)}
        aria-label="Tombol darurat SOS"
        className={`fixed bottom-6 left-6 z-[300] btn rounded-full shadow-[var(--shadow-lift)] ${
          data.activeSos
            ? "btn-danger"
            : "btn-secondary text-kos-danger border-kos-danger/40"
        }`}
      >
        {data.activeSos ? (
          <>
            <span className="relative flex w-2 h-2">
              <span className="absolute inset-0 rounded-full bg-kos-danger motion-safe:animate-ping opacity-75" />
              <span className="relative w-2 h-2 rounded-full bg-kos-danger" />
            </span>
            SOS aktif
          </>
        ) : (
          <>
            <BellRing className="w-4 h-4" strokeWidth={1.75} />
            SOS
          </>
        )}
      </button>

      <ChatWidget
        role="mahasiswa"
        isOpen={chatOpen}
        onToggle={() => setChatOpen((o) => !o)}
        incomingSignal={chatSignal}
      />

      {/* Non-SOS Care Request & Kabar Modal */}
      <Modal
        open={careOpen}
        onClose={() => setCareOpen(false)}
        title="Kabar & Kebutuhan Kos (Non-SOS)"
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-5">
          <p className="text-[13px] text-[var(--c-text-2)] -mt-1">
            Kirim kebutuhan uang saku atau kabar kondisi ringan ke orang tua tanpa memicu alarm darurat merah.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {CARE_PRESETS.map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => {
                  setCareType(p.type);
                  setCareTitle(p.title);
                  setCareAmountText(p.defaultAmount);
                }}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--c-raised)] border border-[var(--c-border)] hover:border-teal/50 transition"
              >
                {p.title}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendCareRequest} className="space-y-3">
            <div className="seg grid-cols-3">
              {(
                [
                  ["kiriman", "Minta kiriman"],
                  ["kesehatan", "Kondisi fisik"],
                  ["kabar", "Kabar biasa"],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  data-active={careType === k}
                  onClick={() => setCareType(k)}
                  className="seg-item"
                >
                  {lbl}
                </button>
              ))}
            </div>

            <div>
              <label className="kos-label" htmlFor="careTitle">
                Judul kabar / kebutuhan
              </label>
              <input
                id="careTitle"
                type="text"
                value={careTitle}
                onChange={(e) => setCareTitle(e.target.value)}
                placeholder="Contoh: Bayar listrik kos minggu ini"
                className="kos-input"
                required
              />
            </div>

            {careType === "kiriman" && (
              <div>
                <label className="kos-label" htmlFor="careAmount">
                  Perkiraan nominal (opsional)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[13px] text-[var(--c-muted)]">
                    Rp
                  </span>
                  <input
                    id="careAmount"
                    type="text"
                    inputMode="numeric"
                    value={careAmountText}
                    onChange={(e) => setCareAmountText(formatNumberDots(e.target.value))}
                    placeholder="250.000"
                    className="kos-input pl-10 font-mono tabular-nums"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="kos-label" htmlFor="careNote">
                Catatan tambahan (opsional)
              </label>
              <input
                id="careNote"
                type="text"
                value={careNote}
                onChange={(e) => setCareNote(e.target.value)}
                placeholder="Penjelasan singkat untuk orang tua"
                className="kos-input"
              />
            </div>

            <button type="submit" disabled={sendingCare} className="btn btn-primary w-full whitespace-nowrap">
              {sendingCare && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Kirim ke orang tua
            </button>
          </form>

          {data.careRequests.length > 0 && (
            <div className="pt-4 border-t border-[var(--c-border)] space-y-2">
              <div className="kos-label mb-1">Riwayat kabar &amp; permintaan</div>
              <ul className="divide-y divide-[var(--c-border)] max-h-44 overflow-y-auto">
                {data.careRequests.map((req) => (
                  <li key={req.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{req.title}</div>
                      <div className="kos-meta">
                        {req.amount ? `${formatRupiah(req.amount)} · ` : ""}
                        {req.status === "fulfilled"
                          ? `Dipenuhi${req.parentNote ? `: "${req.parentNote}"` : ""}`
                          : req.status === "dismissed"
                          ? "Ditutup orang tua"
                          : "Menunggu respons orang tua"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <span
                        className={`tag ${
                          req.status === "fulfilled"
                            ? "tag-ok"
                            : req.status === "open"
                            ? "tag-warn"
                            : ""
                        }`}
                      >
                        {req.status === "fulfilled"
                          ? "Selesai"
                          : req.status === "open"
                          ? "Aktif"
                          : "Ditutup"}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(req.id)}
                        aria-label="Hapus permintaan"
                        className="btn btn-ghost btn-icon w-7 h-7"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Modal>

      <Modal open={profileOpen} onClose={() => setProfileOpen(false)} title="Profil">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="kos-label" htmlFor="editNama">Nama</label>
            <input
              id="editNama"
              type="text"
              value={editNama}
              onChange={(e) => setEditNama(e.target.value)}
              className="kos-input"
              required
            />
          </div>
          <div>
            <label className="kos-label" htmlFor="editNoSos">Nomor kontak darurat</label>
            <input
              id="editNoSos"
              type="tel"
              value={editNoSos}
              onChange={(e) => setEditNoSos(e.target.value)}
              placeholder="+62 812 3456 7890"
              className="kos-input font-mono"
            />
          </div>
          <div>
            <label className="kos-label" htmlFor="editPassword">
              Password baru <span className="text-[var(--c-muted)] font-normal">(opsional)</span>
            </label>
            <input
              id="editPassword"
              type="password"
              autoComplete="new-password"
              value={editPassword}
              onChange={(e) => setEditPassword(e.target.value)}
              placeholder="Kosongkan jika tidak diganti"
              className="kos-input"
            />
          </div>
          <button type="submit" disabled={savingProfile} className="btn btn-primary w-full">
            {savingProfile && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
            Simpan perubahan
          </button>
        </form>
      </Modal>

      <Modal
        open={sosModalOpen}
        onClose={() => setSosModalOpen(false)}
        title="Alarm darurat"
      >
        {data.activeSos ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-kos-danger flex-shrink-0 mt-0.5" strokeWidth={1.6} />
              <p className="text-sm">
                Alarm SOS sedang aktif dan sudah muncul di portal orang tua
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[var(--c-raised)] border border-[var(--c-border)]">
              <div className="kos-meta mb-1">Alasan</div>
              <div className="text-sm">{data.activeSos.reason}</div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-[13px] text-[var(--c-text-2)]">
              Orang tuamu langsung menerima peringatan layar penuh
            </p>
            <div role="radiogroup" className="space-y-2">
              {SOS_REASONS.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={sosReason === r}
                  onClick={() => setSosReason(r)}
                  className={`w-full h-11 px-4 rounded-xl text-left text-sm border transition-colors ${
                    sosReason === r
                      ? "border-kos-danger/60 bg-kos-danger/10 text-[var(--c-text)]"
                      : "border-[var(--c-border)] bg-[var(--c-raised)] text-[var(--c-text-2)] hover:text-[var(--c-text)]"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={sendingSos}
              onClick={handleTriggerSos}
              className="btn btn-danger btn-lg w-full"
            >
              {sendingSos && <Loader2 className="w-4 h-4 motion-safe:animate-spin" />}
              Kirim SOS sekarang
            </button>
          </div>
        )}
      </Modal>

      <Modal
        open={cycleModalOpen}
        onClose={() => setCycleModalOpen(false)}
        title="Prediksi siklus"
      >
        {data.cyclePrediction && data.cyclePrediction.hasData ? (
          <div className="space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="kos-meta">Terakhir dicatat</span>
              <span className="font-mono text-sm tabular-nums">{data.cyclePrediction.lastCycle}</span>
            </div>
            <div className="p-5 rounded-xl bg-[var(--c-raised)] border border-[var(--c-border)]">
              <div className="kos-meta mb-2">Perkiraan bulan depan</div>
              <div className="font-mono text-lg font-medium tabular-nums">
                {data.cyclePrediction.nextStart} - {data.cyclePrediction.nextEnd}
              </div>
            </div>
            <p className="kos-meta">Perkiraan memakai rata-rata siklus 28 hari</p>
          </div>
        ) : (
          <p className="text-sm text-[var(--c-text-2)] py-2">
            Belum ada data siklus. Tekan Catat siklus di hari pertamamu.
          </p>
        )}
      </Modal>

      <Modal
        open={Boolean(validatedPopup)}
        onClose={() => setValidatedPopup(null)}
        title="Pesan dari orang tua"
      >
        {validatedPopup && (
          <div className="space-y-5">
            <div className="px-4 py-3 rounded-xl rounded-bl-sm bg-[var(--c-raised)] text-[15px]">
              {validatedPopup.message}
            </div>
            <div className="flex items-baseline justify-between">
              <span className="kos-meta">Jurnal divalidasi, streak sekarang</span>
              <span className="font-mono text-lg tabular-nums">
                {validatedPopup.streak} hari
              </span>
            </div>
            <button
              type="button"
              onClick={() => setValidatedPopup(null)}
              className="btn btn-primary w-full"
            >
              Terima kasih
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

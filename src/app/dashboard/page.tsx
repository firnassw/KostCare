"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BellRing, Loader2 } from "lucide-react";
import { ChatWidget } from "@/components/shared/chat-widget";
import { Modal } from "@/components/shared/modal";
import { Navbar } from "@/components/shared/navbar";
import { StaminaCard, StudentHeader } from "@/components/student/character-card";
import { DailyJournal } from "@/components/student/daily-journal";
import { NutritionCard } from "@/components/student/nutrition-card";
import { TodoCard } from "@/components/student/todo-card";
import type { StudentBootstrapData } from "@/components/student/types";
import { WalletCard } from "@/components/student/wallet-card";

const SOS_REASONS = [
  "Kondisi medis (sakit parah, butuh dokter)",
  "Keamanan (ada bahaya atau kejahatan)",
  "Urgensi lain (butuh bantuan segera)",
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

  const [profileOpen, setProfileOpen] = useState(false);
  const [editNama, setEditNama] = useState("");
  const [editNoSos, setEditNoSos] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [cycleModalOpen, setCycleModalOpen] = useState(false);

  const [validatedPopup, setValidatedPopup] = useState<{
    message: string;
    streak: number;
  } | null>(null);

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

  // Real-time SSE listener for instant parent validation, SOS resolution, and chat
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

  const handleLogCycle = async () => {
    const res = await fetch("/api/student/cycle", { method: "POST" });
    if (res.ok) await fetchBootstrap();
  };

  if (loading || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--c-muted)]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-24">
      <Navbar
        mode="student"
        onOpenProfile={() => setProfileOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6 kos-rise">
        <StudentHeader
          user={data.user}
          cyclePrediction={data.cyclePrediction}
          onLogCycle={handleLogCycle}
          onOpenCycleModal={() => setCycleModalOpen(true)}
        />

        <div className="grid lg:grid-cols-12 gap-6 pt-2">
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
        />

        <WalletCard
          finances={data.finances}
          onUpdated={fetchBootstrap}
          chartAside={<TodoCard todos={data.todos} onUpdated={fetchBootstrap} />}
        />
      </main>

      {/* SOS: always reachable, quiet until it is active */}
      <button
        type="button"
        onClick={() => setSosModalOpen(true)}
        aria-label="Tombol darurat SOS"
        className={`fixed bottom-6 left-6 z-40 h-12 px-4 rounded-full flex items-center gap-2 text-sm font-medium border transition-colors ${
          data.activeSos
            ? "bg-kos-danger text-white border-kos-danger"
            : "bg-[var(--c-surface)] text-kos-danger border-kos-danger/40 hover:bg-kos-danger/10 shadow-[var(--shadow-float)]"
        }`}
      >
        {data.activeSos ? (
          <>
            <span className="relative flex w-2 h-2">
              <span className="absolute inset-0 rounded-full bg-white animate-ping opacity-75" />
              <span className="relative w-2 h-2 rounded-full bg-white" />
            </span>
            SOS aktif
          </>
        ) : (
          <>
            <BellRing className="w-4 h-4" strokeWidth={1.5} />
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
            {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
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
              <AlertTriangle className="w-5 h-5 text-kos-danger flex-shrink-0 mt-0.5" strokeWidth={1.5} />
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
                  className={`w-full h-11 px-4 rounded-lg text-left text-sm border transition-colors ${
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
              {sendingSos && <Loader2 className="w-4 h-4 animate-spin" />}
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
                {data.cyclePrediction.nextStart} – {data.cyclePrediction.nextEnd}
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

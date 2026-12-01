"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2 } from "lucide-react";
import { Navbar } from "@/components/shared/navbar";

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "register">("login");

  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [regNama, setRegNama] = useState("");
  const [regUsername, setRegUsername] = useState("");
  const [regGender, setRegGender] = useState<"L" | "P">("L");
  const [regPassword, setRegPassword] = useState("");
  const [regError, setRegError] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
          remember,
        }),
      });
      const json = (await res.json()) as { status: string; message?: string };
      if (!res.ok || json.status !== "success") {
        setLoginError(json.message ?? "Gagal masuk.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setLoginError("Gagal terhubung ke server.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError("");
    setRegLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama: regNama,
          username: regUsername,
          gender: regGender,
          password: regPassword,
        }),
      });
      const json = (await res.json()) as {
        status: string;
        message?: string;
        user?: { pairingCode: string };
      };
      if (!res.ok || json.status !== "success") {
        setRegError(json.message ?? "Gagal membuat akun.");
        return;
      }
      setCreatedCode(json.user?.pairingCode ?? null);
    } catch {
      setRegError("Gagal terhubung ke server.");
    } finally {
      setRegLoading(false);
    }
  };

  const copyCode = async () => {
    if (!createdCode) return;
    await navigator.clipboard.writeText(createdCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const errorBox = (msg: string) => (
    <div className="px-3 py-2.5 rounded-lg text-[13px] bg-kos-danger/10 text-kos-danger border border-kos-danger/20">
      {msg}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar mode="public" />

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="kos-card w-full max-w-[400px] p-6 sm:p-8 kos-rise">
          <h1 className="text-2xl font-medium mb-1">Portal mahasiswa</h1>
          <p className="text-sm text-[var(--c-text-2)] mb-6">
            Masuk, atau buat akun untuk mendapat kode pairing orang tua
          </p>

          <div className="seg grid-cols-2 mb-6">
            <button
              type="button"
              data-active={tab === "login"}
              onClick={() => setTab("login")}
              className="seg-item"
            >
              Masuk
            </button>
            <button
              type="button"
              data-active={tab === "register"}
              onClick={() => {
                setTab("register");
                setCreatedCode(null);
              }}
              className="seg-item"
            >
              Daftar baru
            </button>
          </div>

          {tab === "login" ? (
            <form onSubmit={handleLogin} className="space-y-4">
              {loginError && errorBox(loginError)}

              <div>
                <label className="kos-label" htmlFor="loginUsername">
                  Username
                </label>
                <input
                  id="loginUsername"
                  type="text"
                  autoComplete="username"
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  className="kos-input"
                  required
                />
              </div>

              <div>
                <label className="kos-label" htmlFor="loginPassword">
                  Password
                </label>
                <input
                  id="loginPassword"
                  type="password"
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="kos-input"
                  required
                />
              </div>

              <label className="flex items-center gap-2 text-[13px] text-[var(--c-text-2)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-teal"
                />
                Tetap masuk di perangkat ini
              </label>

              <button
                type="submit"
                disabled={loginLoading}
                className="btn btn-primary w-full"
              >
                {loginLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Masuk ke dashboard
              </button>

              <p className="text-center text-[13px] text-[var(--c-muted)] pt-1">
                Baru pertama kali?{" "}
                <Link href="/guide" className="text-[var(--c-text)] underline underline-offset-4 decoration-[var(--c-border-strong)] hover:decoration-current">
                  Baca panduan
                </Link>
              </p>
            </form>
          ) : createdCode ? (
            <div className="space-y-6">
              <div className="p-5 rounded-xl bg-[var(--c-raised)] border border-[var(--c-border)]">
                <div className="flex items-center gap-2 text-sm mb-1">
                  <Check className="w-4 h-4 text-teal" strokeWidth={2} />
                  Akun dibuat
                </div>
                <p className="text-[13px] text-[var(--c-text-2)] mb-4">
                  Berikan kode ini ke orang tuamu supaya mereka bisa memantau
                </p>
                <div className="flex items-center gap-2">
                  <span className="kos-ticket flex-1 h-12 text-base">
                    <span className="kos-ticket-label">Kode</span>
                    <span className="kos-ticket-code">{createdCode}</span>
                  </span>
                  <button
                    type="button"
                    onClick={copyCode}
                    aria-label="Salin kode"
                    className="btn btn-secondary h-12 w-12 px-0"
                  >
                    {copied ? (
                      <Check className="w-4 h-4" strokeWidth={1.5} />
                    ) : (
                      <Copy className="w-4 h-4" strokeWidth={1.5} />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  router.push("/dashboard");
                  router.refresh();
                }}
                className="btn btn-primary w-full"
              >
                Lanjut ke dashboard
              </button>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4">
              {regError && errorBox(regError)}

              <div>
                <label className="kos-label" htmlFor="regNama">
                  Nama
                </label>
                <input
                  id="regNama"
                  type="text"
                  value={regNama}
                  onChange={(e) => setRegNama(e.target.value)}
                  className="kos-input"
                  placeholder="Nama panggilan atau lengkap"
                  required
                />
              </div>

              <div>
                <label className="kos-label" htmlFor="regUsername">
                  Username
                </label>
                <input
                  id="regUsername"
                  type="text"
                  autoComplete="username"
                  value={regUsername}
                  onChange={(e) => setRegUsername(e.target.value)}
                  className="kos-input"
                  placeholder="Minimal 3 karakter"
                  required
                />
              </div>

              <div>
                <span className="kos-label">Jenis kelamin</span>
                <div className="seg grid-cols-2">
                  <button
                    type="button"
                    data-active={regGender === "L"}
                    onClick={() => setRegGender("L")}
                    className="seg-item"
                  >
                    Laki-laki
                  </button>
                  <button
                    type="button"
                    data-active={regGender === "P"}
                    onClick={() => setRegGender("P")}
                    className="seg-item"
                  >
                    Perempuan
                  </button>
                </div>
              </div>

              <div>
                <label className="kos-label" htmlFor="regPassword">
                  Password
                </label>
                <input
                  id="regPassword"
                  type="password"
                  autoComplete="new-password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="kos-input"
                  placeholder="Minimal 6 karakter"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={regLoading}
                className="btn btn-primary w-full"
              >
                {regLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Buat akun
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

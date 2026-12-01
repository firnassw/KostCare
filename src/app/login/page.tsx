"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Copy, KeyRound, Loader2 } from "lucide-react";
import { Navbar } from "@/components/shared/navbar";
import { SmileySticker } from "@/components/shared/zine-stickers";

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
    <div
      role="alert"
      className="px-4 py-3 rounded-[12px] text-sm font-semibold bg-[var(--pop-orange)] text-[#fafafa] border-2 border-[#252122]"
    >
      {msg}
    </div>
  );

  return (
    <div className="min-h-dvh flex flex-col">
      <Navbar mode="public" />

      <main className="flex-1 container py-10 sm:py-16 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <aside className="lg:col-span-5 hidden lg:block space-y-6">
          <div className="relative max-w-sm">
            <div
              className="absolute inset-0 translate-x-3 translate-y-3 rounded-[20px] border-2 border-[#252122] -rotate-2"
              style={{ backgroundColor: "var(--pop-yellow)" }}
              aria-hidden="true"
            />
            <figure className="relative jw-photo-frame -rotate-2 aspect-[4/3]">
              <img
                src="/assets/kos-desk.jpg"
                alt="Meja belajar anak kos dengan catatan harian dan makanan hangat"
                width={800}
                height={600}
                className="w-full h-full object-cover"
              />
            </figure>
            <SmileySticker className="absolute -bottom-5 -right-3 rotate-6" />
          </div>

          <div className="pt-2 space-y-3">
            <div className="inline-flex items-center gap-2 jw-sticker-tag -rotate-1 border-2 border-[#252122]" style={{ backgroundColor: "var(--pop-sky)" }}>
              <KeyRound className="w-3.5 h-3.5" strokeWidth={2.2} />
              Kode keluarga 8 digit
            </div>
            <h2 className="font-display text-4xl text-kos-text">
              Satu akun mahasiswa, langsung terhubung ke rumah.
            </h2>
            <p className="text-sm font-medium text-[var(--color-ink-2)] leading-relaxed">
              Setiap akun baru otomatis mendapat kode pairing 8 karakter untuk orang tua. Catat tidur, kalori warung, dan dompet kos di satu tempat.
            </p>
          </div>
        </aside>

        <section className="lg:col-span-7 max-w-xl w-full lg:ml-auto kos-card p-6 sm:p-9 kos-rise">
          <h1 className="font-display text-4xl text-kos-text mb-1">
            Portal mahasiswa
          </h1>
          <p className="text-sm text-[var(--color-ink-2)] mb-6">
            Masuk, atau buat akun baru untuk mulai mencatat
          </p>

          <div className="seg grid-cols-2 mb-6" role="tablist" aria-label="Pilih mode akses">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "login"}
              data-active={tab === "login"}
              onClick={() => setTab("login")}
              className="seg-item"
            >
              Masuk
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "register"}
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
                  name="username"
                  type="text"
                  autoComplete="username"
                  aria-invalid={Boolean(loginError)}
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
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  aria-invalid={Boolean(loginError)}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="kos-input"
                  required
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-[var(--color-ink-2)] cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 accent-[#252122]"
                />
                Tetap masuk di perangkat ini
              </label>

              <button
                type="submit"
                disabled={loginLoading}
                className="btn btn-primary btn-lg w-full"
              >
                {loginLoading && (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" strokeWidth={2} />
                )}
                Masuk ke dashboard
                <ArrowRight className="w-4 h-4" strokeWidth={2.2} />
              </button>

              <p className="text-center text-sm text-[var(--color-muted)] pt-2">
                Baru pertama kali?{" "}
                <Link
                  href="/guide"
                  className="text-kos-text font-semibold underline underline-offset-4"
                >
                  Baca panduan
                </Link>
              </p>
            </form>
          ) : createdCode ? (
            <div className="space-y-6">
              <div className="p-5 rounded-[18px] bg-[#25d572] text-[#252122] border-2 border-[#252122] shadow-[4px_4px_0_#252122]">
                <div className="flex items-center gap-2 font-display text-2xl mb-1">
                  <Check className="w-5 h-5" strokeWidth={2.5} />
                  Akun berhasil dibuat
                </div>
                <p className="text-sm font-semibold mb-4">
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
                      <Check className="w-4 h-4 text-teal" strokeWidth={2.5} />
                    ) : (
                      <Copy className="w-4 h-4" strokeWidth={2} />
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
                className="btn btn-primary btn-lg w-full"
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
                  name="nama"
                  type="text"
                  autoComplete="name"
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
                  name="username"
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
                <span className="kos-label" id="gender-label">
                  Jenis kelamin
                </span>
                <div className="seg grid-cols-2" role="group" aria-labelledby="gender-label">
                  <button
                    type="button"
                    aria-pressed={regGender === "L"}
                    data-active={regGender === "L"}
                    onClick={() => setRegGender("L")}
                    className="seg-item"
                  >
                    Laki-laki
                  </button>
                  <button
                    type="button"
                    aria-pressed={regGender === "P"}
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
                  name="password"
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
                className="btn btn-primary btn-lg w-full"
              >
                {regLoading && (
                  <Loader2 className="w-4 h-4 motion-safe:animate-spin" strokeWidth={2} />
                )}
                Buat akun
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, LogOut, Menu, Moon, Settings, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";

interface NavbarProps {
  mode?: "public" | "student" | "parent";
  onOpenProfile?: () => void;
  onLogout?: () => void;
}

function Logo() {
  return (
    <Link
      href="/"
      aria-label="Beranda KosCare"
      className="flex items-center gap-2.5 font-display text-[24px] tracking-[0.02em] uppercase text-kos-text whitespace-nowrap"
    >
      <img
        src="/logo.svg"
        alt=""
        width={30}
        height={30}
        className="w-7 h-7 rounded-[8px] border-2 border-[var(--color-rule-strong)] bg-[#252122] overflow-hidden flex-shrink-0"
      />
      <span>KosCare</span>
    </Link>
  );
}

export function Navbar({
  mode = "public",
  onOpenProfile,
  onLogout,
}: NavbarProps) {
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const lastYRef = useRef(0);

  useEffect(() => {
    if (mode !== "public") return;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 120 && y > lastYRef.current + 6) {
        setCompact(true);
      } else if (y < 60 || y < lastYRef.current - 6) {
        setCompact(false);
      }
      lastYRef.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mode]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const themeButton = (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Ubah tema terang atau gelap"
      className="btn btn-ghost btn-icon"
    >
      {theme === "dark" ? (
        <Moon className="w-4 h-4" strokeWidth={2} />
      ) : (
        <Sun className="w-4 h-4" strokeWidth={2} />
      )}
    </button>
  );

  return (
    <header className="sticky top-0 z-[300] bg-[var(--color-paper)]/95 backdrop-blur-sm border-b-2 border-[var(--color-rule-strong)]">
      <div className="container h-20 flex items-center justify-between gap-4">
        <Logo />

        <nav className="flex items-center gap-3" aria-label="Navigasi utama">
          {mode === "public" && (
            <>
              <div
                className={`hidden sm:flex items-center gap-5 mr-2 transition-opacity duration-200 ${
                  compact ? "opacity-0 pointer-events-none" : "opacity-100"
                }`}
              >
                <Link
                  href="/guide"
                  className="font-ui text-xs font-semibold uppercase tracking-[0.04em] text-kos-text hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Panduan
                </Link>
                <Link
                  href="/monitor"
                  className="font-ui text-xs font-semibold uppercase tracking-[0.04em] text-kos-text hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Portal orang tua
                </Link>
              </div>
              {themeButton}
              <Link href="/login" className="btn btn-primary btn-sm">
                Masuk mahasiswa
                <ArrowRight className="w-3.5 h-3.5" strokeWidth={2.2} />
              </Link>
              <div className="relative sm:hidden" ref={menuRef}>
                <button
                  type="button"
                  aria-label="Buka menu navigasi"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((o) => !o)}
                  className="btn btn-secondary btn-icon"
                >
                  <Menu className="w-4 h-4" strokeWidth={2} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 p-2 rounded-[16px] border-2 border-[var(--color-rule-strong)] bg-[var(--color-surface)] shadow-[4px_4px_0_var(--shadow-hard)] kos-rise">
                    <Link
                      href="/guide"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-10 items-center px-3 rounded-[10px] font-ui text-xs font-semibold uppercase hover:bg-[var(--color-paper-2)]"
                    >
                      Panduan
                    </Link>
                    <Link
                      href="/monitor"
                      onClick={() => setMenuOpen(false)}
                      className="flex h-10 items-center px-3 rounded-[10px] font-ui text-xs font-semibold uppercase hover:bg-[var(--color-paper-2)]"
                    >
                      Portal orang tua
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}

          {mode !== "public" && (
            <>
              <Link
                href="/guide"
                className="font-ui text-xs font-semibold uppercase tracking-[0.04em] text-kos-text hover:underline underline-offset-4 hidden sm:inline-flex px-2"
              >
                Panduan
              </Link>
              {themeButton}
              {mode === "student" && onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  aria-label="Profil"
                  className="btn btn-secondary btn-sm px-3"
                >
                  <Settings className="w-4 h-4" strokeWidth={2} />
                  <span className="hidden sm:inline">Profil</span>
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Keluar"
                  className="btn btn-ghost btn-sm px-2.5 sm:px-3.5 hover:text-kos-danger"
                >
                  <LogOut className="w-4 h-4" strokeWidth={2} />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              )}
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LogOut, Menu, Moon, Settings, Sun } from "lucide-react";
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
      className="flex items-center gap-2 text-[17px] font-semibold text-[var(--c-text)]"
    >
      <img src="/logo.svg" alt="" className="w-7 h-7 rounded-md" />
      KosCare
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
  const menuRef = useRef<HTMLDivElement | null>(null);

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
      aria-label="Ubah tema gelap atau terang"
      className="btn btn-ghost btn-icon"
    >
      {theme === "dark" ? (
        <Moon className="w-4 h-4" strokeWidth={1.5} />
      ) : (
        <Sun className="w-4 h-4" strokeWidth={1.5} />
      )}
    </button>
  );

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--c-border)] bg-[var(--c-bg)]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Logo />

        <nav className="flex items-center gap-1">
          {mode === "public" && (
            <>
              <Link href="/guide" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                Panduan
              </Link>
              <Link href="/monitor" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                Orang tua
              </Link>
              {themeButton}
              <Link href="/login" className="btn btn-primary btn-sm ml-1">
                Masuk
              </Link>
              <div className="relative sm:hidden" ref={menuRef}>
                <button
                  type="button"
                  aria-label="Menu"
                  aria-expanded={menuOpen}
                  onClick={() => setMenuOpen((o) => !o)}
                  className="btn btn-ghost btn-icon"
                >
                  <Menu className="w-4 h-4" strokeWidth={1.5} />
                </button>
                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-44 p-1 rounded-xl border border-[var(--c-border)] bg-[var(--c-surface)] shadow-[var(--shadow-float)] kos-rise">
                    <Link href="/guide" className="flex h-9 items-center px-3 rounded-lg text-sm hover:bg-[var(--c-raised)]">
                      Panduan
                    </Link>
                    <Link href="/monitor" className="flex h-9 items-center px-3 rounded-lg text-sm hover:bg-[var(--c-raised)]">
                      Portal orang tua
                    </Link>
                  </div>
                )}
              </div>
            </>
          )}

          {mode !== "public" && (
            <>
              <Link href="/guide" className="btn btn-ghost btn-sm hidden sm:inline-flex">
                Panduan
              </Link>
              {themeButton}
              {mode === "student" && onOpenProfile && (
                <button
                  type="button"
                  onClick={onOpenProfile}
                  aria-label="Profil"
                  className="btn btn-ghost btn-sm px-2 sm:px-3"
                >
                  <Settings className="w-4 h-4" strokeWidth={1.5} />
                  <span className="hidden sm:inline">Profil</span>
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Keluar"
                  className="btn btn-ghost btn-sm px-2 sm:px-3"
                >
                  <LogOut className="w-4 h-4" strokeWidth={1.5} />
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

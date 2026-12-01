"use client";

import React, { useState } from "react";
import { Bed, Check, Flame, Utensils, Wallet } from "lucide-react";

const WEEK = [
  { d: "Sen", v: 62 },
  { d: "Sel", v: 70 },
  { d: "Rab", v: 58 },
  { d: "Kam", v: 74 },
  { d: "Jum", v: 81 },
  { d: "Sab", v: 77 },
  { d: "Min", v: 85 },
];

const W = 380;
const H = 112;
const PAD_X = 18;
const PAD_Y = 14;

function point(i: number, v: number) {
  const x = PAD_X + (i * (W - PAD_X * 2)) / (WEEK.length - 1);
  const y = PAD_Y + ((90 - v) / 40) * (H - PAD_Y * 2);
  return { x, y };
}

function smoothPath() {
  const pts = WEEK.map((p, i) => point(i, p.v));
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function LandingPreview() {
  const [view, setView] = useState<"parent" | "student">("parent");
  const path = smoothPath();
  const last = point(WEEK.length - 1, WEEK[WEEK.length - 1].v);
  const area = `${path} L ${last.x} ${H} L ${PAD_X} ${H} Z`;

  return (
    <div className="relative jw-dark-block p-5 sm:p-7">
      {/* Tilted Sky-Blue sticker on top-right corner */}
      <span
        className="jw-sticker-tag -rotate-2 absolute -top-3.5 right-6 border-2 border-[#252122] shadow-[2px_2px_0_#252122]"
        style={{ backgroundColor: "var(--pop-sky)" }}
      >
        Pratinjau langsung
      </span>

      {/* Switcher Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/15">
        <div
          className="inline-grid grid-cols-2 gap-1 p-1 rounded-full bg-[#332e2f] border border-white/15 w-full sm:w-auto"
          role="tablist"
          aria-label="Pilih pratinjau portal"
        >
          <button
            type="button"
            role="tab"
            aria-selected={view === "parent"}
            onClick={() => setView("parent")}
            className={`min-h-[36px] px-4 rounded-full font-ui text-xs font-semibold uppercase tracking-[0.02em] transition-colors cursor-pointer ${
              view === "parent"
                ? "bg-[#f1e044] text-[#252122]"
                : "text-[#d4cfcd] hover:text-[#fafafa]"
            }`}
          >
            Layar Orang Tua
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "student"}
            onClick={() => setView("student")}
            className={`min-h-[36px] px-4 rounded-full font-ui text-xs font-semibold uppercase tracking-[0.02em] transition-colors cursor-pointer ${
              view === "student"
                ? "bg-[#f1e044] text-[#252122]"
                : "text-[#d4cfcd] hover:text-[#fafafa]"
            }`}
          >
            Layar Mahasiswa
          </button>
        </div>

        <span className="inline-flex items-stretch rounded-full overflow-hidden border border-white/25 bg-[#332e2f] text-xs h-9">
          <span className="flex items-center px-3 font-ui font-semibold uppercase bg-[#91ceef] text-[#252122] border-r border-dashed border-[#252122]">
            Kode
          </span>
          <span className="flex items-center px-3 dose-register-label text-[#fafafa]">
            KOS-7Q4MB2XA
          </span>
        </span>
      </div>

      {view === "parent" ? (
        <div className="pt-5 kos-rise" key="parent">
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <div className="font-display text-2xl tracking-[0.02em] text-[#fafafa]">
                Dimas Pratama
              </div>
              <div className="text-sm text-[#d4cfcd]">
                Pantauan harian 7 hari terakhir
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25d572] text-[#252122] font-ui text-xs font-bold uppercase">
              <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
              Ibu 20:14
            </span>
          </div>

          <div className="flex items-baseline justify-between mb-2">
            <span className="text-sm font-semibold text-[#d4cfcd]">
              Tren stamina mingguan
            </span>
            <span className="text-sm font-semibold text-[#25d572]">
              <span className="dose-register-label">85%</span> hari ini
            </span>
          </div>

          <svg
            viewBox={`0 0 ${W} ${H + 24}`}
            className="w-full h-auto"
            role="img"
            aria-label="Grafik contoh tren stamina tujuh hari, naik dari 62 persen ke 85 persen"
          >
            {[0, 1, 2].map((i) => {
              const y = PAD_Y + (i * (H - PAD_Y * 2)) / 2;
              return (
                <line
                  key={i}
                  x1={0}
                  x2={W}
                  y1={y}
                  y2={y}
                  stroke="rgba(250, 250, 250, 0.14)"
                  strokeWidth={1}
                />
              );
            })}
            <path d={area} fill="rgba(37, 213, 114, 0.22)" />
            <path
              d={path}
              fill="none"
              stroke="#25d572"
              strokeWidth={3}
              strokeLinecap="round"
            />
            <circle cx={last.x} cy={last.y} r={8} fill="rgba(241, 224, 68, 0.28)" />
            <circle cx={last.x} cy={last.y} r={4.5} fill="#f1e044" />
            {WEEK.map((p, i) => {
              const { x } = point(i, p.v);
              return (
                <text
                  key={p.d}
                  x={x}
                  y={H + 19}
                  textAnchor="middle"
                  className="dose-register-label"
                  fontSize={13}
                  fill="#b9b9b7"
                >
                  {p.d}
                </text>
              );
            })}
          </svg>

          <dl className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-white/15">
            {[
              ["Tidur rata-rata", "7,2", "jam"],
              ["Asupan harian", "2.140", "kkal"],
              ["Keluar 7 hari", "Rp 312.000", ""],
            ].map(([k, val, unit]) => (
              <div key={k} className="min-w-0">
                <dt className="text-xs text-[#b9b9b7] mb-0.5">{k}</dt>
                <dd className="text-sm font-semibold text-[#fafafa] truncate">
                  <span className="dose-register-label">{val}</span>
                  {unit ? ` ${unit}` : ""}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-4 p-4 rounded-[16px] bg-[#332e2f] border border-white/10 flex items-center justify-between gap-3">
            <div className="text-sm text-[#fafafa]">
              &ldquo;Jangan telat makan ya, jaga kesehatan&rdquo;
              <div className="text-xs text-[#b9b9b7] mt-0.5">
                Validasi Ibu pukul 20:14
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f1e044] text-[#252122] font-ui text-xs font-bold flex-shrink-0">
              <Flame className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span className="dose-register-label">7</span> hari
            </span>
          </div>
        </div>
      ) : (
        <div className="pt-5 space-y-4 kos-rise" key="student">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs text-[#b9b9b7]">Dasbor mahasiswa</div>
              <div className="font-display text-2xl tracking-[0.02em] text-[#fafafa]">
                Stamina dan Dompet Hari Ini
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f1e044] text-[#252122] font-ui text-xs font-bold uppercase flex-shrink-0">
              <Flame className="w-3.5 h-3.5" strokeWidth={2.2} />
              Level 2
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-[16px] bg-[#25d572] text-[#252122]">
              <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                <Bed className="w-4 h-4" strokeWidth={2} />
                Tidur semalam
              </div>
              <div className="font-display text-3xl leading-none">85%</div>
              <div className="text-xs font-semibold mt-1">Stamina 7 jam tidur</div>
            </div>

            <div className="p-4 rounded-[16px] bg-[#91ceef] text-[#252122]">
              <div className="flex items-center gap-1.5 text-xs font-semibold mb-1">
                <Wallet className="w-4 h-4" strokeWidth={2} />
                Saldo bulan ini
              </div>
              <div className="font-display text-2xl leading-none">Rp 840.000</div>
              <div className="text-xs font-semibold mt-1">Aman 14 hari lagi</div>
            </div>
          </div>

          <div className="rounded-[16px] bg-[#332e2f] divide-y divide-white/10 px-4">
            <div className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Utensils className="w-4 h-4 text-[#f1e044] flex-shrink-0" strokeWidth={2} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#fafafa] truncate">
                    Nasi Ayam Geprek
                  </div>
                  <div className="text-xs text-[#b9b9b7]">
                    <span className="dose-register-label">550</span> kkal, masuk Dompet Kos
                  </div>
                </div>
              </div>
              <span className="dose-register-label text-xs font-semibold text-[#fc5702] flex-shrink-0">
                -Rp 18.000
              </span>
            </div>

            <div className="py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Check className="w-4 h-4 text-[#25d572] flex-shrink-0" strokeWidth={2.5} />
                <span className="text-sm text-[#fafafa]">
                  Jurnal hari ini disetujui orang tua
                </span>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-[#25d572] text-[#252122] font-ui text-xs font-bold uppercase">
                Aktif
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

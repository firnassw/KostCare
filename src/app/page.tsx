import Link from "next/link";
import { Activity, BellRing, Utensils, Wallet } from "lucide-react";
import { Navbar } from "@/components/shared/navbar";

/* Preview data: one plausible week for a student, as a parent sees it */
const WEEK = [
  { d: "Sen", v: 62 },
  { d: "Sel", v: 70 },
  { d: "Rab", v: 58 },
  { d: "Kam", v: 74 },
  { d: "Jum", v: 81 },
  { d: "Sab", v: 77 },
  { d: "Min", v: 85 },
];

const W = 360;
const H = 128;
const PAD_X = 12;
const PAD_Y = 16;

function point(i: number, v: number) {
  const x = PAD_X + (i * (W - PAD_X * 2)) / (WEEK.length - 1);
  const y = PAD_Y + ((90 - v) / 40) * (H - PAD_Y * 2);
  return { x, y };
}

/* Catmull-Rom to cubic bezier for a smooth stamina line */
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

const FEATURES = [
  {
    icon: Activity,
    title: "Stamina dari jurnal harian",
    desc: "Jam tidur dan mood diolah jadi skor stamina dan level karakter, dari Pemula Sehat sampai Master Kos.",
  },
  {
    icon: Utensils,
    title: "Catat makan, saldo ikut terpotong",
    desc: "Pilih dari 60+ menu lokal. Kalori dihitung dengan BMR/TDEE, harganya langsung masuk Dompet Kos.",
  },
  {
    icon: Wallet,
    title: "Dompet kos dan laporan bulanan",
    desc: "Saldo bulan ini, grafik pengeluaran 7 hari, dan ekspor laporan ke CSV.",
  },
  {
    icon: BellRing,
    title: "SOS dan obrolan keluarga",
    desc: "Satu tombol darurat muncul layar penuh di portal orang tua. Obrolan keluarga tersambung langsung.",
  },
];

function ParentPreview() {
  const path = smoothPath();
  const last = point(WEEK.length - 1, WEEK[WEEK.length - 1].v);
  const area = `${path} L ${last.x} ${H} L ${PAD_X} ${H} Z`;

  return (
    <div className="kos-card p-0 overflow-hidden shadow-[var(--shadow-float)]">
      {/* Window bar: this is what a parent sees */}
      <div className="flex items-center justify-between gap-3 px-5 h-12 border-b border-[var(--c-border)]">
        <span className="kos-meta">Portal orang tua</span>
        <span className="kos-ticket text-xs">
          <span className="kos-ticket-label">Kode</span>
          <span className="kos-ticket-code py-1">KOS-7Q4MB2XA</span>
        </span>
      </div>

      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[var(--c-raised)] border border-[var(--c-border)] flex items-center justify-center text-sm font-medium text-[var(--c-text-2)]">
              DP
            </div>
            <div>
              <div className="text-[15px] font-medium">Dimas Pratama</div>
              <div className="kos-meta">Jurnal terakhir hari ini, 06.40</div>
            </div>
          </div>
          <span className="tag tag-ok mt-1">Aman dan stabil</span>
        </div>

        <div className="flex items-baseline justify-between mb-2">
          <span className="text-[13px] text-[var(--c-text-2)]">Stamina 7 hari</span>
          <span className="font-mono text-xs text-[var(--c-muted)] tabular-nums">
            rata-rata 72%
          </span>
        </div>

        <svg
          viewBox={`0 0 ${W} ${H + 20}`}
          className="w-full h-auto"
          role="img"
          aria-label="Grafik stamina tujuh hari, naik dari 62 ke 85 persen"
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
                stroke="var(--c-border)"
                strokeWidth={1}
              />
            );
          })}
          <path d={area} fill="rgb(var(--accent-rgb) / 0.10)" />
          <path
            d={path}
            fill="none"
            stroke="rgb(var(--accent-rgb))"
            strokeWidth={2}
            strokeLinecap="round"
          />
          <circle cx={last.x} cy={last.y} r={7} fill="rgb(var(--accent-rgb) / 0.18)" />
          <circle cx={last.x} cy={last.y} r={3.5} fill="rgb(var(--accent-rgb))" />
          <text
            x={last.x - 10}
            y={last.y - 12}
            textAnchor="end"
            className="font-mono"
            fontSize={12}
            fill="var(--c-text)"
          >
            85%
          </text>
          {WEEK.map((p, i) => {
            const { x } = point(i, p.v);
            return (
              <text
                key={p.d}
                x={x}
                y={H + 16}
                textAnchor="middle"
                className="font-mono"
                fontSize={11}
                fill="var(--c-muted)"
              >
                {p.d}
              </text>
            );
          })}
        </svg>

        <dl className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-[var(--c-border)]">
          {[
            ["Tidur rata-rata", "7,2 jam"],
            ["Makan per hari", "2.140 kkal"],
            ["Keluar 7 hari", "Rp 312.000"],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="kos-meta mb-1">{k}</dt>
              <dd className="font-mono text-sm sm:text-[15px] tabular-nums truncate">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 flex items-end gap-3">
          <div className="flex-1 px-4 py-3 rounded-xl rounded-bl-sm bg-[var(--c-raised)] text-sm">
            Jangan telat makan ya, jaga kesehatan
            <div className="kos-meta mt-1">Ibu · 07.12 · jurnal divalidasi</div>
          </div>
          <div className="text-right flex-shrink-0 pb-1">
            <div className="font-mono text-[15px] tabular-nums">7 hari</div>
            <div className="kos-meta">beruntun</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar mode="public" />

      <main className="flex-1">
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 min-h-[calc(100vh-64px)] grid lg:grid-cols-[1fr_minmax(0,520px)] gap-12 lg:gap-16 items-center py-12 lg:py-16">
          <div className="kos-rise max-w-xl">
            <h1 className="text-[40px] sm:text-[56px] leading-[1.05] font-medium tracking-[-0.03em] mb-6">
              Hidup sehat di kos, tenang untuk keluarga
            </h1>
            <p className="text-lg leading-[1.6] text-[var(--c-text-2)] mb-8 max-w-[34rem]">
              Mahasiswa rantau mencatat tidur, makan, dan uang saku dalam satu
              jurnal harian. Orang tua di rumah melihat kondisinya lewat satu
              kode pairing.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/login" className="btn btn-primary btn-lg">
                Masuk sebagai mahasiswa
              </Link>
              <Link href="/monitor" className="btn btn-secondary btn-lg">
                Portal orang tua
              </Link>
            </div>
          </div>

          <div className="kos-rise [animation-delay:60ms]">
            <ParentPreview />
          </div>
        </section>

        <section className="border-t border-[var(--c-border)]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid lg:grid-cols-[1fr_2fr] gap-10">
            <h2 className="text-2xl sm:text-[28px] leading-tight font-medium max-w-xs">
              Satu jurnal untuk anak, satu layar untuk orang tua
            </h2>
            <ul className="grid sm:grid-cols-2 gap-x-10">
              {FEATURES.map(({ icon: Icon, title, desc }) => (
                <li
                  key={title}
                  className="py-6 border-t border-[var(--c-border)] first:border-t-0 sm:[&:nth-child(2)]:border-t-0"
                >
                  <Icon className="w-[18px] h-[18px] text-[var(--c-muted)] mb-3" strokeWidth={1.5} />
                  <h3 className="text-[15px] font-medium mb-1.5">{title}</h3>
                  <p className="text-sm leading-[1.6] text-[var(--c-text-2)]">{desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--c-border)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between kos-meta">
          <span>KosCare</span>
          <Link href="/guide" className="hover:text-[var(--c-text)] transition-colors">
            Panduan pengguna
          </Link>
        </div>
      </footer>
    </div>
  );
}

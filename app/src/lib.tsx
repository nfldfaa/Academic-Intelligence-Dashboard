import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Insights = any;
export type Student = {
  id: string; jk: string; negara: string; jenjang: string; kelas: number; rombel: string; mapel: string; semester: string;
  wali: string; tangan: number; materi: number; pengumuman: number; diskusi: number; survei: number; puas: number;
  absen_tinggi: number; engagement: number; aktual: "L" | "M" | "H"; prediksi: "L" | "M" | "H"; pL: number; pM: number; pH: number;
  risiko: number; level: "Tinggi" | "Sedang" | "Rendah"; segmen: string; rekomendasi: { kode: string; aksi: string; alasan: string }[];
};

/* ---------------- data ---------------- */
const DataCtx = createContext<{ data: Insights | null; error: string | null }>({ data: null, error: null });
export function DataProvider({ children, initial = null }: { children: ReactNode; initial?: Insights | null }) {
  const [data, setData] = useState<Insights | null>(initial);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (initial) return;
    fetch(`${import.meta.env.BASE_URL}data/insights.json`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(String(e)));
  }, [initial]);
  return <DataCtx.Provider value={{ data, error }}>{children}</DataCtx.Provider>;
}
export const useData = () => useContext(DataCtx);

/* ---------------- penyimpanan aman ---------------- */
const mem: Record<string, string | null> = {};
export const store = {
  get(k: string) {
    try {
      return localStorage.getItem(k) ?? mem[k] ?? null;
    } catch {
      return mem[k] ?? null;
    }
  },
  set(k: string, v: string | null) {
    mem[k] = v;
    try {
      if (v == null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {
      /* diabaikan */
    }
  },
};

/* ---------------- autentikasi demo (tanpa server) ---------------- */
export const DEMO = { email: "wakasek@sinau.sch.id", password: "sinau2027", nama: "Bu Ratna", peran: "Wakasek Kurikulum" };
export const auth = {
  get(): { nama: string; peran: string } | null {
    const v = store.get("sinau_user");
    return v ? JSON.parse(v) : null;
  },
  login(email: string, password: string) {
    if (email.trim().toLowerCase() === DEMO.email && password === DEMO.password) {
      store.set("sinau_user", JSON.stringify({ nama: DEMO.nama, peran: DEMO.peran }));
      store.set("sinau_notice", "1");
      return true;
    }
    return false;
  },
  logout() {
    store.set("sinau_user", null);
  },
  /** pop up sumber data tampil sekali tepat setelah login */
  hasNotice: () => store.get("sinau_notice") === "1",
  clearNotice: () => store.set("sinau_notice", null),
};

/* ---------------- tema ---------------- */
type Theme = "light" | "dark";
const ThemeCtx = createContext<{ theme: Theme; toggle: () => void }>({ theme: "light", toggle: () => {} });
export function ThemeProvider({ children, initial }: { children: ReactNode; initial?: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial ?? (store.get("sinau_theme") === "dark" ? "dark" : "light"));
  useEffect(() => {
    store.set("sinau_theme", theme);
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  return <ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>;
}
export const useTheme = () => useContext(ThemeCtx);
export function ThemeButton() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button className="icon-btn" onClick={toggle} aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"} title={dark ? "Mode terang" : "Mode gelap"}>
      {dark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}

/* ---------------- warna grafik ---------------- */
export const CLS = { H: "Tinggi", M: "Sedang", L: "Rendah" } as const;
export function usePalette() {
  const { theme } = useTheme();
  const dark = theme === "dark";
  return {
    Tinggi: dark ? "#8f9dff" : "#6C7CE0",
    Sedang: dark ? "#d7b6ec" : "#C9A6E0",
    Rendah: dark ? "#ff7eaa" : "#E3608E",
    grad1: "#F08DAF", grad2: "#8E9CDB",
    ink: dark ? "#f4f2f7" : "#1b1a1f",
    text2: dark ? "#b3afbd" : "#6f6c78",
    grid: dark ? "#2a2830" : "#ebe9ef",
    bar: dark ? "#2c2a33" : "#ecebf2",
    surface: dark ? "#19181d" : "#ffffff",
    cursor: dark ? "rgba(255,255,255,.04)" : "rgba(27,26,31,.04)",
  };
}

/* ---------------- format ---------------- */
export const fmt = (n: number, d = 1) => n.toLocaleString("id-ID", { maximumFractionDigits: d, minimumFractionDigits: 0 });
export const pct = (n: number, d = 1) => `${fmt(n, d)}%`;

/* ---------------- komponen kecil ---------------- */
export function Loading() {
  return (
    <div className="loading" role="status">
      <span className="spin" /> Memuat data…
    </div>
  );
}

export function Card({ title, sub, children, className = "", action, id }: { title?: ReactNode; sub?: ReactNode; children: ReactNode; className?: string; action?: ReactNode; id?: string }) {
  return (
    <section className={`card ${className}`} id={id}>
      {(title || action) && (
        <header className="card-h">
          <div>
            {title && <h3>{title}</h3>}
            {sub && <p className="muted sm">{sub}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PageHead({ eyebrow, title, desc, right }: { eyebrow: string; title: string; desc: string; right?: ReactNode }) {
  return (
    <div className="page-head">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p className="muted">{desc}</p>
      </div>
      {right}
    </div>
  );
}

export function LevelBadge({ level }: { level: string }) {
  const k = level === "Tinggi" ? "bad" : level === "Sedang" ? "mid" : "ok";
  return <span className={`badge ${k}`}>{level}</span>;
}
export function ClassBadge({ c }: { c: "L" | "M" | "H" }) {
  return <span className={`cls cls-${c}`}>{CLS[c]}</span>;
}

/** Gauge bergaris (meniru referensi: busur dengan garis-garis tipis). */
export function TickGauge({ value, label, sub, size = 220 }: { value: number; label: ReactNode; sub?: ReactNode; size?: number }) {
  const ticks = 48;
  const on = Math.round((value / 100) * ticks);
  const r1 = size / 2 - 6;
  const r2 = r1 - size * 0.12;
  const cx = size / 2;
  const cy = size / 2;
  const id = `g${size}`;
  return (
    <div className="gauge" style={{ width: size }}>
      <svg width={size} height={size / 2 + 14} viewBox={`0 0 ${size} ${size / 2 + 14}`} role="img" aria-label={`${fmt(value)} persen`}>
        <defs>
          <linearGradient id={id} x1="0" x2="1">
            <stop offset="0" stopColor="#F08DAF" />
            <stop offset="1" stopColor="#8E9CDB" />
          </linearGradient>
        </defs>
        {Array.from({ length: ticks }).map((_, i) => {
          const a = Math.PI - (i / (ticks - 1)) * Math.PI;
          const x1 = cx + r1 * Math.cos(a);
          const y1 = cy - r1 * Math.sin(a);
          const x2 = cx + r2 * Math.cos(a);
          const y2 = cy - r2 * Math.sin(a);
          return <line key={i} x1={x1} y1={y1 + 6} x2={x2} y2={y2 + 6} stroke={i < on ? `url(#${id})` : "var(--tick-off)"} strokeWidth={3} strokeLinecap="round" />;
        })}
      </svg>
      <div className="gauge-c">
        <b>{label}</b>
        {sub && <span className="muted sm">{sub}</span>}
      </div>
    </div>
  );
}

/** Batang vertikal bergaya referensi (batang pucat + batang gradasi untuk yang disorot). */
export function PillBars({ values, highlight = [], height = 120 }: { values: number[]; highlight?: number[]; height?: number }) {
  const max = Math.max(...values, 1);
  return (
    <div className="pillbars" style={{ height }} aria-hidden>
      {values.map((v, i) => (
        <span key={i} className={highlight.includes(i) ? "on" : ""} style={{ height: `${Math.max(8, (v / max) * 100)}%` }} />
      ))}
    </div>
  );
}

export function downloadCSV(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const cols = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

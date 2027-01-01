/* Komponen UI dashboard bergaya Haulmark (panel tegas, label mono, huruf lebar kapital). */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, type ReactNode } from "react";
import { flushSync } from "react-dom";
import {
  ArrowDownRightIcon, ArrowUpRightIcon, CheckCircleIcon, InfoIcon, MinusIcon, MoonIcon, SunIcon, WarningCircleIcon, WarningIcon,
} from "@phosphor-icons/react";
import { useData, useTheme } from "../lib";

/* ---------- warna grafik per tema ---------- */
const PALETTE = {
  light: {
    accent: "#8e9cdb", tinggi: "#6c7ce0", sedang: "#c9a6e0", rendah: "#e3608e", s3: "#f08daf",
    ink: "#1b1a1f", text2: "#6f6c78", text3: "#9d9aa6", muted: "#d9d6e0", grid: "#ebe9ef", axis: "#e0dee6",
    cursor: "rgba(27,26,31,0.04)", surface: "#fafafc", bad: "#d8466f", good: "#3f6fc7", warn: "#9a6bb8", ref: "#1b1a1f", off: "#ecebf2",
  },
  dark: {
    accent: "#a9b4f0", tinggi: "#8f9dff", sedang: "#d7b6ec", rendah: "#ff7eaa", s3: "#f5a3c1",
    ink: "#f4f2f7", text2: "#b3afbd", text3: "#85818f", muted: "#3a3842", grid: "#2a2830", axis: "#34323b",
    cursor: "rgba(255,255,255,0.04)", surface: "#17161b", bad: "#ff7eaa", good: "#8f9dff", warn: "#d7b6ec", ref: "#b3afbd", off: "#2c2a33",
  },
};
export function useChart() {
  const { theme } = useTheme();
  return useMemo(() => {
    const c = PALETTE[theme];
    return {
      ...c,
      kelas: { Tinggi: c.tinggi, Sedang: c.sedang, Rendah: c.rendah } as Record<string, string>,
      AX: { fill: c.text3, fontSize: 12, fontFamily: "Outfit Variable, Outfit, sans-serif" },
      GRID: { stroke: c.grid, vertical: false },
      axisLine: { stroke: c.axis },
    };
  }, [theme]);
}

/* ---------- format angka (id-ID) ---------- */
const nf = (d = 0) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: d, minimumFractionDigits: d });
export const num = (v: number | null | undefined, d = 0) => (v == null ? "–" : nf(d).format(v));

/* ---------- status & label ---------- */
export const STATUS_LABEL: Record<string, string> = { aman: "Sesuai target", waspada: "Mendekati target", kritis: "Di bawah target", info: "Info" };
const STATUS_ICON: Record<string, ReactNode> = {
  aman: <CheckCircleIcon size={14} weight="fill" />, waspada: <WarningIcon size={14} weight="fill" />,
  kritis: <WarningCircleIcon size={14} weight="fill" />, info: <InfoIcon size={14} weight="fill" />,
};
export const STATUS_OPTS = [
  { value: "aman", label: "Sesuai target" },
  { value: "waspada", label: "Mendekati target" },
  { value: "kritis", label: "Di bawah target" },
];
/** level risiko siswa → status warna */
export const riskStatus = (level: string) => (level === "Tinggi" ? "kritis" : level === "Sedang" ? "waspada" : "aman");
export const KELAS = { H: "Tinggi", M: "Sedang", L: "Rendah" } as const;

export function Badge({ status, children, icon = true }: { status: string; children?: ReactNode; icon?: boolean }) {
  return (
    <span className={`badge ${status}`}>
      {icon && STATUS_ICON[status]}
      {children ?? STATUS_LABEL[status] ?? status}
    </span>
  );
}

/** label nilai siswa (Tinggi/Sedang/Rendah) dengan titik warna */
export function ClassTag({ c }: { c: "L" | "M" | "H" }) {
  const color = c === "H" ? "var(--c-tinggi)" : c === "M" ? "var(--c-sedang)" : "var(--c-rendah)";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
      <i style={{ width: 8, height: 8, borderRadius: "50%", background: color, display: "inline-block" }} />
      {KELAS[c]}
    </span>
  );
}

export function Delta({ d, goodUp = true, suffix }: { d: number | null; goodUp?: boolean; suffix?: string }) {
  if (d == null) return null;
  const flat = Math.abs(d) < 0.05;
  const good = goodUp ? d >= 0 : d <= 0;
  const cls = flat ? "flat" : good ? "up" : "down";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <span className={`delta ${cls}`}>
        {flat ? <MinusIcon size={12} weight="bold" /> : d > 0 ? <ArrowUpRightIcon size={12} weight="bold" /> : <ArrowDownRightIcon size={12} weight="bold" />}
        {num(Math.abs(d), 1)} poin
      </span>
      {suffix && <span className="d">{suffix}</span>}
    </span>
  );
}

export function Panel({
  title, sub, icon, right, children, className = "", note, style,
}: { title?: ReactNode; sub?: ReactNode; icon?: ReactNode; right?: ReactNode; children: ReactNode; className?: string; note?: ReactNode; style?: React.CSSProperties }) {
  return (
    <section className={`panel ${className}`} style={style}>
      {(title || right) && (
        <div className="panel-h">
          <div className="ttl">
            {icon && <span className="ic">{icon}</span>}
            <div>
              {title && <h3>{title}</h3>}
              {sub && <div className="sub">{sub}</div>}
            </div>
          </div>
          {right}
        </div>
      )}
      {children}
      {note ? (
        <p className="note">
          <InfoIcon size={14} />
          <span>{note}</span>
        </p>
      ) : null}
    </section>
  );
}

export function PageHead({ icon, kicker, judul, desc, right }: { icon?: ReactNode; kicker: string; judul: ReactNode; desc?: ReactNode; right?: ReactNode }) {
  return (
    <div className="page-head">
      <div style={{ minWidth: 0 }}>
        <span className="kicker">{icon}{kicker}</span>
        <h1>{typeof judul === "string" ? <>{judul.split(" ").slice(0, -1).join(" ")} <span className="hl">{judul.split(" ").slice(-1)[0]}</span></> : judul}</h1>
        {desc ? <p>{desc}</p> : null}
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, unit, icon, children, hero = false }: { label: ReactNode; value: ReactNode; unit?: ReactNode; icon?: ReactNode; children?: ReactNode; hero?: boolean }) {
  return (
    <div className={`stat ${hero ? "lead" : ""}`}>
      <div className="top">
        <span className="lbl">{label}</span>
        {icon && <span className="ic">{icon}</span>}
      </div>
      <span className="v">
        {value}
        {unit ? <small>{unit}</small> : null}
      </span>
      {children}
    </div>
  );
}

export function Seg<T extends string | number>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string }) {
  return (
    <div className="seg" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Tip({ active, payload, label, fmt, lbl }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tt">
      <div className="t">{lbl ? lbl(payload[0]?.payload) : label ?? payload[0]?.payload?.label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey ?? p.name} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <i style={{ width: 8, height: 8, background: p.color || p.fill || p.payload?.fill, display: "inline-block" }} />
          <span>{p.name}:</span>
          <b>{fmt ? fmt(p.value, p.dataKey) : num(p.value, 1)}</b>
        </div>
      ))}
    </div>
  );
}

export function Legend({ items }: { items: { label: string; color: string; dash?: boolean }[] }) {
  return (
    <div className="legend">
      {items.map((i) => (
        <span key={i.label}>
          <i style={i.dash ? { background: "none", borderTop: `2px dashed ${i.color}`, height: 0, width: 14 } : { background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}
export function ClassLegend() {
  const c = useChart();
  return <Legend items={[{ label: "Tinggi 90–100", color: c.tinggi }, { label: "Sedang 70–89", color: c.sedang }, { label: "Rendah 0–69", color: c.rendah }]} />;
}

export function Empty() {
  const { error } = useData();
  return <div className="empty">{error ? <span>Data analisis gagal dimuat ({error}).</span> : "Memuat data analisis…"}</div>;
}

/** Tombol ganti tema: lingkaran membesar dari tombol (View Transitions), fallback pudar */
export function ThemeButton() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const d = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (reduce) return toggle();
    if (!d.startViewTransition) {
      const app = e.currentTarget.closest(".app");
      app?.classList.add("theme-fade");
      toggle();
      window.setTimeout(() => app?.classList.remove("theme-fade"), 400);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const t = d.startViewTransition(() => flushSync(toggle));
    t.ready
      .then(() =>
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
          { duration: 520, easing: "cubic-bezier(.4, 0, .2, 1)", pseudoElement: "::view-transition-new(root)" },
        ),
      )
      .catch(() => {});
  };
  return (
    <button className="icon-btn" onClick={onClick} aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"} title={dark ? "Mode terang" : "Mode gelap"}>
      {dark ? <SunIcon size={18} /> : <MoonIcon size={18} />}
    </button>
  );
}

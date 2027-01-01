/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  CalendarXIcon, ChartBarIcon, ChatCircleDotsIcon, GaugeIcon, LightningIcon, ListChecksIcon, SmileyIcon, StudentIcon, TrophyIcon,
} from "@phosphor-icons/react";
import { useData } from "../lib";
import { Badge, num, PageHead, Panel, Seg, Tip, useChart } from "./ui";

const ICONS: Record<string, any> = { lulus: StudentIcon, tinggi: TrophyIcon, absen: CalendarXIcon, engage: LightningIcon, wali: ChatCircleDotsIcon, puas: SmileyIcon };
const meets = (k: any, v: number) => (k.arah_baik === "naik" ? v >= k.target : v <= k.target);

export default function Kpi() {
  const { data } = useData();
  const c = useChart();
  const kpis = data.kpi_list;
  const [sel, setSel] = useState(kpis[0].id);
  const [filter, setFilter] = useState<"semua" | "aman" | "perhatian">("semua");
  const [by, setBy] = useState<"jenjang" | "mapel">("jenjang");
  const k = kpis.find((x: any) => x.id === sel);
  const ok = kpis.filter((x: any) => x.status === "aman").length;
  const shown = kpis.filter((x: any) => filter === "semua" || (filter === "aman" ? x.status === "aman" : x.status !== "aman"));
  const series = by === "jenjang" ? k.per_jenjang : k.per_mapel;
  const sorted = [...k.per_mapel].sort((a: any, b: any) => (k.arah_baik === "naik" ? b.nilai - a.nilai : a.nilai - b.nilai));
  const metMapel = k.per_mapel.filter((m: any) => meets(k, m.nilai)).length;
  const gap = k.nilai - k.target;
  const Icon = ICONS[k.id] ?? GaugeIcon;
  const unit = k.satuan === "%" ? "%" : ` ${k.satuan}`;

  return (
    <>
      <PageHead
        icon={<GaugeIcon size={14} weight="fill" />}
        kicker="KPI Monitoring"
        judul="Monitoring KPI"
        desc={`Enam indikator kinerja akademik. ${ok} dari ${kpis.length} sesuai target. Pilih kartu untuk melihat rinciannya per jenjang dan mata pelajaran. Target adalah asumsi kelompok.`}
        right={
          <Seg
            label="Filter status KPI"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "semua", label: `Semua (${kpis.length})` },
              { value: "aman", label: `Sesuai target (${ok})` },
              { value: "perhatian", label: `Perlu perhatian (${kpis.length - ok})` },
            ]}
          />
        }
      />
      <div className="grid g3">
        {shown.map((x: any) => {
          const prog = x.arah_baik === "naik" ? x.nilai / x.target : x.target / x.nilai;
          const I = ICONS[x.id] ?? GaugeIcon;
          return (
            <button key={x.id} onClick={() => setSel(x.id)} className="stat kpi-card" aria-pressed={sel === x.id}>
              <div className="top">
                <span className="lbl">{x.nama}</span>
                <span className="ic"><I size={18} weight="bold" /></span>
              </div>
              <span className="v">
                {num(x.nilai, 1)}
                <small>{x.satuan}</small>
              </span>
              <div className="meter" aria-hidden title="Garis hitam = target">
                <i style={{ width: `${Math.min(100, Math.max(4, prog * 80))}%`, background: x.status === "aman" ? "var(--good)" : x.status === "waspada" ? "var(--warn)" : "var(--bad)" }} />
                <b style={{ left: "80%" }} />
              </div>
              <div className="kpi-foot">
                <Badge status={x.status} />
                <span className="d">Target {x.arah_baik === "naik" ? "≥" : "≤"} {num(x.target)}</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid g-2-1">
        <Panel
          title={k.nama}
          sub={`${by === "jenjang" ? "Per jenjang" : "Per mata pelajaran"} · ${k.deskripsi}`}
          icon={<Icon size={18} />}
          right={<Seg label="Rincian menurut" value={by} onChange={setBy} options={[{ value: "jenjang", label: "Jenjang" }, { value: "mapel", label: "Mapel" }]} />}
          note={k.catatan_target}
        >
          <div className="chart" style={{ minHeight: 310 }}>
            <ResponsiveContainer>
              <BarChart data={series} margin={{ top: 14, right: 12, left: 0, bottom: by === "mapel" ? 30 : 0 }} barCategoryGap={by === "mapel" ? "18%" : "38%"}>
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="label" tick={c.AX} tickLine={false} axisLine={c.axisLine} interval={0} angle={by === "mapel" ? -35 : 0} textAnchor={by === "mapel" ? "end" : "middle"} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} width={44} domain={[0, (max: number) => Math.max(max, k.target) * 1.15]} tickFormatter={(v) => num(v)} />
                <ReferenceLine y={k.target} stroke={c.ref} strokeDasharray="4 4" label={{ value: `Target ${num(k.target)}`, position: "insideTopRight", fill: c.text2, fontSize: 11 }} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v, 1)}${unit}`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="nilai" name={k.nama} radius={0}>
                  {series.map((s: any) => <Cell key={s.label} fill={meets(k, s.nilai) ? c.accent : c.rendah} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Rincian indikator" sub="Perbandingan dan pencapaian" icon={<ListChecksIcon size={18} />}>
          <dl className="kv">
            <div><dt>Seluruh siswa</dt><dd><b>{num(k.nilai, 1)}</b>{unit}</dd></div>
            <div><dt>Target</dt><dd>{k.arah_baik === "naik" ? "≥" : "≤"} {num(k.target)}{unit}</dd></div>
            <div><dt>Selisih dari target</dt><dd style={{ color: meets(k, k.nilai) ? "var(--good)" : "var(--bad)" }}>{gap > 0 ? "+" : ""}{num(gap, 1)}</dd></div>
            {k.per_semester.map((s: any) => <div key={s.label}><dt>Semester {s.label}</dt><dd>{num(s.nilai, 1)}{unit}</dd></div>)}
            <div><dt>Mapel terbaik</dt><dd>{sorted[0].label} ({num(sorted[0].nilai, 1)})</dd></div>
            <div><dt>Mapel terlemah</dt><dd>{sorted[sorted.length - 1].label} ({num(sorted[sorted.length - 1].nilai, 1)})</dd></div>
            <div><dt>Mapel memenuhi target</dt><dd>{metMapel} dari {k.per_mapel.length}</dd></div>
            <div><dt>Arah yang baik</dt><dd>{k.arah_baik === "naik" ? "Makin tinggi" : "Makin rendah"}</dd></div>
            <div><dt>Status</dt><dd><Badge status={k.status} /></dd></div>
          </dl>
        </Panel>
      </div>

      <Panel title="Semua KPI sekilas" sub="Nilai per jenjang (SD · SMP · SMA). Garis putus-putus = target." icon={<ChartBarIcon size={18} />}>
        <div className="grid g3">
          {kpis.map((x: any) => (
            <button key={x.id} onClick={() => setSel(x.id)} style={{ textAlign: "left", background: "none", border: 0, padding: 0, cursor: "pointer", color: "inherit" }} aria-label={`Pilih ${x.nama}`}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, fontWeight: 500, color: "var(--text-2)" }}>
                <span>{x.nama}</span>
                <Badge status={x.status} icon={false}>{num(x.nilai, 1)}</Badge>
              </div>
              <div style={{ height: 80 }}>
                <ResponsiveContainer>
                  <BarChart data={x.per_jenjang} margin={{ top: 8, right: 2, left: 2, bottom: 0 }} barCategoryGap="30%">
                    <XAxis dataKey="label" tick={c.AX} tickLine={false} axisLine={false} />
                    <YAxis hide domain={[0, (max: number) => Math.max(max, x.target) * 1.1]} />
                    <ReferenceLine y={x.target} stroke={c.muted} strokeDasharray="3 3" />
                    <Tooltip content={<Tip fmt={(v: number) => `${num(v, 1)} ${x.satuan}`} />} cursor={{ fill: c.cursor }} />
                    <Bar dataKey="nilai" name={x.nama}>
                      {x.per_jenjang.map((s: any) => <Cell key={s.label} fill={meets(x, s.nilai) ? c.accent : c.rendah} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </button>
          ))}
        </div>
      </Panel>
    </>
  );
}

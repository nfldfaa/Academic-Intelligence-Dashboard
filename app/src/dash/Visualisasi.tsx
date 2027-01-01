/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from "recharts";
import { ChartBarIcon, ChartScatterIcon, FunnelIcon, GraphIcon, UsersIcon } from "@phosphor-icons/react";
import { useData, type Student } from "../lib";
import { ClassLegend, num, PageHead, Panel, Seg, Tip, useChart } from "./ui";

const C = ["H", "M", "L"] as const;
const NAME = { H: "Tinggi", M: "Sedang", L: "Rendah" } as const;

function group(rows: Student[], key: (s: Student) => string, pct = false) {
  const m = new Map<string, Student[]>();
  rows.forEach((s) => m.set(key(s), [...(m.get(key(s)) ?? []), s]));
  return [...m.entries()].map(([nama, g]) => {
    const o: Record<string, number | string> = { nama, jumlah: g.length };
    C.forEach((c) => {
      const n = g.filter((s) => s.aktual === c).length;
      o[NAME[c]] = pct ? (n / g.length) * 100 : n;
    });
    return o;
  });
}

export default function Visualisasi() {
  const { data } = useData();
  const c = useChart();
  const [jenjang, setJenjang] = useState("Semua");
  const [semester, setSemester] = useState("Semua");
  const rows: Student[] = useMemo(
    () => data.students.filter((s: Student) => (jenjang === "Semua" || s.jenjang === jenjang) && (semester === "Semua" || s.semester === semester)),
    [data, jenjang, semester],
  );
  const byMapel = useMemo(() => group(rows, (s) => s.mapel).sort((a, b) => (b.jumlah as number) - (a.jumlah as number)), [rows]);
  const hist = useMemo(() => {
    const out = Array.from({ length: 10 }, (_, i) => ({ rentang: `${i * 10}–${i * 10 + 10}`, Tinggi: 0, Sedang: 0, Rendah: 0 }));
    rows.forEach((s) => (out[Math.min(9, Math.floor(s.engagement / 10))][NAME[s.aktual]] += 1));
    return out;
  }, [rows]);
  const faktor = useMemo(
    () => [
      ...group(rows, (s) => (s.absen_tinggi ? "Absen > 7 hari" : "Absen ≤ 7 hari"), true),
      ...group(rows, (s) => (s.survei ? "Wali isi survei" : "Wali tidak isi"), true),
      ...group(rows, (s) => (s.puas ? "Wali puas" : "Wali kurang puas"), true),
      ...group(rows, (s) => `Wali: ${s.wali}`, true),
      ...group(rows, (s) => (s.jk === "M" ? "Laki-laki" : "Perempuan"), true),
    ],
    [rows],
  );
  const scatter = useMemo(() => C.map((k) => ({ k, pts: rows.filter((s) => s.aktual === k).map((s) => ({ x: s.materi, y: s.tangan, id: s.id })) })), [rows]);
  const rendah = rows.length ? (rows.filter((s) => s.aktual === "L").length / rows.length) * 100 : 0;
  const absenL = faktor.find((f) => f.nama === "Absen > 7 hari");

  return (
    <>
      <PageHead
        icon={<ChartBarIcon size={14} weight="fill" />}
        kicker="Data Visualization"
        judul="Visualisasi data"
        desc={`Pola nilai dan perilaku belajar ${rows.length} siswa yang tampil. ${num(rendah, 1)}% di antaranya bernilai Rendah.`}
      />
      <Panel title="Saring data" sub="Berlaku untuk semua grafik kecuali korelasi" icon={<FunnelIcon size={18} />}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
          <Seg label="Jenjang" value={jenjang} onChange={setJenjang} options={["Semua", "SD", "SMP", "SMA"].map((v) => ({ value: v, label: v === "Semua" ? "Semua jenjang" : v }))} />
          <Seg label="Semester" value={semester} onChange={setSemester} options={["Semua", "Ganjil", "Genap"].map((v) => ({ value: v, label: v === "Semua" ? "Semua semester" : v }))} />
        </div>
      </Panel>

      <div className="grid g-2-1">
        <Panel title="Label nilai per mata pelajaran" sub="Jumlah siswa, diurutkan dari mapel terbanyak" icon={<ChartBarIcon size={18} />} right={<ClassLegend />}>
          <div className="chart" style={{ minHeight: 320 }}>
            <ResponsiveContainer>
              <BarChart data={byMapel} margin={{ top: 6, right: 4, left: -14, bottom: 30 }} barCategoryGap="22%">
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="nama" tick={c.AX} tickLine={false} axisLine={c.axisLine} interval={0} angle={-35} textAnchor="end" />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v)} siswa`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="Tinggi" stackId="a" fill={c.tinggi} />
                <Bar dataKey="Sedang" stackId="a" fill={c.sedang} />
                <Bar dataKey="Rendah" stackId="a" fill={c.rendah} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Sebaran keterlibatan LMS" sub="Skor rata-rata 4 aktivitas, per rentang 10 poin" icon={<GraphIcon size={18} />}
          note="Hampir semua siswa dengan skor di bawah 30 bernilai Rendah.">
          <div className="chart" style={{ minHeight: 280 }}>
            <ResponsiveContainer>
              <BarChart data={hist} margin={{ top: 6, right: 4, left: -20, bottom: 0 }} barCategoryGap="8%">
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="rentang" tick={c.AX} tickLine={false} axisLine={c.axisLine} interval={1} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v)} siswa`} lbl={(p: any) => `Skor ${p.rentang}`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="Tinggi" stackId="a" fill={c.tinggi} />
                <Bar dataKey="Sedang" stackId="a" fill={c.sedang} />
                <Bar dataKey="Rendah" stackId="a" fill={c.rendah} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="Akses materi dan angkat tangan" sub="Satu titik = satu siswa, skala 0–100" icon={<ChartScatterIcon size={18} />} right={<ClassLegend />}>
          <div className="chart" style={{ minHeight: 330 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 8, right: 10, left: -14, bottom: 10 }}>
                <CartesianGrid stroke={c.grid} />
                <XAxis type="number" dataKey="x" name="Akses materi" domain={[0, 100]} tick={c.AX} tickLine={false} axisLine={c.axisLine} label={{ value: "Akses materi", position: "insideBottom", offset: -4, fill: c.text3, fontSize: 11 }} />
                <YAxis type="number" dataKey="y" name="Angkat tangan" domain={[0, 100]} tick={c.AX} tickLine={false} axisLine={false} />
                <ZAxis range={[26, 26]} />
                <Tooltip content={<Tip lbl={(p: any) => p?.id} fmt={(v: number) => num(v)} />} cursor={{ strokeDasharray: "3 3", stroke: c.muted }} />
                {scatter.map((g) => <Scatter key={g.k} name={NAME[g.k]} data={g.pts} fill={c.kelas[NAME[g.k]]} fillOpacity={0.75} />)}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Kehadiran, orang tua, dan jenis kelamin" sub="Komposisi label nilai per kelompok, dalam persen" icon={<UsersIcon size={18} />} right={<ClassLegend />}
          note={absenL ? `Dari siswa yang absen lebih dari 7 hari, ${num(absenL.Rendah as number, 1)}% bernilai Rendah.` : undefined}>
          <div className="chart" style={{ minHeight: 330 }}>
            <ResponsiveContainer>
              <BarChart data={faktor} layout="vertical" margin={{ top: 0, right: 8, left: 0, bottom: 0 }} barCategoryGap="24%">
                <XAxis type="number" domain={[0, 100]} tick={c.AX} tickLine={false} axisLine={c.axisLine} tickFormatter={(v) => `${v}%`} />
                <YAxis type="category" dataKey="nama" tick={{ ...c.AX, fontSize: 11 }} tickLine={false} axisLine={false} width={118} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v, 1)}%`} lbl={(p: any) => `${p.nama} · ${p.jumlah} siswa`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="Tinggi" stackId="a" fill={c.tinggi} />
                <Bar dataKey="Sedang" stackId="a" fill={c.sedang} />
                <Bar dataKey="Rendah" stackId="a" fill={c.rendah} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <Panel title="Korelasi faktor dengan nilai" sub="Korelasi Pearson terhadap label nilai (Rendah = 0, Sedang = 1, Tinggi = 2), seluruh 480 siswa" icon={<GraphIcon size={18} />}
        note="Korelasi menunjukkan hubungan, bukan sebab. Pengaruh tiap faktor saat digabung ada di halaman Analisis Cerdas.">
        <div className="chart" style={{ minHeight: 300 }}>
          <ResponsiveContainer>
            <BarChart data={data.korelasi} layout="vertical" margin={{ left: 0, right: 40, top: 0, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke={c.grid} />
              <XAxis type="number" domain={[-1, 1]} tick={c.AX} tickLine={false} axisLine={c.axisLine} />
              <YAxis type="category" dataKey="fitur" tick={{ ...c.AX, fontSize: 11 }} tickLine={false} axisLine={false} width={130} />
              <Tooltip content={<Tip fmt={(v: number) => num(v, 2)} lbl={(p: any) => p.fitur} />} cursor={{ fill: c.cursor }} />
              <Bar dataKey="r" name="Korelasi" label={{ position: "right", fontSize: 11, fill: c.text2, fontFamily: "Outfit Variable, Outfit, sans-serif", formatter: (v: unknown) => num(Number(v), 2) }}>
                {data.korelasi.map((k: { fitur: string; r: number }) => <Cell key={k.fitur} fill={k.r < 0 ? c.rendah : c.accent} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </>
  );
}

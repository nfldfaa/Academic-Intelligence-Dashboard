import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from "recharts";
import { Card, fmt, PageHead, useData, usePalette, type Student } from "../lib";
import { Legend3, Tip } from "./charts";

const C = ["H", "M", "L"] as const;
const NAME = { H: "Tinggi", M: "Sedang", L: "Rendah" } as const;

function group(rows: Student[], key: (s: Student) => string, pctMode = false) {
  const m = new Map<string, Student[]>();
  rows.forEach((s) => m.set(key(s), [...(m.get(key(s)) ?? []), s]));
  return [...m.entries()].map(([nama, g]) => {
    const o: Record<string, number | string> = { nama, jumlah: g.length };
    C.forEach((c) => {
      const n = g.filter((s) => s.aktual === c).length;
      o[NAME[c]] = pctMode ? (n / g.length) * 100 : n;
    });
    return o;
  });
}

export default function Visualisasi() {
  const { data } = useData();
  const P = usePalette();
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
  const absen = useMemo(() => group(rows, (s) => (s.absen_tinggi ? "Absen > 7 hari" : "Absen ≤ 7 hari"), true).sort((a) => (a.nama === "Absen ≤ 7 hari" ? -1 : 1)), [rows]);
  const survei = useMemo(() => group(rows, (s) => (s.survei ? "Wali isi survei" : "Wali tidak isi"), true).sort((a) => (a.nama === "Wali isi survei" ? -1 : 1)), [rows]);
  const jk = useMemo(() => group(rows, (s) => (s.jk === "M" ? "Laki-laki" : "Perempuan"), true), [rows]);
  const wali = useMemo(() => group(rows, (s) => `Wali: ${s.wali}`, true), [rows]);
  const scatter = useMemo(() => C.map((c) => ({ c, pts: rows.filter((s) => s.aktual === c).map((s) => ({ x: s.materi, y: s.tangan, id: s.id })) })), [rows]);

  const Filter = ({ v, set, opts, label }: { v: string; set: (x: string) => void; opts: string[]; label: string }) => (
    <div className="seg" role="group" aria-label={label}>
      {opts.map((o) => (
        <button key={o} className={v === o ? "on" : ""} onClick={() => set(o)} aria-pressed={v === o}>{o}</button>
      ))}
    </div>
  );

  const stacked100 = (d: Record<string, number | string>[], h = 150) => (
    <div style={{ height: h }}>
      <ResponsiveContainer>
        <BarChart data={d} layout="vertical" barCategoryGap="26%">
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis type="category" dataKey="nama" tickLine={false} axisLine={false} width={116} tick={{ fontSize: 13 }} />
          <Tooltip content={<Tip unit="%" />} cursor={{ fill: P.cursor }} />
          <Bar dataKey="Tinggi" stackId="a" fill={P.Tinggi} radius={[10, 0, 0, 10]} />
          <Bar dataKey="Sedang" stackId="a" fill={P.Sedang} />
          <Bar dataKey="Rendah" stackId="a" fill={P.Rendah} radius={[0, 10, 10, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );

  return (
    <div className="g">
      <PageHead
        eyebrow="Komponen 3 · Data Visualization"
        title="Pola kinerja dan perilaku belajar"
        desc={`Menampilkan ${rows.length} siswa. Pilih jenjang dan semester untuk menyaring semua grafik di halaman ini.`}
        right={
          <div className="filters">
            <Filter v={jenjang} set={setJenjang} opts={["Semua", "SD", "SMP", "SMA"]} label="Jenjang" />
            <Filter v={semester} set={setSemester} opts={["Semua", "Ganjil", "Genap"]} label="Semester" />
          </div>
        }
      />

      <Card title="Kinerja per mata pelajaran" sub="Jumlah siswa per label nilai" action={<Legend3 />}>
        <div style={{ height: 300 }}>
          <ResponsiveContainer>
            <BarChart data={byMapel} barCategoryGap="24%">
              <CartesianGrid vertical={false} stroke={P.grid} />
              <XAxis dataKey="nama" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12 }} />
              <YAxis tickLine={false} axisLine={false} width={30} allowDecimals={false} />
              <Tooltip content={<Tip unit=" siswa" />} cursor={{ fill: P.cursor }} />
              <Bar dataKey="Tinggi" stackId="a" fill={P.Tinggi} />
              <Bar dataKey="Sedang" stackId="a" fill={P.Sedang} />
              <Bar dataKey="Rendah" stackId="a" fill={P.Rendah} radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="g-12">
        <Card className="c6" title="Sebaran skor keterlibatan" sub="Rata-rata 4 aktivitas LMS, dikelompokkan per 10 poin">
          <div style={{ height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={hist} barCategoryGap="12%">
                <CartesianGrid vertical={false} stroke={P.grid} />
                <XAxis dataKey="rentang" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                <YAxis tickLine={false} axisLine={false} width={30} allowDecimals={false} />
                <Tooltip content={<Tip unit=" siswa" />} cursor={{ fill: P.cursor }} />
                <Bar dataKey="Tinggi" stackId="a" fill={P.Tinggi} />
                <Bar dataKey="Sedang" stackId="a" fill={P.Sedang} />
                <Bar dataKey="Rendah" stackId="a" fill={P.Rendah} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="faint sm" style={{ marginTop: 8 }}>Siswa bernilai Rendah hampir semuanya berada di skor keterlibatan di bawah 40.</p>
        </Card>
        <Card className="c6" title="Akses materi vs angkat tangan" sub="Tiap titik adalah satu siswa" action={<Legend3 />}>
          <div style={{ height: 290 }}>
            <ResponsiveContainer>
              <ScatterChart margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
                <CartesianGrid stroke={P.grid} />
                <XAxis type="number" dataKey="x" name="Akses materi" domain={[0, 100]} tickLine={false} axisLine={false} label={{ value: "Akses materi", position: "insideBottom", offset: -4, fontSize: 12 }} />
                <YAxis type="number" dataKey="y" name="Angkat tangan" domain={[0, 100]} tickLine={false} axisLine={false} width={34} />
                <ZAxis range={[28, 28]} />
                <Tooltip cursor={{ strokeDasharray: "3 3" }} content={({ active, payload }) => active && payload?.length ? (
                  <div className="tt"><b>{payload[0].payload.id}</b>Akses materi {payload[0].payload.x} · Angkat tangan {payload[0].payload.y}</div>
                ) : null} />
                {scatter.map((s) => <Scatter key={s.c} name={NAME[s.c]} data={s.pts} fill={P[NAME[s.c]]} fillOpacity={0.75} />)}
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="g-12">
        <Card className="c6" title="Kehadiran dan peran wali" sub="Persentase label nilai dalam tiap kelompok" action={<Legend3 />}>
          {stacked100(absen)}
          {stacked100(survei)}
        </Card>
        <Card className="c6" title="Jenis kelamin dan wali utama" sub="Persentase label nilai dalam tiap kelompok">
          {stacked100(jk)}
          {stacked100(wali)}
        </Card>
      </div>

      <Card title="Korelasi faktor dengan nilai" sub="Korelasi Pearson terhadap label nilai (Rendah=0, Sedang=1, Tinggi=2), seluruh 480 siswa">
        <div style={{ height: 280 }}>
          <ResponsiveContainer>
            <BarChart data={data.korelasi} layout="vertical" margin={{ left: 10, right: 30 }}>
              <CartesianGrid horizontal={false} stroke={P.grid} />
              <XAxis type="number" domain={[-1, 1]} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="fitur" tickLine={false} axisLine={false} width={130} tick={{ fontSize: 13 }} />
              <Tooltip content={<Tip />} cursor={{ fill: P.cursor }} />
              <Bar dataKey="r" name="Korelasi" radius={[8, 8, 8, 8]} label={{ position: "right", fontSize: 12, fill: P.text2, formatter: (v: unknown) => fmt(Number(v), 2) }}>
                {data.korelasi.map((c: { fitur: string; r: number }) => <Cell key={c.fitur} fill={c.r < 0 ? P.Rendah : P.Tinggi} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

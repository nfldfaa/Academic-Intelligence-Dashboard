/* eslint-disable @typescript-eslint/no-explicit-any */
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ArrowRightIcon, BrainIcon, CalendarXIcon, ChartBarIcon, GaugeIcon, LightbulbIcon, LightningIcon, SquaresFourIcon, StudentIcon, UsersThreeIcon, WarningIcon,
} from "@phosphor-icons/react";
import type { Student } from "../lib";
import { useData } from "../lib";
import { DataTable } from "./table";
import { Badge, ClassLegend, ClassTag, num, PageHead, Panel, riskStatus, Stat, STATUS_OPTS, Tip, useChart } from "./ui";

export default function Overview() {
  const { data } = useData();
  const c = useChart();
  const k = data.kpi;
  const m = data.model;
  const best = m.evaluasi.find((e: any) => e.model === m.terbaik);
  const recs = data.rekomendasi.slice(0, 3);
  const kpis = data.kpi_list;
  const ok = kpis.filter((x: any) => x.status === "aman").length;
  const lulus = kpis.find((x: any) => x.id === "lulus");
  const seg = data.segmen.daftar;
  const kurang = seg[seg.length - 1];
  const top: Student[] = [...data.students].sort((a: Student, b: Student) => b.risiko - a.risiko).slice(0, 10);
  const signals = [
    { t: "Prediksi label nilai", s: `${m.terbaik}, lebih baik dari tebakan dasar ${num(m.baseline, 1)}%`, k: num(best.cv_acc, 1), u: "% akurat" },
    { t: "Siswa bernilai Rendah tertangkap", s: `Recall kelas Rendah pada ${m.uji} siswa data uji`, k: num(m.recall_L, 0), u: "%" },
    { t: `Segmen "${kurang.nama}"`, s: `${num(kurang.persen_L, 1)}% di antaranya bernilai Rendah`, k: String(kurang.jumlah), u: "siswa" },
    { t: "Faktor terkuat", s: `${m.importance[0].fitur}, lalu ${m.importance[1].fitur.toLowerCase()} dan ${m.importance[2].fitur.toLowerCase()}`, k: num(m.importance[0].nilai, 1), u: "poin F1" },
  ];

  return (
    <>
      <PageHead
        icon={<SquaresFourIcon size={14} weight="fill" />}
        kicker="Dashboard Overview"
        judul="Ringkasan akademik"
        desc={`Kondisi ${k.total_siswa} siswa dari data LMS satu tahun ajaran: kelulusan KKM, siswa berisiko, kehadiran, dan tindakan yang paling mendesak.`}
        right={
          <Link to="/dashboard/rekomendasi" className="btn-p">
            <LightbulbIcon size={16} weight="fill" /> Lihat rekomendasi
          </Link>
        }
      />

      <div className="grid g4">
        <Stat hero label="Lulus KKM (nilai ≥ 70)" value={num(k.estimasi_lulus_kkm, 1)} unit="%" icon={<StudentIcon size={18} weight="bold" />}>
          <span className="d">target {lulus?.target}% · {num(k.persen_rendah, 1)}% masih di bawah KKM</span>
        </Stat>
        <Stat label="Siswa risiko tinggi" value={num(k.risiko_tinggi)} unit="siswa" icon={<WarningIcon size={18} weight="bold" />}>
          <span className="d">{num(k.risiko_sedang)} siswa lain di level sedang</span>
        </Stat>
        <Stat label="Absen lebih dari 7 hari" value={num(k.persen_absen_tinggi, 1)} unit="%" icon={<CalendarXIcon size={18} weight="bold" />}>
          <span className="d">Ganjil {num(k.per_semester.Ganjil.absen, 1)}% · Genap {num(k.per_semester.Genap.absen, 1)}%</span>
        </Stat>
        <Stat label="Keterlibatan LMS" value={num(k.rata_engagement, 1)} unit="poin" icon={<LightningIcon size={18} weight="bold" />}>
          <span className="d">rata-rata 4 aktivitas · target 60</span>
        </Stat>
      </div>

      <div className="grid g-2-1">
        <Panel title="Label nilai per jenjang" sub="Jumlah siswa per label · SD, SMP, SMA" icon={<ChartBarIcon size={18} />} right={<ClassLegend />}>
          <div className="chart" style={{ minHeight: 270 }}>
            <ResponsiveContainer>
              <BarChart data={data.dist.jenjang} margin={{ top: 6, right: 4, left: -14, bottom: 0 }} barCategoryGap="30%">
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="nama" tick={c.AX} tickLine={false} axisLine={c.axisLine} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} />
                <Tooltip content={<Tip fmt={(v: number) => `${num(v)} siswa`} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="Tinggi" stackId="a" fill={c.tinggi} />
                <Bar dataKey="Sedang" stackId="a" fill={c.sedang} />
                <Bar dataKey="Rendah" stackId="a" fill={c.rendah} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Butuh perhatian" sub="Rekomendasi prioritas tertinggi" icon={<LightbulbIcon size={18} />}>
          <div className="list fill">
            {recs.map((r: any) => (
              <Link key={r.id} to="/dashboard/rekomendasi" className="list-item" style={{ textDecoration: "none", color: "inherit" }}>
                <span>
                  <div className="t" title={r.judul}>{r.judul}</div>
                  <div className="s">{r.dampak}. {r.tindakan}</div>
                </span>
                <Badge status={r.prioritas === "Tinggi" ? "kritis" : r.prioritas === "Sedang" ? "waspada" : "info"} icon={false}>{r.prioritas}</Badge>
              </Link>
            ))}
          </div>
          <Link to="/dashboard/rekomendasi" className="link" style={{ marginTop: 10 }}>
            Semua {data.rekomendasi.length} rekomendasi <ArrowRightIcon size={14} weight="bold" />
          </Link>
        </Panel>
      </div>

      <div className="grid g-2-1">
        <Panel title="Perilaku belajar per label nilai" sub="Rata-rata aktivitas LMS, skala 0–100" icon={<UsersThreeIcon size={18} />} right={<ClassLegend />}
          note="Siswa bernilai Tinggi membuka materi rata-rata empat kali lebih sering daripada siswa bernilai Rendah.">
          <div className="chart" style={{ minHeight: 250 }}>
            <ResponsiveContainer>
              <BarChart data={data.behavior_by_class} margin={{ top: 6, right: 4, left: -14, bottom: 0 }} barGap={3} barCategoryGap="22%">
                <CartesianGrid {...c.GRID} />
                <XAxis dataKey="metrik" tick={c.AX} tickLine={false} axisLine={c.axisLine} interval={0} />
                <YAxis tick={c.AX} tickLine={false} axisLine={false} domain={[0, 100]} />
                <Tooltip content={<Tip fmt={(v: number) => num(v, 1)} lbl={(p: any) => p.metrik} />} cursor={{ fill: c.cursor }} />
                <Bar dataKey="Tinggi" fill={c.tinggi} />
                <Bar dataKey="Sedang" fill={c.sedang} />
                <Bar dataKey="Rendah" fill={c.rendah} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Sinyal kecerdasan" sub="Ringkasan hasil model" icon={<BrainIcon size={18} />}>
          <div className="list fill">
            {signals.map((x) => (
              <Link key={x.t} to="/dashboard/analisis" className="list-item" style={{ textDecoration: "none", color: "inherit" }}>
                <span>
                  <div className="t">{x.t}</div>
                  <div className="s">{x.s}</div>
                </span>
                <span className="k">{x.k}<small>{x.u}</small></span>
              </Link>
            ))}
          </div>
        </Panel>
      </div>

      <div className="grid g2">
        <Panel title="Status KPI" sub={`${ok} dari ${kpis.length} indikator sesuai target`} icon={<GaugeIcon size={18} />} right={<Link to="/dashboard/kpi" className="link">Detail <ArrowRightIcon size={14} weight="bold" /></Link>}>
          <DataTable
            rows={kpis}
            rowKey={(x: any) => x.id}
            search={(x: any) => x.nama}
            searchLabel="Cari indikator"
            filters={[
              { label: "Status", options: STATUS_OPTS, test: (x: any, v) => x.status === v },
              { label: "Arah baik", options: [{ value: "naik", label: "Makin tinggi" }, { value: "turun", label: "Makin rendah" }], test: (x: any, v) => x.arah_baik === v },
            ]}
            maxHeight="none"
            cols={[
              { key: "nama", label: "Indikator", sort: (x: any) => x.nama },
              { key: "nilai", label: "Nilai", num: true, sort: (x: any) => x.nilai, render: (x: any) => <><b>{num(x.nilai, 1)}</b> <span className="muted" style={{ fontSize: 12 }}>{x.satuan}</span></> },
              { key: "target", label: "Target", num: true, render: (x: any) => `${x.arah_baik === "naik" ? "≥" : "≤"} ${num(x.target)}` },
              { key: "status", label: "Status", sort: (x: any) => x.status, render: (x: any) => <Badge status={x.status} /> },
            ]}
          />
        </Panel>
        <Panel title="Skor risiko tertinggi" sub="10 siswa yang paling perlu dibantu" icon={<WarningIcon size={18} />} right={<Link to="/dashboard/monitoring" className="link">Semua siswa <ArrowRightIcon size={14} weight="bold" /></Link>}>
          <DataTable
            rows={top}
            rowKey={(s: Student) => s.id}
            maxHeight="none"
            compact
            cols={[
              { key: "id", label: "Siswa", render: (s: Student) => <Link to={`/dashboard/monitoring?q=${s.id}`} className="link">{s.id}</Link> },
              { key: "kelas", label: "Kelas · mapel", render: (s: Student) => <span style={{ whiteSpace: "nowrap" }}>{s.jenjang} {s.kelas} · {s.mapel}</span> },
              { key: "aktual", label: "Nilai", render: (s: Student) => <ClassTag c={s.aktual} /> },
              { key: "risiko", label: "Skor", num: true, render: (s: Student) => <><b>{num(s.risiko)}</b> <Badge status={riskStatus(s.level)} icon={false}>{s.level}</Badge></> },
            ]}
          />
        </Panel>
      </div>
    </>
  );
}

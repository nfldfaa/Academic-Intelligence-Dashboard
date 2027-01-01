import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRightIcon, CalendarBlankIcon, UsersThreeIcon, WarningIcon, LightningIcon } from "@phosphor-icons/react";
import { auth, Card, fmt, LevelBadge, TickGauge, useData, usePalette, type Student } from "../lib";
import { Legend3, Tip } from "./charts";

function greet() {
  const h = new Date().getHours();
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
}

export default function Overview() {
  const { data } = useData();
  const P = usePalette();
  const k = data.kpi;
  const user = auth.get();
  const top: Student[] = [...data.students].sort((a: Student, b: Student) => b.risiko - a.risiko).slice(0, 6);
  const topFactor = data.model.importance.slice(0, 3).map((f: { fitur: string }) => f.fitur);
  const sem = k.per_semester;

  return (
    <div className="g">
      <div className="g-12">
        <Card className="grad c8">
          <p style={{ opacity: 0.9 }}>{greet()}, {user?.nama}</p>
          <div className="ws-title" style={{ textAlign: "left", marginTop: 4 }}>Ruang Kerja Akademik</div>
          <div style={{ display: "flex", alignItems: "end", gap: 18, flexWrap: "wrap", margin: "22px 0 18px" }}>
            <div className="num" style={{ fontSize: "clamp(56px,7vw,88px)", fontWeight: 500, letterSpacing: "-.045em", lineHeight: 0.9 }}>
              {fmt(k.estimasi_lulus_kkm)}%
            </div>
            <p style={{ maxWidth: 280, opacity: 0.92, paddingBottom: 6 }}>siswa mencapai nilai ≥ 70 (lulus KKM). Target sekolah 85%.</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <span className="chip glass">Faktor terkuat:</span>
            {topFactor.map((f: string) => <span className="chip glass" key={f}>{f}</span>)}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, gap: 12, flexWrap: "wrap", opacity: 0.92 }} className="sm">
            <span>Sumber: LMS Kalboard 360 (data publik)</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><CalendarBlankIcon size={14} /> Diolah {new Date(data.meta.dibangun).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
          </div>
        </Card>
        <Card className="c4" title="Distribusi kinerja" sub="Proporsi siswa per label nilai">
          <TickGauge value={k.persen_tinggi + k.persen_sedang} label={<span className="num">{fmt(k.persen_tinggi)}%</span>} sub="nilai Tinggi" size={240} />
          <div className="list-dense" style={{ marginTop: 18 }}>
            {[["H", "Tinggi · 90–100", k.persen_tinggi], ["M", "Sedang · 70–89", k.persen_sedang], ["L", "Rendah · 0–69", k.persen_rendah]].map(([c, l, v]) => (
              <div className="mini-row" key={c as string}>
                <span className={`cls cls-${c}`}>{l}</span>
                <b className="num" style={{ fontWeight: 500 }}>{fmt(v as number)}%</b>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="g-12">
        {[
          { ic: UsersThreeIcon, v: k.total_siswa, u: "siswa", l: "Total siswa dipantau", s: `${data.dist.jenjang.map((j: { nama: string; jumlah: number }) => `${j.nama} ${j.jumlah}`).join(" · ")}` },
          { ic: WarningIcon, v: k.risiko_tinggi, u: "siswa", l: "Skor risiko tinggi (≥ 60)", s: `${k.risiko_sedang} siswa lain di level sedang` },
          { ic: CalendarBlankIcon, v: fmt(k.persen_absen_tinggi), u: "%", l: "Absen lebih dari 7 hari", s: `Ganjil ${fmt(sem.Ganjil.absen)}% · Genap ${fmt(sem.Genap.absen)}%` },
          { ic: LightningIcon, v: fmt(k.rata_engagement), u: "/100", l: "Rata-rata keterlibatan LMS", s: "Target 60" },
        ].map((x) => (
          <Card className="c3 kpi" key={x.l}>
            <span className="feat" style={{ minHeight: 0 }}><span className="ic"><x.ic size={20} /></span></span>
            <div className="v num" style={{ marginTop: 10 }}>{x.v}<small>{x.u}</small></div>
            <div className="l">{x.l}</div>
            <div className="faint sm">{x.s}</div>
          </Card>
        ))}
      </div>

      <div className="g-12">
        <Card className="c7" title="Kinerja per jenjang" sub="Jumlah siswa per label nilai" action={<Legend3 />}>
          <div style={{ height: 280 }}>
            <ResponsiveContainer>
              <BarChart data={data.dist.jenjang} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke={P.grid} />
                <XAxis dataKey="nama" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} width={34} />
                <Tooltip content={<Tip unit=" siswa" />} cursor={{ fill: P.cursor }} />
                <Bar dataKey="Tinggi" stackId="a" fill={P.Tinggi} />
                <Bar dataKey="Sedang" stackId="a" fill={P.Sedang} />
                <Bar dataKey="Rendah" stackId="a" fill={P.Rendah} radius={[10, 10, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="c5" title="Perlu perhatian" sub="6 skor risiko tertinggi" action={<Link to="/dashboard/monitoring" className="btn btn-ghost btn-sm">Semua <ArrowRightIcon size={14} /></Link>}>
          <div className="list-dense">
            {top.map((s) => (
              <Link to={`/dashboard/monitoring?q=${s.id}`} className="mini-row" key={s.id} style={{ textDecoration: "none" }}>
                <div style={{ minWidth: 0 }}>
                  <b style={{ fontWeight: 500 }}>{s.id}</b> <span className="muted sm">{s.jenjang} {s.kelas} · {s.mapel}</span>
                  <div className="faint xs" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.rekomendasi[0].aksi}</div>
                </div>
                <div style={{ textAlign: "right", flex: "none" }}>
                  <div className="num" style={{ fontSize: 20, fontWeight: 500 }}>{Math.round(s.risiko)}</div>
                  <LevelBadge level={s.level} />
                </div>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="g-12">
        <Card className="c6" title="Perilaku belajar per label nilai" sub="Rata-rata aktivitas di LMS (skala 0–100)" action={<Legend3 />}>
          <div style={{ height: 270 }}>
            <ResponsiveContainer>
              <BarChart data={data.behavior_by_class} barGap={4} barCategoryGap="22%">
                <CartesianGrid vertical={false} stroke={P.grid} />
                <XAxis dataKey="metrik" tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={30} domain={[0, 100]} />
                <Tooltip content={<Tip />} cursor={{ fill: P.cursor }} />
                <Bar dataKey="Tinggi" fill={P.Tinggi} radius={[8, 8, 8, 8]} />
                <Bar dataKey="Sedang" fill={P.Sedang} radius={[8, 8, 8, 8]} />
                <Bar dataKey="Rendah" fill={P.Rendah} radius={[8, 8, 8, 8]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="c6" title="Segmen keterlibatan siswa" sub={`K-Means, ${data.segmen.k} segmen dari 4 aktivitas LMS`} action={<Link to="/dashboard/analisis" className="btn btn-ghost btn-sm">Analisis <ArrowRightIcon size={14} /></Link>}>
          <div className="list-dense">
            {data.segmen.daftar.map((s: { nama: string; jumlah: number; persen: number; engagement: number; persen_L: number }) => (
              <div key={s.nama} style={{ padding: "14px 16px", borderRadius: 18, background: "var(--surface-2)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                  <b style={{ fontWeight: 500 }}>{s.nama}</b>
                  <span className="muted sm num">{s.jumlah} siswa · {fmt(s.persen)}%</span>
                </div>
                <div className="progress" style={{ margin: "10px 0 6px" }}><span style={{ width: `${s.engagement}%` }} /></div>
                <div className="faint xs">Keterlibatan {fmt(s.engagement)} · {fmt(s.persen_L)}% bernilai Rendah</div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CheckCircleIcon, WarningCircleIcon } from "@phosphor-icons/react";
import { Card, fmt, PageHead, useData, usePalette } from "../lib";
import { Tip } from "./charts";

type Target = { nama: string; nilai: number; target: number; satuan: string; arah: "naik" | "turun" };

export default function Kpi() {
  const { data } = useData();
  const P = usePalette();
  const sem = data.kpi.per_semester;
  const met = (t: Target) => (t.arah === "naik" ? t.nilai >= t.target : t.nilai <= t.target);
  const reached = data.targets.filter(met).length;
  const mapel = [...data.dist.mapel].sort((a, b) => b.persen_L - a.persen_L);
  const LIMIT = 20;

  return (
    <div className="g">
      <PageHead
        eyebrow="Komponen 2 · KPI Monitoring"
        title="Indikator kinerja akademik"
        desc="Enam indikator kunci dibandingkan dengan target sekolah. Target adalah asumsi kelompok untuk simulasi kebijakan, bukan angka resmi."
        right={<span className="chip"><span className="dot" /> {reached} dari {data.targets.length} target tercapai</span>}
      />
      <div className="g-12">
        {data.targets.map((t: Target) => {
          const ok = met(t);
          const max = Math.max(100, t.target * 1.2);
          const gap = Math.abs(t.nilai - t.target);
          return (
            <Card className="c4 kpi" key={t.nama}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <span className="l">{t.nama}</span>
                <span className={`badge ${ok ? "ok" : "bad"}`} style={{ display: "inline-flex", gap: 4, alignItems: "center", height: "fit-content" }}>
                  {ok ? <CheckCircleIcon size={13} weight="fill" /> : <WarningCircleIcon size={13} weight="fill" />}
                  {ok ? "Tercapai" : "Belum"}
                </span>
              </div>
              <div className="v num">{fmt(t.nilai)}<small>{t.satuan || "/100"}</small></div>
              <div className="progress" style={{ margin: "8px 0 6px" }}>
                <span style={{ width: `${(t.nilai / max) * 100}%` }} />
                <i style={{ left: `${(t.target / max) * 100}%` }} title="Target" />
              </div>
              <div className="faint sm">
                Target {t.arah === "naik" ? "≥" : "≤"} {t.target}{t.satuan} · {ok ? "lebih baik" : "kurang"} {fmt(gap)}{t.satuan ? " poin" : ""}
              </div>
            </Card>
          );
        })}
      </div>

      <div className="g-12">
        <Card className="c7" title="Proporsi nilai Rendah per mata pelajaran" sub={`Garis batas ${LIMIT}%: mapel di atas garis menjadi prioritas remedial`}>
          <div style={{ height: 320 }}>
            <ResponsiveContainer>
              <BarChart data={mapel} barCategoryGap="24%">
                <CartesianGrid vertical={false} stroke={P.grid} />
                <XAxis dataKey="nama" tickLine={false} axisLine={false} interval={0} angle={-30} textAnchor="end" height={60} tick={{ fontSize: 12 }} />
                <YAxis tickLine={false} axisLine={false} width={34} unit="%" />
                <Tooltip content={<Tip unit="%" />} cursor={{ fill: P.cursor }} />
                <ReferenceLine y={LIMIT} stroke={P.ink} strokeDasharray="4 4" />
                <Bar dataKey="persen_L" name="Nilai Rendah" radius={[10, 10, 10, 10]}>
                  {mapel.map((m) => <Cell key={m.nama} fill={m.persen_L > LIMIT ? P.Rendah : P.bar} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="c5" title="Perbandingan semester" sub="Ganjil dan Genap">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Indikator</th><th>Ganjil</th><th>Genap</th><th>Arah</th></tr>
              </thead>
              <tbody>
                {[
                  { n: "Jumlah siswa", a: sem.Ganjil.jumlah, b: sem.Genap.jumlah, u: "", good: 0 },
                  { n: "Nilai Rendah", a: sem.Ganjil.persen_rendah, b: sem.Genap.persen_rendah, u: "%", good: -1 },
                  { n: "Absen > 7 hari", a: sem.Ganjil.absen, b: sem.Genap.absen, u: "%", good: -1 },
                  { n: "Keterlibatan LMS", a: sem.Ganjil.engagement, b: sem.Genap.engagement, u: "", good: 1 },
                ].map((r) => {
                  const d = r.b - r.a;
                  const better = r.good === 0 ? null : r.good * d > 0;
                  return (
                    <tr key={r.n} style={{ cursor: "default" }}>
                      <td>{r.n}</td>
                      <td className="num">{fmt(r.a)}{r.u}</td>
                      <td className="num">{fmt(r.b)}{r.u}</td>
                      <td>{better === null ? <span className="faint">–</span> : <span className={`delta ${better ? "up" : "down"}`}>{d > 0 ? "▲" : "▼"} {fmt(Math.abs(d))}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="callout" style={{ marginTop: 16 }}>
            <WarningCircleIcon size={18} />
            <span>Data ini potongan satu tahun ajaran, bukan deret waktu. Perbandingan semester dibaca sebagai perbedaan antar kelompok siswa, bukan tren.</span>
          </div>
        </Card>
      </div>

      <Card title="KPI per jenjang" sub="Untuk membandingkan SD, SMP, dan SMA">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Jenjang</th><th>Siswa</th><th>Tinggi</th><th>Sedang</th><th>Rendah</th><th>% Rendah</th><th>Keterlibatan</th></tr>
            </thead>
            <tbody>
              {data.dist.jenjang.map((j: Record<string, number | string>) => (
                <tr key={j.nama as string} style={{ cursor: "default" }}>
                  <td><b style={{ fontWeight: 500 }}>{j.nama}</b></td>
                  <td className="num">{j.jumlah}</td>
                  <td className="num">{j.Tinggi}</td>
                  <td className="num">{j.Sedang}</td>
                  <td className="num">{j.Rendah}</td>
                  <td><div className="riskbar"><div className="progress"><span style={{ width: `${j.persen_L}%` }} /></div><span className="num sm">{fmt(j.persen_L as number)}%</span></div></td>
                  <td className="num">{fmt(j.engagement as number)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

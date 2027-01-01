import { useMemo, useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Legend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { InfoIcon, TrophyIcon } from "@phosphor-icons/react";
import { Card, fmt, LevelBadge, PageHead, TickGauge, useData, usePalette } from "../lib";
import { predict, riskScore, type SimInput } from "../predict";
import { Tip } from "./charts";

type Eval = { model: string; cv_acc: number; cv_acc_sd: number; cv_f1: number; test_acc: number; test_f1: number; f1_L: number };

const SLIDERS: [keyof SimInput, string][] = [
  ["raisedhands", "Angkat tangan di kelas"],
  ["VisITedResources", "Akses materi LMS"],
  ["AnnouncementsView", "Baca pengumuman"],
  ["Discussion", "Ikut diskusi"],
];

export default function Analisis() {
  const { data } = useData();
  const P = usePalette();
  const m = data.model;
  const [x, setX] = useState<SimInput>({ raisedhands: 20, VisITedResources: 25, AnnouncementsView: 15, Discussion: 30, AbsenHigh: 1, Survey: 0, Puas: 0 });
  const p = useMemo(() => predict(data.simulator, x), [data, x]);
  const risk = riskScore(p);
  const level = risk >= 60 ? "Tinggi" : risk >= 30 ? "Sedang" : "Rendah";
  const label = (Object.entries(p) as [string, number][]).sort((a, b) => b[1] - a[1])[0][0] as "L" | "M" | "H";

  const radar = ["Angkat tangan", "Akses materi", "Baca pengumuman", "Diskusi"].map((n, i) => {
    const key = ["raisedhands", "VisITedResources", "AnnouncementsView", "Discussion"][i];
    const o: Record<string, number | string> = { metrik: n };
    data.segmen.daftar.forEach((s: { nama: string; profil: Record<string, number> }) => (o[s.nama] = s.profil[key]));
    return o;
  });
  const segColors = [P.Tinggi, P.Sedang, P.Rendah];
  const cmMax = Math.max(...m.confusion.flat());
  const names = { L: "Rendah", M: "Sedang", H: "Tinggi" } as const;

  return (
    <div className="g">
      <PageHead
        eyebrow="Komponen 5 · Intelligent Analysis"
        title="Bagaimana sistem menganalisis"
        desc="Klasifikasi memprediksi label nilai tiap siswa; klasterisasi mengelompokkan pola belajar; simulator menguji skenario secara langsung."
      />

      <div className="g-12">
        <Card className="c7" title="Perbandingan model klasifikasi" sub={`Validasi silang 5 lipatan pada 480 siswa, lalu uji pada ${m.uji} siswa yang tidak dipakai melatih`}>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Model</th><th>Akurasi CV</th><th>F1 makro CV</th><th>Akurasi uji</th><th>F1 kelas Rendah (uji)</th></tr>
              </thead>
              <tbody>
                {m.evaluasi.map((e: Eval) => (
                  <tr key={e.model} style={{ cursor: "default" }}>
                    <td>
                      <b style={{ fontWeight: 500 }}>{e.model}</b>{" "}
                      {e.model === m.terbaik && <span className="badge ok" style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><TrophyIcon size={12} weight="fill" /> Dipakai</span>}
                    </td>
                    <td className="num">{fmt(e.cv_acc)}% <span className="faint xs">± {fmt(e.cv_acc_sd)}</span></td>
                    <td className="num">{fmt(e.cv_f1)}%</td>
                    <td className="num">{fmt(e.test_acc)}%</td>
                    <td className="num">{fmt(e.f1_L)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="callout" style={{ marginTop: 16 }}>
            <InfoIcon size={18} />
            <span>
              {m.terbaik} dipilih karena F1 makro validasi silang tertinggi, dan koefisiennya mudah dijelaskan ke guru. Acuan tanpa model (selalu menebak "Sedang") hanya {fmt(m.baseline)}% akurat.
              Random Forest lebih tinggi di satu data uji, tetapi hasil satu pembagian data kurang stabil dibanding rata-rata 5 lipatan.
            </span>
          </div>
        </Card>
        <Card className="c5" title="Matriks kebingungan" sub={`${m.terbaik} pada ${m.uji} siswa data uji`}>
          <div className="cm" role="table" aria-label="Matriks kebingungan">
            <div className="h">Aktual ↓ / Prediksi →</div>
            {m.kelas.map((c: "L" | "M" | "H") => <div className="h" key={c}>{names[c]}</div>)}
            {m.confusion.map((row: number[], i: number) => (
              <div key={i} style={{ display: "contents" }}>
                <div className="h" style={{ textAlign: "left" }}>{names[m.kelas[i] as "L" | "M" | "H"]}</div>
                {row.map((v, j) => {
                  const a = v / cmMax;
                  return (
                    <div key={j} className="num" style={{ background: i === j ? `rgba(142,156,219,${0.15 + a * 0.75})` : `rgba(240,141,175,${v ? 0.1 + a * 0.5 : 0.05})`, fontWeight: 500, fontSize: 18, color: i === j && a > 0.6 ? "#fff" : "inherit" }}>{v}</div>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="g" style={{ gridTemplateColumns: "1fr 1fr", marginTop: 16, gap: 10 }}>
            <div className="mini-row"><span className="muted sm">Recall Rendah</span><b className="num" style={{ fontWeight: 500 }}>{fmt(m.recall_L)}%</b></div>
            <div className="mini-row"><span className="muted sm">Presisi Rendah</span><b className="num" style={{ fontWeight: 500 }}>{fmt(m.precision_L)}%</b></div>
          </div>
          <p className="faint xs" style={{ marginTop: 10 }}>Recall Rendah: dari siswa yang benar-benar bernilai Rendah, berapa persen tertangkap model. Ini yang paling penting untuk deteksi dini.</p>
        </Card>
      </div>

      <div className="g-12">
        <Card className="c6" title="Faktor paling berpengaruh" sub="Permutation importance: turunnya F1 saat faktor diacak (poin persen)">
          <div style={{ height: 330 }}>
            <ResponsiveContainer>
              <BarChart data={m.importance.slice(0, 8)} layout="vertical" margin={{ left: 8, right: 24 }}>
                <CartesianGrid horizontal={false} stroke={P.grid} />
                <XAxis type="number" tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="fitur" width={128} tickLine={false} axisLine={false} tick={{ fontSize: 13 }} />
                <Tooltip content={<Tip unit=" poin" />} cursor={{ fill: P.cursor }} />
                <Bar dataKey="nilai" name="Penurunan F1" fill="url(#gi)" radius={[10, 10, 10, 10]} />
                <defs>
                  <linearGradient id="gi" x1="0" x2="1"><stop offset="0" stopColor="#F08DAF" /><stop offset="1" stopColor="#8E9CDB" /></linearGradient>
                </defs>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="c6" title="Segmentasi pola belajar (K-Means)" sub={`k = ${data.segmen.k}, silhouette ${fmt(data.segmen.silhouette[String(data.segmen.k)], 3)}`}>
          <div style={{ height: 300 }}>
            <ResponsiveContainer>
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid stroke={P.grid} />
                <PolarAngleAxis dataKey="metrik" tick={{ fontSize: 12, fill: P.text2 }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                {data.segmen.daftar.map((s: { nama: string }, i: number) => (
                  <Radar key={s.nama} name={s.nama} dataKey={s.nama} stroke={segColors[i]} fill={segColors[i]} fillOpacity={0.22} strokeWidth={2} />
                ))}
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Tooltip content={<Tip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="faint xs">Silhouette k=2 sedikit lebih tinggi, tetapi tiga segmen dipilih karena lebih mudah diterjemahkan menjadi tindakan guru.</p>
        </Card>
      </div>

      <Card title="Simulator prediksi" sub={`Geser nilai aktivitas untuk melihat perubahan prediksi. Model regresi logistik 7 fitur, akurasi CV ${fmt(data.simulator.cv_acc)}%.`}>
        <div className="g-12">
          <div className="c7">
            {SLIDERS.map(([k, n]) => (
              <div className="slider" key={k}>
                <div className="row"><label htmlFor={k}>{n}</label><b className="num" style={{ fontWeight: 500 }}>{x[k]}</b></div>
                <input id={k} type="range" min={0} max={100} value={x[k]} onChange={(e) => setX({ ...x, [k]: Number(e.target.value) })} />
              </div>
            ))}
            <div className="toggle-row">
              {([["AbsenHigh", "Absen > 7 hari"], ["Survey", "Wali isi survei"], ["Puas", "Wali puas"]] as [keyof SimInput, string][]).map(([k, n]) => (
                <div className="seg" key={k} role="group" aria-label={n}>
                  <span className="sm muted" style={{ padding: "7px 10px" }}>{n}</span>
                  <button className={x[k] === 1 ? "on" : ""} onClick={() => setX({ ...x, [k]: 1 })} aria-pressed={x[k] === 1}>Ya</button>
                  <button className={x[k] === 0 ? "on" : ""} onClick={() => setX({ ...x, [k]: 0 })} aria-pressed={x[k] === 0}>Tidak</button>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setX({ raisedhands: 20, VisITedResources: 25, AnnouncementsView: 15, Discussion: 30, AbsenHigh: 1, Survey: 0, Puas: 0 })}>Contoh siswa berisiko</button>
              <button className="btn btn-ghost btn-sm" onClick={() => setX({ raisedhands: 70, VisITedResources: 80, AnnouncementsView: 55, Discussion: 55, AbsenHigh: 0, Survey: 1, Puas: 1 })}>Contoh siswa berprestasi</button>
            </div>
          </div>
          <div className="c5">
            <div className="card" style={{ background: "var(--surface-2)", boxShadow: "none" }}>
              <TickGauge value={risk} label={<span className="num">{Math.round(risk)}</span>} sub="skor risiko" size={230} />
              <div style={{ textAlign: "center", margin: "10px 0 14px" }}>
                <LevelBadge level={level} /> <span className="muted sm">Prediksi label: <b style={{ fontWeight: 500, color: "var(--ink)" }}>{names[label]}</b></span>
              </div>
              {(["H", "M", "L"] as const).map((c) => (
                <div className="prob" key={c}>
                  <span className="muted">{names[c]}</span>
                  <div className="progress"><span style={{ width: `${p[c]}%` }} /></div>
                  <span className="num" style={{ textAlign: "right" }}>{fmt(p[c], 0)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

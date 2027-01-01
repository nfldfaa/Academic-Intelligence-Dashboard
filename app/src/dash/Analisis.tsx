/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import {
  Bar, BarChart, CartesianGrid, Cell, Legend as RLegend, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { BrainIcon, CrosshairIcon, GraphIcon, ListNumbersIcon, ScalesIcon, TargetIcon, TrophyIcon, UsersThreeIcon } from "@phosphor-icons/react";
import { useData } from "../lib";
import { Badge, KELAS, num, PageHead, Panel, Seg, Stat, Tip, useChart } from "./ui";

type Eval = { model: string; cv_acc: number; cv_acc_sd: number; cv_f1: number; test_acc: number; test_f1: number; f1_L: number };
const ACT_KEYS = ["raisedhands", "VisITedResources", "AnnouncementsView", "Discussion"];
const ACT_NAMES = ["Angkat tangan", "Akses materi", "Baca pengumuman", "Diskusi"];

export default function Analisis() {
  const { data } = useData();
  const [tab, setTab] = useState<"klasifikasi" | "faktor" | "segmen">("klasifikasi");
  const m = data.model;
  const best: Eval = m.evaluasi.find((e: Eval) => e.model === m.terbaik);
  return (
    <>
      <PageHead
        icon={<BrainIcon size={14} weight="fill" />}
        kicker="Intelligent Analysis"
        judul="Analisis cerdas"
        desc="Tiga metode yang mengubah data LMS menjadi informasi: klasifikasi label nilai, faktor yang paling berpengaruh, dan segmentasi pola belajar."
        right={
          <Seg label="Metode analisis" value={tab} onChange={setTab} options={[
            { value: "klasifikasi", label: "Klasifikasi" },
            { value: "faktor", label: "Faktor" },
            { value: "segmen", label: "Segmentasi" },
          ]} />
        }
      />
      <div className="grid g4">
        <Stat hero label={`Akurasi ${m.terbaik}`} value={num(best.cv_acc, 1)} unit="%" icon={<TargetIcon size={18} weight="bold" />}>
          <span className="d">validasi silang 5 lipatan · ± {num(best.cv_acc_sd, 1)}</span>
        </Stat>
        <Stat label="F1 makro" value={num(best.cv_f1, 1)} unit="%" icon={<ScalesIcon size={18} weight="bold" />}>
          <span className="d">rata-rata 3 label, adil untuk label minoritas</span>
        </Stat>
        <Stat label="Recall nilai Rendah" value={num(m.recall_L, 0)} unit="%" icon={<CrosshairIcon size={18} weight="bold" />}>
          <span className="d">presisi {num(m.precision_L, 0)}% · {m.uji} siswa data uji</span>
        </Stat>
        <Stat label="Tebakan dasar" value={num(m.baseline, 1)} unit="%" icon={<ListNumbersIcon size={18} weight="bold" />}>
          <span className="d">selalu menebak label terbanyak</span>
        </Stat>
      </div>
      {tab === "klasifikasi" && <Klasifikasi />}
      {tab === "faktor" && <Faktor />}
      {tab === "segmen" && <Segmen />}
    </>
  );
}

function Klasifikasi() {
  const { data } = useData();
  const m = data.model;
  const cmMax = Math.max(...m.confusion.flat());
  return (
    <div className="grid g-2-1">
      <Panel title="Perbandingan model klasifikasi" sub={`Validasi silang 5 lipatan pada 480 siswa, lalu uji pada ${m.uji} siswa yang tidak dipakai melatih`} icon={<TrophyIcon size={18} />}
        note={(() => { const rf = m.evaluasi.find((e: Eval) => e.model === "Random Forest"); const lr = m.evaluasi.find((e: Eval) => e.model === m.terbaik); return `${m.terbaik} dipakai karena F1 makro validasi silangnya tertinggi dan koefisiennya mudah dijelaskan ke guru.${rf && lr && rf.test_acc > lr.test_acc ? ` Random Forest lebih tinggi di satu data uji (${num(rf.test_acc, 1)}% vs ${num(lr.test_acc, 1)}%), tetapi hasil satu pembagian data kurang stabil dibanding rata-rata 5 lipatan.` : ""}`; })()}>
        <div className="tbl-wrap" style={{ maxHeight: "none" }}>
          <table className="tbl">
            <thead>
              <tr><th>Model</th><th className="num">Akurasi CV</th><th className="num">F1 makro CV</th><th className="num">Akurasi uji</th><th className="num">F1 Rendah</th></tr>
            </thead>
            <tbody>
              {m.evaluasi.map((e: Eval) => (
                <tr key={e.model}>
                  <td>
                    <b>{e.model}</b>{" "}
                    {e.model === m.terbaik && <Badge status="aman" icon={false}>Dipakai</Badge>}
                  </td>
                  <td className="num">{num(e.cv_acc, 1)}% <span className="muted" style={{ fontSize: 11 }}>± {num(e.cv_acc_sd, 1)}</span></td>
                  <td className="num">{num(e.cv_f1, 1)}%</td>
                  <td className="num">{num(e.test_acc, 1)}%</td>
                  <td className="num">{num(e.f1_L, 1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title="Matriks konfusi" sub={`${m.terbaik} · ${m.uji} siswa data uji`} icon={<GraphIcon size={18} />}
        note={`Baris = label aktual, kolom = label prediksi. Biru = prediksi benar, merah muda = salah. Dari ${m.confusion[0].reduce((a: number, b: number) => a + b, 0)} siswa bernilai Rendah di data uji, ${m.confusion[0][0]} tertangkap (recall ${num(m.recall_L, 0)}%).`}>
        <div style={{ display: "grid", gridTemplateColumns: "92px repeat(3, 1fr)", gap: 6, fontSize: 13 }} role="table" aria-label="Matriks konfusi">
          <div style={{ fontSize: 11.5, color: "var(--text-3)", alignSelf: "end" }}>Aktual ↓ · Prediksi →</div>
          {m.kelas.map((k: "L" | "M" | "H") => <div key={k} className="mono" style={{ textAlign: "center", color: "var(--text-2)" }}>{KELAS[k]}</div>)}
          {m.confusion.map((row: number[], i: number) => (
            <div key={i} style={{ display: "contents" }}>
              <div className="mono" style={{ color: "var(--text-2)", alignSelf: "center" }}>{KELAS[m.kelas[i] as "L" | "M" | "H"]}</div>
              {row.map((v, j) => (
                <div key={j} style={{ background: i === j ? "var(--good-soft)" : "var(--bad-soft)", color: i === j ? "var(--good)" : v ? "var(--bad)" : "var(--text-3)", padding: "16px 8px", textAlign: "center", borderRadius: 14, fontWeight: 500, fontSize: 22, opacity: 0.55 + (v / cmMax) * 0.45 }}>{v}</div>
              ))}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Faktor() {
  const { data } = useData();
  const c = useChart();
  const m = data.model;
  const sim = data.simulator;
  const iL = sim.kelas.indexOf("L");
  const iH = sim.kelas.indexOf("H");
  const coef = sim.fitur.map((f: string, i: number) => ({
    fitur: ({ raisedhands: "Angkat tangan", VisITedResources: "Akses materi", AnnouncementsView: "Baca pengumuman", Discussion: "Diskusi", AbsenHigh: "Absen > 7 hari", Survey: "Wali isi survei", Puas: "Wali puas" } as Record<string, string>)[f] ?? f,
    nilai: sim.coef[iL][i] - sim.coef[iH][i],
  })).sort((a: any, b: any) => b.nilai - a.nilai);
  return (
    <div className="grid g2">
      <Panel title="Faktor paling berpengaruh" sub="Permutation importance: turunnya F1 saat faktor diacak, poin persen" icon={<ListNumbersIcon size={18} />}
        note={`${m.importance[0].fitur} menurunkan F1 paling banyak (${num(m.importance[0].nilai, 1)} poin), disusul ${m.importance[1].fitur.toLowerCase()} (${num(m.importance[1].nilai, 1)}) dan ${m.importance[2].fitur.toLowerCase()} (${num(m.importance[2].nilai, 1)}). Artinya tanpa faktor itu, model paling kehilangan kemampuan membedakan siswa.`}>
        <div className="chart" style={{ minHeight: 340 }}>
          <ResponsiveContainer>
            <BarChart data={m.importance.slice(0, 8)} layout="vertical" margin={{ left: 0, right: 36, top: 0, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke={c.grid} />
              <XAxis type="number" tick={c.AX} tickLine={false} axisLine={c.axisLine} />
              <YAxis type="category" dataKey="fitur" width={128} tick={{ ...c.AX, fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip content={<Tip fmt={(v: number) => `${num(v, 1)} poin`} lbl={(p: any) => p.fitur} />} cursor={{ fill: c.cursor }} />
              <Bar dataKey="nilai" name="Penurunan F1" label={{ position: "right", fontSize: 11, fill: c.text2, fontFamily: "Outfit Variable, Outfit, sans-serif", formatter: (v: unknown) => num(Number(v), 1) }}>
                {m.importance.slice(0, 8).map((x: any, i: number) => <Cell key={x.fitur} fill={i === 0 ? c.accent : c.muted} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel title="Arah pengaruh faktor" sub="Koefisien model simulator: kenaikan 1 simpangan baku terhadap peluang Rendah dibanding Tinggi" icon={<ScalesIcon size={18} />}
        note="Batang merah muda menaikkan peluang nilai Rendah; batang lavender menurunkannya. Koefisien inilah yang dipakai simulator di halaman Rekomendasi.">
        <div className="chart" style={{ minHeight: 340 }}>
          <ResponsiveContainer>
            <BarChart data={coef} layout="vertical" margin={{ left: 0, right: 36, top: 0, bottom: 0 }}>
              <CartesianGrid horizontal={false} stroke={c.grid} />
              <XAxis type="number" tick={c.AX} tickLine={false} axisLine={c.axisLine} />
              <YAxis type="category" dataKey="fitur" width={128} tick={{ ...c.AX, fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip content={<Tip fmt={(v: number) => num(v, 2)} lbl={(p: any) => p.fitur} />} cursor={{ fill: c.cursor }} />
              <Bar dataKey="nilai" name="Koefisien" label={{ position: "right", fontSize: 11, fill: c.text2, fontFamily: "Outfit Variable, Outfit, sans-serif", formatter: (v: unknown) => num(Number(v), 2) }}>
                {coef.map((x: any) => <Cell key={x.fitur} fill={x.nilai > 0 ? c.rendah : c.accent} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
    </div>
  );
}

function Segmen() {
  const { data } = useData();
  const c = useChart();
  const seg = data.segmen;
  const colors = [c.tinggi, c.sedang, c.rendah];
  const radar = ACT_NAMES.map((n, i) => {
    const o: Record<string, number | string> = { metrik: n };
    seg.daftar.forEach((s: any) => (o[s.nama] = s.profil[ACT_KEYS[i]]));
    return o;
  });
  return (
    <div className="grid g-2-1">
      <Panel title="Profil aktivitas tiap segmen" sub={`K-Means k = ${seg.k} pada 4 aktivitas LMS, silhouette ${num(seg.silhouette[String(seg.k)], 3)}`} icon={<UsersThreeIcon size={18} />}
        note={`Silhouette k = 2 sedikit lebih tinggi (${num(seg.silhouette["2"], 3)}), tetapi tiga segmen dipilih karena lebih mudah diterjemahkan menjadi tindakan guru.`}>
        <div className="chart" style={{ minHeight: 340 }}>
          <ResponsiveContainer>
            <RadarChart data={radar} outerRadius="72%">
              <PolarGrid stroke={c.grid} />
              <PolarAngleAxis dataKey="metrik" tick={{ ...c.AX, fontSize: 11, fill: c.text2 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              {seg.daftar.map((s: any, i: number) => (
                <Radar key={s.nama} name={s.nama} dataKey={s.nama} stroke={colors[i]} fill={colors[i]} fillOpacity={0.18} strokeWidth={2} />
              ))}
              <RLegend wrapperStyle={{ fontSize: 12, fontFamily: "Outfit Variable, Outfit, sans-serif" }} />
              <Tooltip content={<Tip fmt={(v: number) => num(v, 1)} lbl={(p: any) => p.metrik} />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <Panel title="Isi tiap segmen" sub="Jumlah siswa dan porsi bernilai Rendah" icon={<GraphIcon size={18} />}>
        <div className="list fill">
          {seg.daftar.map((s: any, i: number) => (
            <div className="list-item" key={s.nama}>
              <span>
                <div className="t" style={{ display: "flex", alignItems: "center", gap: 8 }}><i style={{ width: 10, height: 10, background: colors[i], display: "inline-block" }} />{s.nama}</div>
                <div className="s">{num(s.persen_L, 1)}% bernilai Rendah · keterlibatan rata-rata {num(s.engagement, 1)} · {num(s.absen_tinggi, 0)}% absen lebih dari 7 hari</div>
              </span>
              <span className="k">{s.jumlah}<small>siswa</small></span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DownloadSimpleIcon, LightbulbIcon, PulseIcon, WarningCircleIcon, WarningIcon, CheckCircleIcon, XIcon } from "@phosphor-icons/react";
import { downloadCSV, useData, type Student } from "../lib";
import { DataTable, type Col } from "./table";
import { Badge, ClassTag, KELAS, num, PageHead, Panel, riskStatus, Stat } from "./ui";

const ACTS: [string, keyof Student][] = [["Angkat tangan", "tangan"], ["Akses materi", "materi"], ["Baca pengumuman", "pengumuman"], ["Diskusi", "diskusi"]];

export function StudentDetail({ s, onClose, acuan }: { s: Student | null; onClose: () => void; acuan: Record<string, number> }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const open = !!s;
  return (
    <>
      <div className={`drawer-scrim ${open ? "on" : ""}`} onClick={onClose} aria-hidden />
      <aside className={`drawer ${open ? "on" : ""}`} role="dialog" aria-modal="true" aria-label={s ? `Profil ${s.id}` : "Profil siswa"} aria-hidden={!open}>
        {s && (
          <>
            <header>
              <div>
                <div className="bracket">[ Profil siswa ]</div>
                <h3>{s.id}</h3>
                <div className="muted" style={{ fontSize: 13 }}>{s.jenjang} kelas {s.kelas} · rombel {s.rombel} · {s.mapel} · semester {s.semester}</div>
              </div>
              <button className="icon-btn" onClick={onClose} aria-label="Tutup profil"><XIcon size={18} /></button>
            </header>
            <div className="drawer-body">
              <div className="gauge">
                <div className="lbl">Skor risiko</div>
                <div className="v">{num(s.risiko)}<small style={{ fontSize: 16 }}> / 100</small></div>
                <div className="meter"><i style={{ width: `${s.risiko}%` }} /><b style={{ left: "60%" }} /></div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 12.5 }}>
                  <Badge status={riskStatus(s.level)}>Risiko {s.level.toLowerCase()}</Badge>
                  <span>Segmen: {s.segmen}</span>
                </div>
              </div>
              <div className="dsec">
                <div className="dsec-h">Peluang tiap label <span>validasi silang</span></div>
                <dl className="kv">
                  <div><dt>Nilai aktual</dt><dd><ClassTag c={s.aktual} /></dd></div>
                  <div><dt>Prediksi model</dt><dd><ClassTag c={s.prediksi} /></dd></div>
                  {([["Tinggi", s.pH], ["Sedang", s.pM], ["Rendah", s.pL]] as [string, number][]).map(([n, v]) => (
                    <div key={n}><dt>Peluang {n}</dt><dd>{num(v)}%</dd></div>
                  ))}
                </dl>
              </div>
              <div className="dsec">
                <div className="dsec-h">Aktivitas LMS <span>garis = median siswa Tinggi</span></div>
                <div style={{ display: "grid", gap: 12 }}>
                  {ACTS.map(([n, k]) => {
                    const v = s[k] as number;
                    const gap = v - acuan[n];
                    return (
                      <div key={n} style={{ display: "grid", gap: 6 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                          <span>{n}</span>
                          <span className="mono" style={{ color: gap < -20 ? "var(--bad)" : "var(--text-2)" }}>{v} / acuan {acuan[n]}</span>
                        </div>
                        <div className="meter"><i style={{ width: `${v}%`, background: gap < -20 ? "var(--bad)" : "var(--accent)" }} /><b style={{ left: `${acuan[n]}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div className="dsec">
                <div className="dsec-h">Kehadiran dan orang tua</div>
                <dl className="kv">
                  <div><dt>Absen</dt><dd>{s.absen_tinggi ? <Badge status="kritis">Lebih dari 7 hari</Badge> : <Badge status="aman">7 hari atau kurang</Badge>}</dd></div>
                  <div><dt>Wali isi survei</dt><dd>{s.survei ? "Ya" : "Belum"}</dd></div>
                  <div><dt>Wali puas</dt><dd>{s.puas ? "Puas" : "Kurang puas"}</dd></div>
                  <div><dt>Wali utama</dt><dd>{s.wali}</dd></div>
                </dl>
              </div>
              <div className="dsec">
                <div className="dsec-h">Rekomendasi tindakan</div>
                <div className="list">
                  {s.rekomendasi.map((r) => (
                    <div className="list-item" key={r.kode} style={{ gridTemplateColumns: "auto 1fr" }}>
                      <LightbulbIcon size={18} weight="fill" style={{ color: "var(--accent)", marginTop: 2 }} />
                      <span>
                        <div className="t" style={{ whiteSpace: "normal" }}>{r.aksi}</div>
                        <div className="s" style={{ WebkitLineClamp: "unset" as any }}>{r.alasan}</div>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </aside>
    </>
  );
}

const opts = (xs: string[]) => xs.map((v) => ({ value: v, label: v }));

export default function Monitoring() {
  const { data } = useData();
  const [params, setParams] = useSearchParams();
  const [sel, setSel] = useState<Student | null>(null);
  const students: Student[] = data.students;

  useEffect(() => {
    const p = params.get("q");
    if (p) setSel(students.find((s) => s.id.toLowerCase() === p.toLowerCase()) ?? null);
  }, [params, students]);

  const mapels = useMemo(() => [...new Set(students.map((s) => s.mapel))].sort(), [students]);
  const counts = { Tinggi: 0, Sedang: 0, Rendah: 0 } as Record<string, number>;
  students.forEach((s) => (counts[s.level] += 1));
  const acc = (students.filter((s) => s.aktual === s.prediksi).length / students.length) * 100;

  const exportRows = () =>
    downloadCSV(`sinau-monitoring-${students.length}-siswa.csv`, [...students].sort((a, b) => b.risiko - a.risiko).map((s) => ({
      id: s.id, jenjang: s.jenjang, kelas: s.kelas, rombel: s.rombel, mapel: s.mapel, semester: s.semester,
      skor_risiko: Math.round(s.risiko), level_risiko: s.level, nilai_aktual: KELAS[s.aktual], prediksi: KELAS[s.prediksi],
      keterlibatan: s.engagement, absen_lebih_7: s.absen_tinggi ? "ya" : "tidak", rekomendasi_utama: s.rekomendasi[0].aksi,
    })));

  const cols: Col<Student>[] = [
    { key: "id", label: "Siswa", sort: (s) => s.id, render: (s) => <button className="link" style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }} onClick={() => setSel(s)}>{s.id}</button> },
    { key: "kelas", label: "Kelas", nowrap: true, sort: (s) => `${s.jenjang}${s.kelas}${s.rombel}`, render: (s) => `${s.jenjang} ${s.kelas}${s.rombel}` },
    { key: "mapel", label: "Mapel", sort: (s) => s.mapel },
    { key: "risiko", label: "Skor risiko", num: true, sort: (s) => s.risiko, render: (s) => (
      <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
        <span className="meter" style={{ width: 64 }}><i style={{ width: `${s.risiko}%`, background: s.level === "Tinggi" ? "var(--bad)" : s.level === "Sedang" ? "var(--warn)" : "var(--good)" }} /></span>
        <b>{num(s.risiko)}</b>
      </span>
    ) },
    { key: "level", label: "Level", sort: (s) => s.risiko, render: (s) => <Badge status={riskStatus(s.level)} icon={false}>{s.level}</Badge> },
    { key: "aktual", label: "Nilai aktual", sort: (s) => s.aktual, render: (s) => <ClassTag c={s.aktual} /> },
    { key: "prediksi", label: "Prediksi", sort: (s) => s.prediksi, render: (s) => <ClassTag c={s.prediksi} /> },
    { key: "engagement", label: "Keterlibatan", num: true, sort: (s) => s.engagement, render: (s) => num(s.engagement, 1) },
    { key: "absen", label: "Absen", sort: (s) => s.absen_tinggi, render: (s) => (s.absen_tinggi ? <span style={{ color: "var(--bad)", whiteSpace: "nowrap" }}>&gt; 7 hari</span> : <span className="muted">≤ 7 hari</span>) },
    { key: "rek", label: "Rekomendasi utama", render: (s) => <span className="muted" style={{ fontSize: 13 }}>{s.rekomendasi[0].aksi}</span> },
  ];

  return (
    <>
      <PageHead
        icon={<PulseIcon size={14} weight="fill" />}
        kicker="Data Monitoring"
        judul="Monitoring siswa"
        desc="Skor risiko 0–100 menggabungkan peluang nilai Rendah (bobot penuh) dan Sedang (bobot 0,35). Klik ID siswa untuk membuka profil dan rekomendasinya."
        right={<button className="btn-s" onClick={exportRows}><DownloadSimpleIcon size={16} /> Unduh CSV</button>}
      />
      <div className="grid g4">
        <Stat hero label="Risiko tinggi" value={num(counts.Tinggi)} unit="siswa" icon={<WarningCircleIcon size={18} weight="bold" />}>
          <span className="d">skor 60 ke atas · bantu minggu ini</span>
        </Stat>
        <Stat label="Risiko sedang" value={num(counts.Sedang)} unit="siswa" icon={<WarningIcon size={18} weight="bold" />}>
          <span className="d">skor 30–59 · pantau berkala</span>
        </Stat>
        <Stat label="Risiko rendah" value={num(counts.Rendah)} unit="siswa" icon={<CheckCircleIcon size={18} weight="bold" />}>
          <span className="d">skor di bawah 30</span>
        </Stat>
        <Stat label="Prediksi tepat" value={num(acc, 1)} unit="%" icon={<PulseIcon size={18} weight="bold" />}>
          <span className="d">label prediksi sama dengan label aktual</span>
        </Stat>
      </div>
      <Panel title="Daftar siswa" sub={`${students.length} siswa, diurutkan dari skor risiko tertinggi`} icon={<PulseIcon size={18} />}>
        <DataTable
          rows={[...students].sort((a, b) => b.risiko - a.risiko)}
          rowKey={(s) => s.id}
          cols={cols}
          search={(s) => `${s.id} ${s.mapel} ${s.negara} ${s.jenjang}`}
          searchLabel="Cari ID, mapel, atau negara"
          wideSearch
          pageSize={12}
          maxHeight="none"
          filters={[
            { label: "Level", options: opts(["Tinggi", "Sedang", "Rendah"]), test: (s, v) => s.level === v },
            { label: "Jenjang", options: opts(["SD", "SMP", "SMA"]), test: (s, v) => s.jenjang === v },
            { label: "Mapel", options: opts(mapels), test: (s, v) => s.mapel === v },
            { label: "Nilai aktual", options: [{ value: "H", label: "Tinggi" }, { value: "M", label: "Sedang" }, { value: "L", label: "Rendah" }], test: (s, v) => s.aktual === v },
          ]}
        />
      </Panel>
      <StudentDetail s={sel} acuan={data.acuan_tinggi} onClose={() => { setSel(null); if (params.get("q")) setParams({}); }} />
    </>
  );
}

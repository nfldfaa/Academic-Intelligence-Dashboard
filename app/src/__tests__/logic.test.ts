import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { factorLabel, contributions, fromStudent, predict, programImpact, riskScore } from "../predict";

const data = JSON.parse(readFileSync(resolve(__dirname, "../../public/data/insights.json"), "utf8"));
const rec = (kat: string, kata: string) => data.rekomendasi.find((r: any) => r.kategori === kat && r.judul.includes(kata));

describe("logika rekomendasi dan simulator", () => {
  it("skor risiko tiap siswa = peluang Rendah + 0,35 × peluang Sedang, dan levelnya sesuai batas 60/30", () => {
    for (const s of data.students) {
      expect(Math.abs(s.risiko - Math.min(100, s.pL + 0.35 * s.pM))).toBeLessThan(0.2);
      const lvl = s.risiko >= 60 ? "Tinggi" : s.risiko >= 30 ? "Sedang" : "Rendah";
      expect(s.level).toBe(lvl);
    }
  });

  it("simulasi program di browser sama dengan perhitungan pipeline", () => {
    const hadir = programImpact(data.simulator, data.students, { hadir: true, wali: false, materi: false });
    const wali = programImpact(data.simulator, data.students, { hadir: false, wali: true, materi: false });
    const materi = programImpact(data.simulator, data.students, { hadir: false, wali: false, materi: true });
    expect(hadir.before).toBe(data.kpi.risiko_tinggi);
    expect(hadir.keluar).toBe(rec("Kehadiran", "kehadiran").turun);
    expect(wali.keluar).toBe(rec("Peran orang tua", "belum aktif").turun);
    expect(materi.keluar).toBe(rec("Keterlibatan LMS", "materi").turun);
  });

  it("skor dan prioritas rekomendasi mengikuti rumus", () => {
    const BOBOT: Record<string, number> = { Kehadiran: 1, "Intervensi siswa": 0.95, "Keterlibatan LMS": 0.85, "Peran orang tua": 0.75, "Mata pelajaran": 0.7 };
    let prev = Infinity;
    for (const r of data.rekomendasi) {
      expect(Math.abs(r.skor - Math.round((BOBOT[r.kategori] * r.jangkau / data.kpi.risiko_tinggi) * 100))).toBeLessThanOrEqual(1);
      expect(r.prioritas).toBe(r.skor >= 70 ? "Tinggi" : r.skor >= 35 ? "Sedang" : "Rendah");
      expect(r.skor).toBeLessThanOrEqual(prev);
      prev = r.skor;
    }
  });

  it("faktor penaik risiko diberi label sesuai arah nilainya", () => {
    const x = { raisedhands: 10, VisITedResources: 10, AnnouncementsView: 10, Discussion: 10, AbsenHigh: 1, Survey: 0, Puas: 0 };
    const up = contributions(data.simulator, x).filter((c) => c.nilai > 0).map(factorLabel);
    expect(up).toContain("Absen > 7 hari");
    expect(up).toContain("Akses materi rendah");
    expect(up).toContain("Wali tidak mengisi survei");
    const good = { raisedhands: 90, VisITedResources: 95, AnnouncementsView: 80, Discussion: 80, AbsenHigh: 0, Survey: 1, Puas: 1 };
    expect(contributions(data.simulator, good).filter((c) => c.nilai > 0.05)).toHaveLength(0);
  });

  it("menaikkan aktivitas atau menghapus absen tidak pernah menaikkan risiko di simulator", () => {
    for (const s of data.students.slice(0, 120)) {
      const x = fromStudent(s);
      const base = riskScore(predict(data.simulator, x));
      expect(riskScore(predict(data.simulator, { ...x, AbsenHigh: 0 }))).toBeLessThanOrEqual(base + 1e-9);
      expect(riskScore(predict(data.simulator, { ...x, VisITedResources: Math.min(100, x.VisITedResources + 20) }))).toBeLessThanOrEqual(base + 1e-9);
    }
  });

  it("tindakan per siswa mengikuti aturan faktor terlemah", () => {
    const ref: Record<string, number> = { tangan: data.acuan_tinggi["Angkat tangan"], materi: data.acuan_tinggi["Akses materi"], pengumuman: data.acuan_tinggi["Baca pengumuman"], diskusi: data.acuan_tinggi["Diskusi"] };
    const kode: Record<string, string> = { tangan: "raisedhands", materi: "VisITedResources", pengumuman: "AnnouncementsView", diskusi: "Discussion" };
    for (const s of data.students) {
      const exp: string[] = [];
      if (s.absen_tinggi) exp.push("KEHADIRAN");
      const gaps = Object.keys(ref).map((k) => [k, ref[k] - s[k]] as [string, number]).sort((a, b) => b[1] - a[1]);
      gaps.slice(0, 2).forEach(([k, g]) => g >= 20 && exp.push(kode[k]));
      if (!s.survei) exp.push("WALI");
      if (!exp.length) exp.push("PANTAU");
      expect(s.rekomendasi.map((r: any) => r.kode)).toEqual(exp.slice(0, 3));
    }
  });
});

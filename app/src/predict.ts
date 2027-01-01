/** Prediksi di browser memakai koefisien regresi logistik multinomial hasil pipeline Python. */
export type Sim = { fitur: string[]; kelas: string[]; mean: number[]; scale: number[]; coef: number[][]; intercept: number[] };
export type SimInput = {
  raisedhands: number; VisITedResources: number; AnnouncementsView: number; Discussion: number;
  AbsenHigh: number; Survey: number; Puas: number;
};

export function predict(sim: Sim, x: SimInput): Record<"L" | "M" | "H", number> {
  const v = sim.fitur.map((f, i) => ((x as Record<string, number>)[f] - sim.mean[i]) / sim.scale[i]);
  const z = sim.coef.map((w, k) => sim.intercept[k] + w.reduce((s, wi, i) => s + wi * v[i], 0));
  const m = Math.max(...z);
  const e = z.map((t) => Math.exp(t - m));
  const sum = e.reduce((a, b) => a + b, 0);
  const out = { L: 0, M: 0, H: 0 };
  sim.kelas.forEach((k, i) => (out[k as "L" | "M" | "H"] = (e[i] / sum) * 100));
  return out;
}

/** Skor risiko 0–100: bobot penuh peluang Rendah, sebagian peluang Sedang (sama dengan pipeline). */
export const riskScore = (p: { L: number; M: number }) => Math.min(100, p.L + p.M * 0.35);

export function fromStudent(s: { tangan: number; materi: number; pengumuman: number; diskusi: number; absen_tinggi: number; survei: number; puas: number }): SimInput {
  return {
    raisedhands: s.tangan, VisITedResources: s.materi, AnnouncementsView: s.pengumuman, Discussion: s.diskusi,
    AbsenHigh: s.absen_tinggi, Survey: s.survei, Puas: s.puas,
  };
}

export const FEATURE_NAME: Record<string, string> = {
  raisedhands: "Angkat tangan", VisITedResources: "Akses materi", AnnouncementsView: "Baca pengumuman", Discussion: "Diskusi",
  AbsenHigh: "Absen > 7 hari", Survey: "Wali isi survei", Puas: "Wali puas",
};

/** Sumbangan tiap faktor pada peluang nilai Rendah dibanding Tinggi (logit). Positif = menaikkan risiko. */
export function contributions(sim: Sim, x: SimInput) {
  const iL = sim.kelas.indexOf("L");
  const iH = sim.kelas.indexOf("H");
  return sim.fitur
    .map((f, i) => {
      const v = ((x as Record<string, number>)[f] - sim.mean[i]) / sim.scale[i];
      return { fitur: f, nama: FEATURE_NAME[f] ?? f, nilai: (sim.coef[iL][i] - sim.coef[iH][i]) * v };
    })
    .sort((a, b) => Math.abs(b.nilai) - Math.abs(a.nilai));
}

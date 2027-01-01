// @vitest-environment jsdom
import { describe, it, expect, beforeAll, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import { DataProvider, ThemeProvider } from "../lib";
import { AppRoutes } from "../App";
import { predict, riskScore } from "../predict";

const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../public/data/insights.json"), "utf8"));

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  window.scrollTo = () => {};
  localStorage.setItem("sinau_user", JSON.stringify({ nama: "Bu Ratna", peran: "Wakasek Kurikulum" }));
});
afterEach(cleanup);

const cases: [string, RegExp][] = [
  ["/", /mulai tertinggal/i],
  ["/masuk", /Akun demo/i],
  ["/dashboard", /^Dashboard Overview$/],
  ["/dashboard/kpi", /^KPI Monitoring$/],
  ["/dashboard/visualisasi", /^Data Visualization$/],
  ["/dashboard/monitoring", /^Data Monitoring$/],
  ["/dashboard/analisis", /^Intelligent Analysis$/],
  ["/dashboard/rekomendasi", /^Decision Support$/],
  ["/dashboard/metodologi", /Jawaban 7 pertanyaan tugas/],
  ["/presentasi", /Academic Intelligence/],
];

const renderAt = (route: string) =>
  render(
    <ThemeProvider initial="light">
      <DataProvider initial={data}>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </DataProvider>
    </ThemeProvider>,
  );

describe("setiap halaman tampil tanpa error", () => {
  for (const [route, text] of cases) {
    it(route, async () => {
      const errs: unknown[] = [];
      const spy = vi.spyOn(console, "error").mockImplementation((...a) => { errs.push(a); });
      renderAt(route);
      expect(await screen.findByText(text, {}, { timeout: 4000 })).toBeTruthy();
      spy.mockRestore();
      expect(errs.filter((e) => !String(e).includes("width(0) and height(0)"))).toEqual([]);
    });
  }
});

describe("interaksi", () => {
  it("monitoring membuka profil siswa dari pencarian", async () => {
    renderAt("/dashboard/monitoring?q=SIS-001");
    expect(await screen.findByRole("dialog", {}, { timeout: 4000 })).toBeTruthy();
    expect(screen.getByText(/Rekomendasi tindakan/)).toBeTruthy();
  });
  it("filter level risiko menyaring tabel", async () => {
    renderAt("/dashboard/monitoring");
    await screen.findByText(/^Data Monitoring$/, {}, { timeout: 4000 });
    fireEvent.change(screen.getByLabelText("Level"), { target: { value: "Tinggi" } });
    const n = data.students.filter((s: { level: string }) => s.level === "Tinggi").length;
    expect(screen.getByText(new RegExp(`^${n} dari ${data.students.length}$`))).toBeTruthy();
  });
  it("tombol tema mengganti mode gelap dan terang", async () => {
    renderAt("/dashboard");
    await screen.findByText(/^Dashboard Overview$/, {}, { timeout: 4000 });
    const app = document.querySelector(".app")!;
    const before = app.getAttribute("data-theme");
    fireEvent.click(screen.getByRole("button", { name: /Ganti ke mode/ }));
    expect(app.getAttribute("data-theme")).not.toBe(before);
  });
  it("simulator rekomendasi menghitung ulang skor", async () => {
    renderAt("/dashboard/rekomendasi");
    await screen.findByText(/Simulasi keputusan/, {}, { timeout: 4000 });
    const before = document.querySelector(".gauge .v")!.textContent;
    fireEvent.change(screen.getByLabelText("Mulai dari"), { target: { value: "prestasi" } });
    expect(document.querySelector(".gauge .v")!.textContent).not.toBe(before);
  });
  it("login salah menampilkan pesan", async () => {
    localStorage.removeItem("sinau_user");
    renderAt("/masuk");
    fireEvent.change(screen.getByLabelText("Kata sandi"), { target: { value: "salah" } });
    fireEvent.click(screen.getByRole("button", { name: /^Masuk/ }));
    expect(screen.getByRole("alert")).toBeTruthy();
    localStorage.setItem("sinau_user", JSON.stringify({ nama: "Bu Ratna", peran: "Wakasek Kurikulum" }));
  });
});

describe("model di browser", () => {
  it("peluang berjumlah 100 dan siswa aktif berisiko lebih rendah", () => {
    const low = predict(data.simulator, { raisedhands: 5, VisITedResources: 5, AnnouncementsView: 5, Discussion: 10, AbsenHigh: 1, Survey: 0, Puas: 0 });
    const high = predict(data.simulator, { raisedhands: 80, VisITedResources: 90, AnnouncementsView: 60, Discussion: 60, AbsenHigh: 0, Survey: 1, Puas: 1 });
    expect(low.L + low.M + low.H).toBeCloseTo(100, 5);
    expect(riskScore(low)).toBeGreaterThan(60);
    expect(riskScore(high)).toBeLessThan(30);
  });
});

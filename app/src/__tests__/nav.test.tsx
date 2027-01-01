// @vitest-environment jsdom
import { it, expect, vi, beforeAll } from "vitest";
import { StrictMode } from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { HashRouter } from "react-router-dom";
import fs from "node:fs";
import path from "node:path";
import { DataProvider, ThemeProvider } from "../lib";
import { AppRoutes, ScrollTop } from "../App";
const data = JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../public/data/insights.json"), "utf8"));
beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  window.scrollTo = () => {};
});
it("landing ke masuk lewat tautan", async () => {
  localStorage.clear();
  const errs: unknown[] = [];
  const spy = vi.spyOn(console, "error").mockImplementation((...a) => { errs.push(a); });
  render(<StrictMode><ThemeProvider initial="light"><DataProvider initial={data}><HashRouter><ScrollTop /><AppRoutes /></HashRouter></DataProvider></ThemeProvider></StrictMode>);
  await screen.findByText(/mulai tertinggal/i);
  fireEvent.click(screen.getAllByRole("link", { name: /Masuk dashboard/ })[0]);
  await new Promise((r) => setTimeout(r, 300));
  spy.mockRestore();
  console.log(String(errs.map((e) => String((e as unknown[])[0])).join("\n")).slice(0, 3000));
  expect(await screen.findByText(/Masuk ke dashboard/)).toBeTruthy();
});

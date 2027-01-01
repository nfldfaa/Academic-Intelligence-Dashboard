import { describe, it, expect } from "vitest";
import { pageList } from "../dash/table";

describe("pageList", () => {
  it("menampilkan semua halaman bila sedikit", () => {
    expect(pageList(0, 5)).toEqual([0, 1, 2, 3, 4]);
  });
  it("meringkas halaman awal", () => {
    expect(pageList(0, 40)).toEqual([0, 1, 2, 3, -1, 39]);
  });
  it("meringkas halaman tengah", () => {
    expect(pageList(19, 40)).toEqual([0, -1, 18, 19, 20, -1, 39]);
  });
  it("meringkas halaman akhir", () => {
    expect(pageList(39, 40)).toEqual([0, -1, 36, 37, 38, 39]);
  });
});

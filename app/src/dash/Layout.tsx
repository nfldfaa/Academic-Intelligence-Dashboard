import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpenIcon, BrainIcon, CaretDoubleLeftIcon, CaretDoubleRightIcon, ChartBarIcon, GaugeIcon, LightbulbIcon, ListIcon,
  MagnifyingGlassIcon, PulseIcon, SignOutIcon, SquaresFourIcon,
} from "@phosphor-icons/react";
import { auth, Loading, store, ThemeButton, useData, useTheme } from "../lib";
import { Brand } from "../pages/Landing";

type Item = { to: string; label: string; icon: (a: boolean) => ReactNode };
const ic = (C: typeof GaugeIcon) => (a: boolean) => <C size={20} weight={a ? "fill" : "regular"} />;

export const MENU: Item[] = [
  { to: "/dashboard", label: "Dashboard Overview", icon: ic(SquaresFourIcon) },
  { to: "/dashboard/kpi", label: "KPI Monitoring", icon: ic(GaugeIcon) },
  { to: "/dashboard/visualisasi", label: "Data Visualization", icon: ic(ChartBarIcon) },
  { to: "/dashboard/monitoring", label: "Data Monitoring", icon: ic(PulseIcon) },
  { to: "/dashboard/analisis", label: "Intelligent Analysis", icon: ic(BrainIcon) },
  { to: "/dashboard/rekomendasi", label: "Decision Support", icon: ic(LightbulbIcon) },
];
const EXTRA: Item = { to: "/dashboard/metodologi", label: "Sumber & Metode", icon: ic(BookOpenIcon) };

export default function Layout() {
  const user = auth.get();
  const loc = useLocation();
  const nav = useNavigate();
  const { data, error } = useData();
  const { theme } = useTheme();
  const [drawer, setDrawer] = useState(false);
  const [mini, setMini] = useState(() => store.get("sinau_mini") === "1");
  const [q, setQ] = useState("");

  useEffect(() => setDrawer(false), [loc.pathname]);
  useEffect(() => store.set("sinau_mini", mini ? "1" : "0"), [mini]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    return () => {
      delete document.documentElement.dataset.theme;
    };
  }, [theme]);

  if (!user) return <Navigate to="/masuk" replace state={{ from: loc.pathname }} />;

  const link = (m: Item) => (
    <NavLink key={m.to} to={m.to} end={m.to === "/dashboard"} className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`} title={m.label}>
      {({ isActive }) => (
        <>
          {m.icon(isActive)}
          <span className="lbl">{m.label}</span>
        </>
      )}
    </NavLink>
  );

  const search = (e: FormEvent) => {
    e.preventDefault();
    nav(`/dashboard/monitoring?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <div className={`app ${drawer ? "drawer" : ""} ${mini ? "mini" : ""}`} data-theme={theme}>
      <aside className="side" aria-label="Navigasi dashboard">
        <div className="side-card">
          <div className="side-head">
            <Brand to="/dashboard" sub={!mini} />
          </div>
          <div className="side-label">Komponen utama</div>
          {MENU.map(link)}
          <div className="side-label">Pendukung</div>
          {link(EXTRA)}
          <button className="nav-item hide-md" style={{ border: 0, background: "none", cursor: "pointer", marginTop: 6 }} onClick={() => setMini((m) => !m)} title={mini ? "Lebarkan menu" : "Ciutkan menu"}>
            {mini ? <CaretDoubleRightIcon size={20} /> : <CaretDoubleLeftIcon size={20} />}
            <span className="lbl">Ciutkan menu</span>
          </button>
          <div className="side-user">
            <span className="avatar">{user.nama.split(" ").pop()?.[0] ?? "U"}</span>
            <div className="who" style={{ minWidth: 0 }}>
              <b>{user.nama}</b>
              <span className="faint xs">{user.peran}</span>
            </div>
            <button className="icon-btn who" style={{ marginLeft: "auto", width: 36, height: 36 }} title="Keluar" aria-label="Keluar" onClick={() => { auth.logout(); nav("/"); }}>
              <SignOutIcon size={16} />
            </button>
          </div>
        </div>
      </aside>
      <div className="scrim" onClick={() => setDrawer(false)} aria-hidden />

      <div className="main">
        <header className="topbar">
          <div className="topbar-l" style={{ flex: 1 }}>
            <button className="icon-btn mobile-only" onClick={() => setDrawer(true)} aria-label="Buka menu">
              <ListIcon size={18} />
            </button>
            <form className="search" onSubmit={search} role="search">
              <MagnifyingGlassIcon size={16} className="faint" />
              <input placeholder="Cari ID siswa, mis. SIS-014" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari siswa" />
            </form>
          </div>
          <div className="topbar-r">
            {data && <span className="chip hide-sm"><span className="dot" /> {data.meta.baris} siswa · data publik</span>}
            <ThemeButton />
          </div>
        </header>
        <main id="isi">
          {error ? <div className="card">Data gagal dimuat ({error}).</div> : data ? <Outlet /> : <Loading />}
        </main>
      </div>
    </div>
  );
}

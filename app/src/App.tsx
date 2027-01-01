import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Loading } from "./lib";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
const Presentasi = lazy(() => import("./pages/Presentasi"));
import Layout from "./dash/Layout";
import { Boundary } from "./dash/boundary";

const Overview = lazy(() => import("./dash/Overview"));
const Kpi = lazy(() => import("./dash/Kpi"));
const Visualisasi = lazy(() => import("./dash/Visualisasi"));
const Monitoring = lazy(() => import("./dash/Monitoring"));
const Analisis = lazy(() => import("./dash/Analisis"));
const Rekomendasi = lazy(() => import("./dash/Rekomendasi"));
const Metodologi = lazy(() => import("./dash/Metodologi"));

const S = (el: React.ReactNode) => <Suspense fallback={<div className="site"><Loading /></div>}>{el}</Suspense>;
const D = (el: React.ReactNode) => <Suspense fallback={<div className="empty">Memuat halaman…</div>}>{el}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/masuk" element={<Login />} />
      <Route path="/presentasi" element={S(<Presentasi />)} />
      <Route path="/dashboard" element={<Layout />}>
        <Route index element={D(<Overview />)} />
        <Route path="kpi" element={D(<Kpi />)} />
        <Route path="visualisasi" element={D(<Visualisasi />)} />
        <Route path="monitoring" element={D(<Monitoring />)} />
        <Route path="analisis" element={D(<Analisis />)} />
        <Route path="rekomendasi" element={D(<Rekomendasi />)} />
        <Route path="metodologi" element={D(<Metodologi />)} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Pengaman tingkat atas: error apa pun tampil sebagai pesan, bukan layar kosong. */
export function SafeRoutes() {
  const { pathname } = useLocation();
  return (
    <Boundary resetKey={pathname}>
      <AppRoutes />
    </Boundary>
  );
}

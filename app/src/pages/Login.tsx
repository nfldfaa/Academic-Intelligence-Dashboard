import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftIcon, ArrowRightIcon, EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { auth, DEMO, fmt, useData } from "../lib";
import { Brand } from "./Landing";

export default function Login() {
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const { data } = useData();
  const [email, setEmail] = useState(DEMO.email);
  const [pw, setPw] = useState(DEMO.password);
  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (auth.login(email, pw)) nav(loc.state?.from ?? "/dashboard", { replace: true });
    else setErr("Email atau kata sandi belum sesuai. Pakai akun demo di bawah.");
  };

  return (
    <div className="site login">
      <div className="login-art">
        <Link to="/" className="chip glass" style={{ width: "fit-content", textDecoration: "none" }}>
          <ArrowLeftIcon size={14} /> Kembali ke beranda
        </Link>
        <div>
          <h2>Satu tempat untuk membaca perkembangan setiap siswa.</h2>
          <p style={{ opacity: 0.9, marginTop: 14, maxWidth: 420 }}>
            {data ? `${data.kpi.risiko_tinggi} dari ${data.kpi.total_siswa} siswa saat ini punya skor risiko tinggi.` : "Memuat ringkasan…"}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <span className="chip glass">Lulus KKM {data ? `${fmt(data.kpi.estimasi_lulus_kkm)}%` : "–"}</span>
          <span className="chip glass">Absen &gt; 7 hari {data ? `${fmt(data.kpi.persen_absen_tinggi)}%` : "–"}</span>
        </div>
      </div>
      <div className="login-form">
        <form className="login-box" onSubmit={submit}>
          <Brand />
          <h1>Masuk ke dashboard</h1>
          <p className="muted">Gunakan akun sekolah untuk membuka data akademik.</p>
          <div className="field">
            <label htmlFor="em">Email</label>
            <input id="em" className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pw">Kata sandi</label>
            <div style={{ position: "relative" }}>
              <input id="pw" className="input" type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "none", border: 0, cursor: "pointer", color: "var(--text2)" }}>
                {show ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
              </button>
            </div>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <button className="btn btn-grad" type="submit" style={{ width: "100%", justifyContent: "center", marginTop: 22 }}>
            Masuk <ArrowRightIcon size={16} />
          </button>
          <div className="demo-box">
            <b style={{ fontWeight: 500, color: "var(--ink)" }}>Akun demo</b> (sudah terisi): {DEMO.email} · {DEMO.password}
            <br />
            Login ini hanya simulasi di browser, tanpa server, untuk keperluan tugas.
          </div>
        </form>
      </div>
    </div>
  );
}

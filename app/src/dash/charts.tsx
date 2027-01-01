import type { ReactNode } from "react";
import { fmt } from "../lib";

/* Tooltip seragam untuk Recharts */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function Tip({ active, payload, label, unit = "", fmtLabel }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tt">
      <b>{fmtLabel ? fmtLabel(label, payload) : label}</b>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {payload.map((p: any) => (
        <div key={p.dataKey ?? p.name} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: p.color ?? p.fill ?? p.payload?.fill }} />
          <span className="muted">{p.name}</span>
          <span className="num" style={{ marginLeft: "auto" }}>{typeof p.value === "number" ? fmt(p.value) : p.value}{unit}</span>
        </div>
      ))}
    </div>
  );
}

export function Legend3({ extra }: { extra?: ReactNode }) {
  return (
    <div className="legend">
      <span className="cls cls-H">Tinggi (90–100)</span>
      <span className="cls cls-M">Sedang (70–89)</span>
      <span className="cls cls-L">Rendah (0–69)</span>
      {extra}
    </div>
  );
}

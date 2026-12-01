import { useEffect, useState } from "react";

export const slug = (s = "") => s.toLowerCase().replace(/\s+/g, "-");

export const Pill = ({ children }) => <span className={`pill ${slug(String(children))}`}>{children}</span>;

export function Bar({ value = 0 }) {
  return <div className="bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
    <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} /></div>;
}

export function Ring({ value, size = 140, label, stroke = 12 }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, v = value ?? 0;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="url(#g)" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} style={{ transition: "stroke-dashoffset .6s" }} />
        <defs><linearGradient id="g"><stop offset="0%" stopColor="#6c5ce7" /><stop offset="100%" stopColor="#ff4d8d" /></linearGradient></defs>
      </svg>
      <div className="val"><div style={{ fontSize: size / 4.2 }}>{value == null ? "—" : `${value}%`}</div>
        {label && <div className="muted small" style={{ fontWeight: 500 }}>{label}</div>}</div>
    </div>
  );
}

// Simple SVG trend line for readiness history.
export function Trend({ points }) {
  if (!points?.length) return <p className="muted small">No readiness snapshots yet.</p>;
  const w = 520, h = 140, pad = 12;
  const xs = (i) => pad + (points.length === 1 ? (w - 2 * pad) / 2 : (i * (w - 2 * pad)) / (points.length - 1));
  const ys = (s) => h - pad - (s / 100) * (h - 2 * pad);
  const d = points.map((p, i) => `${i ? "L" : "M"}${xs(i)},${ys(p.score)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label="Readiness score over time">
      {[0, 50, 100].map((g) => <line key={g} x1={pad} x2={w - pad} y1={ys(g)} y2={ys(g)} stroke="var(--line)" />)}
      <path d={d} fill="none" stroke="var(--brand)" strokeWidth="3" strokeLinejoin="round" />
      {points.map((p, i) => <circle key={i} cx={xs(i)} cy={ys(p.score)} r="4" fill="var(--brand)"><title>{p.date}: {p.score}%</title></circle>)}
    </svg>
  );
}

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="card modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="row between" style={{ marginBottom: 16 }}><h2>{title}</h2>
          <button className="btn sm" onClick={onClose} aria-label="Close">✕</button></div>
        {children}
      </div>
    </div>
  );
}

export const PageHead = ({ title, subtitle, children }) => (
  <div className="page-head"><div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div><div className="row">{children}</div></div>
);

export const Empty = ({ children }) => <div className="empty">{children}</div>;

// Shared loading / error wrapper for useApi results.
export function State({ q, children }) {
  if (q.loading && !q.data) return <div className="stack" aria-busy="true"><div className="skel" /><div className="skel" /></div>;
  if (q.error) return <div className="alert">{q.error.message}</div>;
  return <div className="page">{children(q.data)}</div>;
}

const ICONS = {
  dashboard: "M3 3h8v8H3zM13 3h8v5h-8zM13 10h8v11h-8zM3 13h8v8H3z",
  skills: "M4 20V11M10 20V4M16 20v-6M22 20H2",
  projects: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
  resume: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  jobs: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 11.5v1",
  interviews: "M4 5h16v11H9l-5 4z",
};
export const Icon = ({ name }) => (
  <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
);

// 20 forged segments that light up one after another on load.
export function Segments({ value = 0 }) {
  const on = Math.round(((value || 0) / 100) * 20);
  return (
    <div className="segs" role="img" aria-label={`${value}% ready`}>
      {Array.from({ length: 20 }, (_, i) => <i key={i} className={i < on ? "on" : ""} style={{ "--i": i }} />)}
    </div>
  );
}

// Stable colour tone (t0..t5) for any label, e.g. a skill category.
export const tone = (s = "") => "t" + ([...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % 6);

// Number that counts up from 0 on first render.
export function CountUp({ value }) {
  const n = Number(value);
  const [v, setV] = useState(Number.isFinite(n) ? 0 : value);
  useEffect(() => {
    if (!Number.isFinite(n)) return setV(value);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(n);
    let raf, start;
    const step = (t) => {
      start ??= t;
      const p = Math.min(1, (t - start) / 700);
      setV(Math.round(n * (1 - Math.pow(1 - p, 3)) * 10) / 10);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n, value]);
  return <>{v}</>;
}

// Colourful burst; render with a changing key to replay.
export function Confetti() {
  const colors = ["#6c5ce7", "#ff4d8d", "#ff8a3d", "#12b8a0", "#2d9cff", "#ffc93c"];
  const bits = Array.from({ length: 46 }, (_, i) => ({
    left: Math.random() * 100, dx: (Math.random() - 0.5) * 240, rot: 180 + Math.random() * 540,
    delay: Math.random() * 0.25, bg: colors[i % colors.length],
  }));
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((b, i) => <i key={i} style={{ left: `${b.left}%`, background: b.bg, animationDelay: `${b.delay}s`, "--dx": `${b.dx}px`, "--rot": `${b.rot}deg` }} />)}
    </div>
  );
}

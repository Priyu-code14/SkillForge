import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api.js";
import { useApi } from "../hooks.js";
import { Bar, Confetti, Empty, PageHead, Pill, Ring, State, Trend, tone } from "../components/ui.jsx";
import { useToast } from "../App.jsx";

const TABS = ["Skill match", "Readiness", "Roadmap"];

export default function JobDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const job = useApi(`/jobs/${id}/`);
  const [tab, setTab] = useState(0);
  const [ver, setVer] = useState(0);

  async function reanalyze() {
    await api.post(`/jobs/${id}/reanalyze/`); job.reload(); setVer(ver + 1); setTab(0);
  }

  async function remove() {
    if (confirm("Delete this job analysis?")) { await api.del(`/jobs/${id}/`); nav("/jobs"); }
  }

  return (
    <State q={job}>{(j) => (
      <>
        <PageHead title={j.job_title} subtitle={`${j.required_count} required and ${j.preferred_count} preferred skills detected`}>
          <Link className="btn" to="/jobs">All jobs</Link><button className="btn" onClick={reanalyze}>Re-analyse skills</button><button className="btn danger" onClick={remove}>Delete</button>
        </PageHead>
        <div className="tabs" role="tablist">
          {TABS.map((t, i) => <button key={t} role="tab" aria-selected={tab === i} className={`tab ${tab === i ? "active" : ""}`} onClick={() => setTab(i)}>{t}</button>)}
        </div>
        {tab === 0 && <Match key={ver} id={id} />}
        {tab === 1 && <Readiness id={id} />}
        {tab === 2 && <Roadmap id={id} />}
      </>
    )}</State>
  );
}

function SkillRows({ rows }) {
  if (!rows.length) return <p className="muted small">None detected.</p>;
  return (
    <table className="table">
      <thead><tr><th>Skill</th><th>Status</th><th>Your level</th><th>Evidence</th></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.skill_id}>
          <td><strong>{r.skill}</strong></td>
          <td><Pill>{r.status}</Pill></td>
          <td>{r.level || <span className="muted">Not tracked</span>}</td>
          <td className="small">
            {r.in_resume ? "In resume. " : "Not found in resume. "}
            {r.projects.length ? `Projects: ${r.projects.join(", ")}.` : "No project uses it."}
            {r.suggestion && <div className="muted">{r.suggestion}</div>}
          </td>
        </tr>))}
      </tbody>
    </table>
  );
}

function Match({ id }) {
  const q = useApi(`/jobs/${id}/match/`);
  return (
    <State q={q}>{(m) => (
      <div className="stack">
        <div className="grid g4">
          {[["Matched", m.summary.matched], ["Partial", m.summary.partial], ["Missing", m.summary.missing], ["Required total", m.summary.total_required]].map(([l, n]) => (
            <div className="card stat" key={l}><div className="num">{n}</div><div className="label">{l}</div></div>))}
        </div>
        <div className="card"><h2>Required skills</h2><SkillRows rows={m.required} /></div>
        <div className="card"><h2>Preferred skills</h2><SkillRows rows={m.preferred} /></div>
      </div>
    )}</State>
  );
}

function Readiness({ id }) {
  const q = useApi(`/jobs/${id}/readiness/`);
  const [saved, setSaved] = useState(false);
  const toast = useToast();
  async function snapshot() { await api.post(`/jobs/${id}/readiness/`); setSaved(true); q.reload(); toast("Snapshot saved"); }
  const parts = (r) => [
    ["Skills", r.skill_score, "35%"], ["Projects", r.project_score, "25%"],
    ["Interview practice", r.interview_score, "20%"], ["Resume match", r.portfolio_score, "20%"],
  ];
  return (
    <State q={q}>{(r) => (
      <div className="grid g2">
        <div className="card stack" style={{ textAlign: "center" }}>
          <div><Ring value={r.total_score} size={180} label="overall readiness" /></div>
          <button className="btn primary" onClick={snapshot}>Save snapshot</button>
          {saved && <p className="small muted">Snapshot saved to your history.</p>}
          <Trend points={r.history} />
        </div>
        <div className="card stack">
          <h2>How this score is calculated</h2>
          {parts(r).map(([label, v, w]) => (
            <div key={label}><div className="row between small"><strong>{label}</strong><span>{v}% × {w}</span></div><Bar value={v} /></div>))}
          <p className="small muted">
            {r.counts.matched} matched, {r.counts.partial} partial, {r.counts.missing} missing of {r.counts.total_required} required skills.
            {" "}{r.counts.interview_sessions} practice session(s), average confidence {r.counts.average_confidence || "—"}/5.
          </p>
        </div>
      </div>
    )}</State>
  );
}

function Roadmap({ id }) {
  const q = useApi(`/jobs/${id}/roadmap/`);
  const [busy, setBusy] = useState(false);
  const [burst, setBurst] = useState(0);
  const toast = useToast();
  async function generate() { setBusy(true); await api.post(`/jobs/${id}/roadmap/`); setBusy(false); q.reload(); }
  async function setStatus(goal, status) {
    await api.patch(`/goals/${goal}/`, { status }); q.reload();
    if (status === "Completed") { setBurst((b) => b + 1); toast("Step completed. Nice work!"); }
  }

  return (
    <State q={q}>{(r) => {
      const groups = [];
      r.goals.forEach((g) => {
        const last = groups[groups.length - 1];
        last && last.name === g.skill_name ? last.goals.push(g) : groups.push({ name: g.skill_name, priority: g.priority, goals: [g] });
      });
      return (
        <div className="stack">
          {burst > 0 && <Confetti key={burst} />}
          <div className="card row between">
            <div style={{ flex: 1, minWidth: 220 }}>
              <strong>{r.completed}/{r.total} steps done</strong><Bar value={r.progress} />
              {r.next_goal && <p className="small muted" style={{ marginTop: 6 }}>Next: {r.next_goal.title}</p>}
            </div>
            <button className="btn primary" onClick={generate} disabled={busy}>{r.total ? "Add missing steps" : "Generate roadmap"}</button>
          </div>
          {groups.length === 0 && <div className="card"><Empty>No roadmap yet. Generate one from the skills you still need.</Empty></div>}
          {groups.map((g) => (
            <div className={`card accent ${tone(g.name)}`} key={g.name}>
              <div className="row between"><h2>{g.name}</h2><Pill>{g.priority}</Pill></div>
              {g.goals.map((goal) => (
                <div className="list-item" key={goal.id}>
                  <div><strong>{goal.title}</strong> <span className="chip">{goal.phase}</span>
                    {goal.description && <p className="small muted">{goal.description}</p>}</div>
                  <select aria-label={`Status for ${goal.title}`} style={{ width: "auto" }} value={goal.status} onChange={(e) => setStatus(goal.id, e.target.value)}>
                    {["Pending", "In Progress", "Completed"].map((s) => <option key={s}>{s}</option>)}</select>
                </div>))}
            </div>))}
        </div>
      );
    }}</State>
  );
}

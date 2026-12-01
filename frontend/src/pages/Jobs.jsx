import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, firstError } from "../api.js";
import { useApi } from "../hooks.js";
import { Empty, Modal, PageHead, State } from "../components/ui.jsx";

export default function Jobs() {
  const q = useApi("/jobs/");
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ job_title: "", raw_description: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const job = await api.post("/jobs/", form);
      nav(`/jobs/${job.id}`);
    } catch (err) { setError(firstError(err)); setBusy(false); }
  }

  return (
    <>
      <PageHead title="Jobs & Readiness" subtitle="Paste a job description. Only skills that exist in SkillForge are extracted — nothing is guessed.">
        <button className="btn primary" onClick={() => setOpen(true)}>+ Analyse a job</button>
      </PageHead>
      <State q={q}>{(jobs) => jobs.length === 0 ? <div className="card"><Empty>No job analyses yet.</Empty></div> : (
        <div className="grid g2">
          {jobs.map((j) => (
            <Link to={`/jobs/${j.id}`} key={j.id} className="card stack" style={{ color: "inherit" }}>
              <h3>{j.job_title}</h3>
              <div className="row small muted"><span>{j.required_count} required</span><span>{j.preferred_count} preferred</span><span>{new Date(j.created_at).toLocaleDateString()}</span></div>
            </Link>
          ))}
        </div>
      )}</State>
      {open && (
        <Modal title="Analyse a job" onClose={() => setOpen(false)}>
          <form onSubmit={add}>
            {error && <div className="alert">{error}</div>}
            <div className="field"><label htmlFor="jt">Job title</label><input id="jt" required value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} /></div>
            <div className="field"><label htmlFor="jd">Job description</label>
              <textarea id="jd" required style={{ minHeight: 200 }} value={form.raw_description} onChange={(e) => setForm({ ...form, raw_description: e.target.value })} /></div>
            <button className="btn primary" style={{ marginTop: 18 }} disabled={busy}>{busy ? "Analysing…" : "Analyse"}</button>
          </form>
        </Modal>
      )}
    </>
  );
}

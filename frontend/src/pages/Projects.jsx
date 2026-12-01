import { useState } from "react";
import { api, firstError } from "../api.js";
import { useApi } from "../hooks.js";
import { Empty, Modal, PageHead, Pill, State } from "../components/ui.jsx";
import { useToast } from "../App.jsx";

const blank = { name: "", description: "", technologies: "", github_url: "", live_url: "", status: "Planning", skills: [], start_date: "", end_date: "" };

export default function Projects() {
  const q = useApi("/projects/");
  const catalog = useApi("/skills/catalog/");
  const [edit, setEdit] = useState(null); // null | project object (id undefined => new)
  const [error, setError] = useState("");
  const toast = useToast();
  const statusTone = { Completed: "t3", "In Progress": "t2", Planning: "t4" };

  async function save(e) {
    e.preventDefault();
    try {
      const { id, skill_names, ...body } = edit;
      body.start_date = body.start_date || null; body.end_date = body.end_date || null;
      id ? await api.put(`/projects/${id}/`, body) : await api.post("/projects/", body);
      setEdit(null); setError(""); q.reload(); toast("Project saved");
    } catch (err) { setError(firstError(err)); }
  }
  async function remove(p) {
    if (confirm(`Delete "${p.name}"?`)) { await api.del(`/projects/${p.id}/`); q.reload(); }
  }
  const set = (k) => (e) => setEdit({ ...edit, [k]: e.target.value });
  const toggle = (id) => setEdit({ ...edit, skills: edit.skills.includes(id) ? edit.skills.filter((x) => x !== id) : [...edit.skills, id] });

  return (
    <>
      <PageHead title="Projects" subtitle="Tag the skills each project demonstrates — readiness uses them.">
        <button className="btn primary" onClick={() => { setError(""); setEdit({ ...blank }); }}>+ New project</button>
      </PageHead>
      <State q={q}>{(items) => items.length === 0 ? <div className="card"><Empty>No projects yet.</Empty></div> : (
        <div className="grid g2">
          {items.map((p) => (
            <article className={`card accent hover stack ${statusTone[p.status] || "t0"}`} key={p.id}>
              <div className="row between"><h3>{p.name}</h3><Pill>{p.status}</Pill></div>
              <p className="muted small">{p.description}</p>
              {p.skill_names.length > 0 && <div className="chips">{p.skill_names.map((n) => <span className="chip" key={n}>{n}</span>)}</div>}
              <div className="row">
                {p.github_url && <a className="small" href={p.github_url} target="_blank" rel="noreferrer">GitHub</a>}
                {p.live_url && <a className="small" href={p.live_url} target="_blank" rel="noreferrer">Live site</a>}
                <span style={{ flex: 1 }} />
                <button className="btn sm" onClick={() => { setError(""); setEdit(p); }}>Edit</button>
                <button className="btn sm danger" onClick={() => remove(p)}>Delete</button>
              </div>
            </article>
          ))}
        </div>
      )}</State>

      {edit && (
        <Modal title={edit.id ? "Edit project" : "New project"} onClose={() => setEdit(null)}>
          <form onSubmit={save}>
            {error && <div className="alert">{error}</div>}
            <div className="field"><label htmlFor="n">Name</label><input id="n" required value={edit.name} onChange={set("name")} /></div>
            <div className="field"><label htmlFor="d">Description</label><textarea id="d" required value={edit.description} onChange={set("description")} /></div>
            <div className="field"><label htmlFor="t">Technologies</label><input id="t" placeholder="Python, Django, MySQL" value={edit.technologies} onChange={set("technologies")} /></div>
            <div className="field"><label htmlFor="s">Status</label>
              <select id="s" value={edit.status} onChange={set("status")}>{["Planning", "In Progress", "Completed"].map((s) => <option key={s}>{s}</option>)}</select></div>
            <div className="grid g2" style={{ gap: 14 }}>
              <div className="field"><label htmlFor="sd">Start date</label><input id="sd" type="date" value={edit.start_date || ""} onChange={set("start_date")} /></div>
              <div className="field"><label htmlFor="ed">End date</label><input id="ed" type="date" value={edit.end_date || ""} onChange={set("end_date")} /></div>
            </div>
            <div className="field"><label htmlFor="g">GitHub URL</label><input id="g" type="url" value={edit.github_url} onChange={set("github_url")} /></div>
            <div className="field"><label htmlFor="l">Live URL</label><input id="l" type="url" value={edit.live_url} onChange={set("live_url")} /></div>
            <div className="field"><label>Skills demonstrated</label>
              <div className="chips">{catalog.data?.map((s) => (
                <button type="button" key={s.id} className={`chip ${edit.skills.includes(s.id) ? "pill" : ""}`} style={{ cursor: "pointer" }}
                  aria-pressed={edit.skills.includes(s.id)} onClick={() => toggle(s.id)}>{s.name}</button>))}</div></div>
            <button className="btn primary" style={{ marginTop: 18 }}>Save project</button>
          </form>
        </Modal>
      )}
    </>
  );
}

import { useRef, useState } from "react";
import { api, firstError } from "../api.js";
import { useApi } from "../hooks.js";
import { PageHead, State } from "../components/ui.jsx";

export default function Resume() {
  const q = useApi("/resume/");
  const file = useRef();
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  async function upload(e) {
    e.preventDefault();
    if (!file.current.files[0]) return setMsg({ ok: false, text: "Please choose a PDF or DOCX file." });
    const fd = new FormData();
    fd.append("file", file.current.files[0]);
    setBusy(true);
    try {
      const r = await api.post("/resume/", fd);
      setMsg({ ok: r.text_extracted, text: r.text_extracted ? `Parsed. ${r.projects_added} new project(s) added.` : "Uploaded, but no text could be extracted from this file." });
      q.reload();
    } catch (err) { setMsg({ ok: false, text: firstError(err) }); }
    finally { setBusy(false); }
  }
  async function track(skill) { await api.post("/skills/", { skill: skill.id, level: "Beginner" }); q.reload(); }

  return (
    <>
      <PageHead title="Resume" subtitle="Skills are only detected from text actually found in your file." />
      <div className="grid g2">
        <form className="card stack" onSubmit={upload}>
          <h2>Upload resume</h2>
          {msg && <div className={`alert ${msg.ok ? "ok" : ""}`}>{msg.text}</div>}
          <input ref={file} type="file" accept=".pdf,.docx" aria-label="Resume file" />
          <button className="btn primary" disabled={busy}>{busy ? "Parsing…" : "Upload & parse"}</button>
        </form>
        <State q={q}>{(r) => (
          <div className="card stack">
            <h2>Detected skills</h2>
            {!r.uploaded ? <p className="muted">No resume uploaded yet.</p> : (
              <>
                <p className="small muted">{r.filename}</p>
                {r.detected_skills.length === 0 ? <p className="muted">Not detected.</p> : (
                  <div className="chips">{r.detected_skills.map((s) => (
                    <span key={s.id} className="chip">{s.name}
                      {r.suggested_skills.includes(s.id) && <button className="btn sm" style={{ marginLeft: 6, padding: "0 6px" }} onClick={() => track(s)} title="Add to my skills as Beginner">+</button>}
                    </span>))}</div>)}
                {r.project_blocks?.length > 0 && (<>
                  <h3>Projects found in resume</h3>
                  {r.project_blocks.map((b) => <div key={b.title} className="small"><strong>{b.title}</strong>{b.technologies && <span className="muted">, {b.technologies}</span>}</div>)}
                </>)}
                <p className="small muted">“+” adds an untracked skill to your list as Beginner — you can raise the level on the Skills page.</p>
              </>)}
          </div>
        )}</State>
      </div>
    </>
  );
}

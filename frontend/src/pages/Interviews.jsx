import { useState } from "react";
import { api, firstError } from "../api.js";
import { useApi } from "../hooks.js";
import { Empty, Modal, PageHead, Pill, State } from "../components/ui.jsx";
import { useAuth } from "../App.jsx";

const TABS = ["Role questions", "By my skills", "Project questions", "Progress"];

export default function Interviews() {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState(0);
  const [version, setVersion] = useState(0); // bump to refresh the active tab
  const roles = useApi("/roles/");

  async function changeRole(e) {
    setUser(await api.patch("/auth/me/", { target_role: e.target.value || null }));
    setVersion((v) => v + 1);
  }

  return (
    <>
      <PageHead title="Interview prep" subtitle="Practise, rate your confidence honestly, and watch your readiness improve.">
        <select aria-label="Target role" style={{ width: "auto" }} value={user.target_role?.id || ""} onChange={changeRole}>
          <option value="">No target role</option>
          {roles.data?.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </PageHead>
      <div className="tabs" role="tablist">
        {TABS.map((t, i) => <button key={t} role="tab" aria-selected={tab === i} className={`tab ${tab === i ? "active" : ""}`} onClick={() => setTab(i)}>{t}</button>)}
      </div>
      {tab === 0 && <Questions key={`r${version}`} path="/interviews/" onChange={() => setVersion((v) => v + 1)} />}
      {tab === 1 && <Questions key={`s${version}`} path="/interviews/skills/" intro="Questions matching the skills you track." onChange={() => setVersion((v) => v + 1)} />}
      {tab === 2 && <Questions key={`p${version}`} path="/interviews/projects/" intro="Questions attached to your own projects." onChange={() => setVersion((v) => v + 1)} />}
      {tab === 3 && <Progress key={`g${version}`} />}
    </>
  );
}

function Questions({ path, intro, onChange }) {
  const q = useApi(path);
  const [active, setActive] = useState(null);
  const [show, setShow] = useState(false);
  const [form, setForm] = useState({ confidence: 3, notes: "" });
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    try {
      await api.post(`/interviews/${active.id}/practice/`, { confidence: Number(form.confidence), notes: form.notes });
      setActive(null); onChange();
    } catch (err) { setError(firstError(err)); }
  }

  return (
    <State q={q}>{(d) => (
      <>
        {intro && <p className="muted" style={{ marginBottom: 12 }}>{intro}</p>}
        <div className="card">
          {d.questions.length === 0 ? <Empty>No questions here yet.</Empty> : d.questions.map((qu) => (
            <div className="list-item" key={qu.id}>
              <div><strong>{qu.question}</strong>
                <div className="row" style={{ marginTop: 4 }}>
                  <span className="chip">{qu.category}</span><Pill>{qu.difficulty}</Pill>
                  {qu.project && <span className="small muted">Project: {qu.project}</span>}
                  {qu.practiced && <span className="small muted">✓ practised</span>}
                </div></div>
              <button className="btn sm" onClick={() => { setActive(qu); setShow(false); setError(""); setForm({ confidence: 3, notes: "" }); }}>Practise</button>
            </div>))}
        </div>
        {active && (
          <Modal title="Practise" onClose={() => setActive(null)}>
            <form onSubmit={submit} className="stack">
              {error && <div className="alert">{error}</div>}
              <p><strong>{active.question}</strong></p>
              <button type="button" className="btn sm" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"} explanation</button>
              {show && <p className="small muted">{active.explanation || "No explanation stored for this question."}</p>}
              <div className="field"><label htmlFor="c">Confidence: {form.confidence}/5</label>
                <input id="c" type="range" min="1" max="5" value={form.confidence} onChange={(e) => setForm({ ...form, confidence: e.target.value })} /></div>
              <div className="field"><label htmlFor="nt">Notes</label><textarea id="nt" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
              <button className="btn primary">Save session</button>
            </form>
          </Modal>
        )}
      </>
    )}</State>
  );
}

function Progress() {
  const q = useApi("/interviews/progress/");
  return (
    <State q={q}>{(d) => (
      <div className="stack">
        <div className="grid g3">
          <div className="card stat"><div className="num">{d.practiced}</div><div className="label">Practice sessions</div></div>
          <div className="card stat"><div className="num">{d.average_confidence ?? "—"}</div><div className="label">Average confidence (1–5)</div></div>
          <div className="card"><div className="label muted small">By category</div>
            <div className="chips" style={{ marginTop: 6 }}>{d.by_category.length ? d.by_category.map((c) => <span className="chip" key={c.question__category}>{c.question__category}: {c.count}</span>) : <span className="muted small">Nothing yet</span>}</div>
            <div className="label muted small" style={{ marginTop: 10 }}>By difficulty</div>
            <div className="chips" style={{ marginTop: 6 }}>{d.by_difficulty.map((c) => <span className="chip" key={c.question__difficulty}>{c.question__difficulty}: {c.count}</span>)}</div></div>
        </div>
        <div className="card">
          <h2>History</h2>
          {d.sessions.length === 0 ? <Empty>No sessions yet — practise a question first.</Empty> : (
            <table className="table">
              <thead><tr><th>Question</th><th>Confidence</th><th>Notes</th><th>Date</th></tr></thead>
              <tbody>{d.sessions.map((s) => (
                <tr key={s.id}><td><strong>{s.question}</strong><div className="small muted">{s.category}, {s.difficulty}</div></td>
                  <td>{s.confidence}/5</td><td className="small">{s.notes || "—"}</td>
                  <td className="small">{new Date(s.practiced_at).toLocaleDateString()}</td></tr>))}</tbody>
            </table>)}
        </div>
      </div>
    )}</State>
  );
}

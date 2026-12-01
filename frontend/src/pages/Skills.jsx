import { useState } from "react";
import { api, firstError } from "../api.js";
import { useApi } from "../hooks.js";
import { Bar, Empty, Modal, PageHead, Pill, State, tone } from "../components/ui.jsx";
import { useToast } from "../App.jsx";

export default function Skills() {
  const mine = useApi("/skills/");
  const catalog = useApi("/skills/catalog/");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ skill: "", level: "Beginner" });
  const [error, setError] = useState("");
  const toast = useToast();

  async function save(e) {
    e.preventDefault();
    try {
      await api.post("/skills/", { skill: Number(form.skill), level: form.level });
      setAdding(false); setError(""); mine.reload(); toast("Skill saved");
    } catch (err) { setError(firstError(err)); }
  }
  async function remove(id) { await api.del(`/skills/${id}/`); mine.reload(); toast("Skill removed"); }

  return (
    <>
      <PageHead title="Skills" subtitle="Bars show your stored score: Beginner 30, Intermediate 60, Advanced 90.">
        <button className="btn primary" onClick={() => { setAdding(true); setForm({ skill: "", level: "Beginner" }); }}>+ Add / update skill</button>
      </PageHead>
      <State q={mine}>{(skills) => skills.length === 0 ? <div className="card"><Empty>No skills yet — add your first one.</Empty></div> : (
        <div className="grid g3">
          {skills.map((s) => (
            <div className={`card accent hover ${tone(s.skill.category)}`} key={s.id}>
              <div className="row between"><h3>{s.skill.name}</h3><Pill>{s.level}</Pill></div>
              <p className="muted small" style={{ margin: "2px 0 10px" }}>{s.skill.category}</p>
              <Bar value={s.score} />
              <div className="row between" style={{ marginTop: 10 }}><span className="small muted">{s.score}/100</span>
                <button className="btn sm danger" onClick={() => remove(s.id)}>Remove</button></div>
            </div>
          ))}
        </div>
      )}</State>

      {adding && (
        <Modal title="Add or update a skill" onClose={() => setAdding(false)}>
          <form onSubmit={save}>
            {error && <div className="alert">{error}</div>}
            <div className="field"><label htmlFor="sk">Skill</label>
              <select id="sk" required value={form.skill} onChange={(e) => setForm({ ...form, skill: e.target.value })}>
                <option value="">Choose…</option>
                {catalog.data?.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.category})</option>)}
              </select></div>
            <div className="field"><label htmlFor="lv">Level</label>
              <select id="lv" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })}>
                {["Beginner", "Intermediate", "Advanced"].map((l) => <option key={l}>{l}</option>)}</select></div>
            <button className="btn primary" style={{ marginTop: 18 }}>Save</button>
          </form>
        </Modal>
      )}
    </>
  );
}

import { Link } from "react-router-dom";
import { useApi } from "../hooks.js";
import { Bar, CountUp, Empty, PageHead, Pill, Segments, State, tone } from "../components/ui.jsx";

export default function Dashboard() {
  const q = useApi("/dashboard/");
  return (
    <State q={q}>{(d) => {
      const score = d.readiness.score;
      return (
        <>
          <PageHead title={`Hello, ${d.user.username}`} subtitle={d.user.target_role ? `You are preparing for ${d.user.target_role.name}.` : "Pick a target role in Interview prep to get questions that fit it."}>
            <Link className="btn" to="/jobs">Analyse a job</Link>
          </PageHead>

          <section className="hero">
            <div className="hero-main">
              {score == null ? (
                <>
                  <div className="hero-num">0<small>%</small></div>
                  <Segments value={0} />
                  <p className="muted">No readiness score yet. Paste a job description and SkillForge will measure your skills, projects, interview practice and resume against it.</p>
                  <Link className="btn sun" style={{ marginTop: 18 }} to="/jobs">Add a job description</Link>
                </>
              ) : (
                <>
                  <div className="hero-num"><CountUp value={Math.round(score)} /><small>%</small></div>
                  <Segments value={score} />
                  <p>Ready for <strong>{d.readiness.job_title}</strong></p>
                  <p className="muted small">Based on your latest saved snapshot.</p>
                  <Link className="btn sun" style={{ marginTop: 18 }} to={`/jobs/${d.readiness.job_id}`}>See the breakdown</Link>
                </>
              )}
            </div>
            <div className="next">
              {d.next_goal ? (
                <>
                  <div><p className="small" style={{ fontWeight: 700 }}>Your next step{d.next_goal.skill ? ` in ${d.next_goal.skill}` : ""}</p>
                    <h2 style={{ marginTop: 6 }}>{d.next_goal.title}</h2></div>
                  <Link className="btn" to={`/jobs/${d.next_goal.job_id}`}>Open roadmap</Link>
                </>
              ) : (
                <>
                  <div><h2>No next step yet</h2><p style={{ marginTop: 6 }}>Generate a roadmap from a job analysis and your next task shows up here.</p></div>
                  <Link className="btn" to="/jobs">Choose a job</Link>
                </>
              )}
            </div>
          </section>

          <div className="tiles">
            <div className="tile t0"><div className="num"><CountUp value={d.skills.length} /></div><div className="label">Skills tracked</div></div>
            <div className="tile t1"><div className="num"><CountUp value={d.projects.completed} /> of {d.projects.total}</div><div className="label">Projects completed</div></div>
            <div className="tile t2"><div className="num"><CountUp value={d.interviews.practiced} /></div><div className="label">Questions practised</div></div>
            <div className="tile t3"><div className="num">{d.interviews.average_confidence == null ? "—" : <CountUp value={d.interviews.average_confidence} />}</div><div className="label">Average confidence out of 5</div></div>
          </div>

          <div className="grid g2">
              <div className="card">
              <h2>What makes up your score</h2>
              {!d.readiness.breakdown ? <Empty>Save a snapshot on a job page to see your score broken down.</Empty> : (
                <div className="parts" style={{ marginTop: 16 }}>
                  {[["Skills", "skills", "35%", "t0"], ["Projects", "projects", "25%", "t1"], ["Interview practice", "interview", "20%", "t2"], ["Resume match", "resume", "20%", "t3"]].map(([label, key, w, t]) => (
                    <div key={key} className={t}>
                      <div className="row between small"><strong>{label}</strong><span className="muted">{d.readiness.breakdown[key]}% of {w} weight</span></div>
                      <Bar value={d.readiness.breakdown[key]} />
                    </div>))}
                </div>)}
            </div>
            <div className="card">
              <div className="row between"><h2>Your skills</h2><Link className="btn sm" to="/skills">Manage skills</Link></div>
              {d.skills.length === 0 ? <Empty>Add your first skill to start tracking.</Empty> : d.skills.slice(0, 6).map((s) => (
                <div key={s.id} className={tone(s.skill.category)} style={{ marginTop: 14 }}>
                  <div className="row between small"><strong>{s.skill.name}</strong><Pill>{s.level}</Pill></div>
                  <Bar value={s.score} />
                </div>
              ))}
            </div>
          </div>
        </>
      );
    }}</State>
  );
}

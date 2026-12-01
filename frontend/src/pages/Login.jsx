import { useState } from "react";
import { Link } from "react-router-dom";
import { api, firstError } from "../api.js";
import { useAuth } from "../App.jsx";

export default function Login({ mode }) {
  const { setUser } = useAuth();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const body = isLogin ? { username: form.username, password: form.password } : form;
      setUser(await api.post(isLogin ? "/auth/login/" : "/auth/register/", body));
    } catch (err) { setError(firstError(err)); }
    finally { setBusy(false); }
  }

  return (
    <div className="auth">
      <section className="auth-hero">
        <span className="blob b1" /><span className="blob b2" /><span className="blob b3" />
        <div className="brand"><span className="brand-mark">S</span>SkillForge</div>
        <h1>Find out how ready you really are.</h1>
        <p>Compare your skills, projects and resume with a real job description, then follow a roadmap that closes the gaps.</p>
        <div className="demo" aria-label="Example skill analysis">
          <p className="cap">Example analysis for a Backend Developer job</p>
          {[["Python", "Matched"], ["Django", "Partial"], ["Docker", "Missing"]].map(([n, st]) => (
            <div className="list-item" key={n}><strong>{n}</strong><span className={`pill ${st.toLowerCase()}`}>{st}</span></div>))}
        </div>
      </section>
      <section className="auth-form">
        <form className="card" onSubmit={submit}>
          <h2 style={{ marginBottom: 4 }}>{isLogin ? "Welcome back" : "Create your account"}</h2>
          <p className="muted small" style={{ marginBottom: 18 }}>{isLogin ? "Log in to continue." : "It takes less than a minute."}</p>
          {error && <div className="alert" role="alert">{error}</div>}
          <div className="field"><label htmlFor="u">Username</label><input id="u" value={form.username} onChange={set("username")} required autoComplete="username" /></div>
          {!isLogin && <div className="field"><label htmlFor="e">Email</label><input id="e" type="email" value={form.email} onChange={set("email")} /></div>}
          <div className="field"><label htmlFor="p">Password</label><input id="p" type="password" minLength={isLogin ? undefined : 8} value={form.password} onChange={set("password")} required autoComplete={isLogin ? "current-password" : "new-password"} /></div>
          <button className="btn primary" style={{ width: "100%", marginTop: 20, justifyContent: "center" }} disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Sign up"}</button>
          <p className="small muted" style={{ marginTop: 16, textAlign: "center" }}>
            {isLogin ? <>New here? <Link to="/register">Create an account</Link></> : <>Have an account? <Link to="/login">Log in</Link></>}
          </p>
        </form>
      </section>
    </div>
  );
}

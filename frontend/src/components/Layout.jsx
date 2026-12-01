import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../App.jsx";
import { Icon } from "./ui.jsx";

const links = [
  ["/", "dashboard", "Dashboard"], ["/skills", "skills", "Skills"], ["/projects", "projects", "Projects"],
  ["/resume", "resume", "Resume"], ["/jobs", "jobs", "Jobs and readiness"], ["/interviews", "interviews", "Interview prep"],
];

export default function Layout({ children }) {
  const { user, setUser, theme, setTheme } = useAuth();
  const dark = theme ? theme === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  const logout = async () => { await api.post("/auth/logout/"); setUser(null); nav("/login"); };

  return (
    <div className="shell">
      <aside className={`side ${open ? "open" : ""}`}>
        <div className="brand"><span className="brand-mark">S</span>SkillForge</div>
        <nav className="nav" onClick={() => setOpen(false)}>
          {links.map(([to, icon, label]) => (
            <NavLink key={to} to={to} end={to === "/"}><Icon name={icon} />{label}</NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <strong>{user.username}</strong>
          <div>{user.target_role?.name || "No target role set"}</div>
          <div className="row"><button className="btn ghost sm" onClick={logout}>Log out</button>
            <button className="btn ghost sm" onClick={() => setTheme(dark ? "light" : "dark")} aria-label="Switch colour theme">{dark ? "Light" : "Dark"} mode</button></div>
        </div>
      </aside>
      <div>
        <div className="topbar"><button className="btn sm ghost" style={{ margin: 0 }} onClick={() => setOpen(!open)} aria-label="Menu">Menu</button>SkillForge</div>
        <main className="main">{children}</main>
      </div>
    </div>
  );
}

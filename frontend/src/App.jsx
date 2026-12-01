import { createContext, useContext, useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes } from "react-router-dom";
import { api } from "./api.js";
import Layout from "./components/Layout.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Skills from "./pages/Skills.jsx";
import Projects from "./pages/Projects.jsx";
import Jobs from "./pages/Jobs.jsx";
import JobDetail from "./pages/JobDetail.jsx";
import Interviews from "./pages/Interviews.jsx";
import Resume from "./pages/Resume.jsx";

const AuthContext = createContext(null);
const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);
export const useAuth = () => useContext(AuthContext);

function Protected() {
  const { user } = useAuth();
  return user ? <Layout><Outlet /></Layout> : <Navigate to="/login" replace />;
}

export default function App() {
  const [user, setUser] = useState(undefined); // undefined = still checking
  const [toasts, setToasts] = useState([]);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem("sf-theme") || ""; } catch { return ""; } });

  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme; else delete document.documentElement.dataset.theme;
    try { theme ? localStorage.setItem("sf-theme", theme) : localStorage.removeItem("sf-theme"); } catch { /* ignore */ }
  }, [theme]);

  const toast = (msg) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  };

  useEffect(() => {
    api.csrf()
      .then(() => api.get("/auth/me/"))
      .then(setUser)
      .catch(() => setUser(null));
  }, []);

  if (user === undefined) return <div className="splash">Loading SkillForge…</div>;

  return (
    <AuthContext.Provider value={{ user, setUser, theme, setTheme }}>
      <ToastContext.Provider value={toast}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login mode="login" />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <Login mode="register" />} />
        <Route element={<Protected />}>
          <Route index element={<Dashboard />} />
          <Route path="skills" element={<Skills />} />
          <Route path="projects" element={<Projects />} />
          <Route path="resume" element={<Resume />} />
          <Route path="jobs" element={<Jobs />} />
          <Route path="jobs/:id" element={<JobDetail />} />
          <Route path="interviews" element={<Interviews />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <div className="toasts" role="status" aria-live="polite">{toasts.map((t) => <div className="toast" key={t.id}>{t.msg}</div>)}</div>
      </ToastContext.Provider>
    </AuthContext.Provider>
  );
}

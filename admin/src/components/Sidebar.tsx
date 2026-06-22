import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);

  const closeSidebar = () => setOpen(false);

  const navItems = [
    { to: "/", label: "Dashboard", icon: "📊" },
    { to: "/medecins", label: "Médecins", icon: "👨‍⚕️" },
    { to: "/patients", label: "Patients", icon: "👤" },
  ];

  return (
    <>
      <button className="hamburger-btn" onClick={() => setOpen(!open)}>
        {open ? "✕" : "☰"}
      </button>
      <div
        className={`sidebar-overlay ${open ? "open" : ""}`}
        onClick={closeSidebar}
      />
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-logo">
          <img src="/icon.png" alt="EburnyMed" style={{ width: 40, height: 40, borderRadius: 8, objectFit: "contain" }} />
          <div>
            <div className="sidebar-logo-text">EburnyMed</div>
            <div className="sidebar-logo-sub">Administration</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Navigation</div>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              onClick={closeSidebar}
            >
              <span className="nav-link-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div>
              <div className="sidebar-user-name">{user?.name}</div>
              <div className="sidebar-user-role">Administrateur</div>
            </div>
          </div>
          <button className="btn-logout" onClick={logout}>
            <span>🚪</span>
            Déconnexion
          </button>
        </div>
      </aside>
    </>
  );
}

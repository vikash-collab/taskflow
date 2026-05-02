import React from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard, FolderKanban, CheckSquare, Users, LogOut, Zap,
} from "lucide-react";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const initials = user?.name
    ?.split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>
            <Zap size={16} style={{ display: "inline", marginRight: 6, verticalAlign: "middle" }} />
            TaskFlow
          </h1>
          <span>Team Task Manager</span>
        </div>

        <nav className="sidebar-nav">
          <span className="nav-section-label">Navigation</span>

          <NavLink to="/dashboard" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
            <LayoutDashboard /> Dashboard
          </NavLink>

          <NavLink to="/projects" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
            <FolderKanban /> Projects
          </NavLink>

          <NavLink to="/tasks" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
            <CheckSquare /> My Tasks
          </NavLink>

          {user?.role === "ADMIN" && (
            <>
              <span className="nav-section-label" style={{ marginTop: 8 }}>Admin</span>
              <NavLink to="/users" className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}>
                <Users /> Users
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
            <button className="btn btn-ghost btn-icon" onClick={handleLogout} title="Logout">
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}

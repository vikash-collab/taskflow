import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { format, isPast } from "date-fns";
import {
  FolderKanban, CheckSquare, AlertTriangle, Clock, TrendingUp, Users
} from "lucide-react";

const STATUS_LABELS = { TODO: "To Do", IN_PROGRESS: "In Progress", IN_REVIEW: "In Review", DONE: "Done" };
const PRIORITY_COLORS = { URGENT: "#f43f5e", HIGH: "#f59e0b", MEDIUM: "#38bdf8", LOW: "#55556a" };

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/dashboard")
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!data) return null;

  const { summary, myTasks, recentActivity, projectStats } = data;

  const statCards = [
    { label: "Projects", value: summary.totalProjects, icon: FolderKanban, color: "#6c63ff" },
    { label: "Total Tasks", value: summary.totalTasks, icon: CheckSquare, color: "#38bdf8" },
    { label: "In Progress", value: summary.inProgressTasks, icon: TrendingUp, color: "#f59e0b" },
    { label: "Overdue", value: summary.overdueTasks, icon: AlertTriangle, color: "#f43f5e" },
    { label: "Completed", value: summary.completedTasks, icon: Clock, color: "#2dd4a0" },
    ...(user.role === "ADMIN" ? [{ label: "Total Users", value: summary.totalUsers, icon: Users, color: "#a78bfa" }] : []),
  ];

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Dashboard</h2>
          <p className="page-subtitle">Welcome back, {user.name.split(" ")[0]} 👋</p>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid">
        {statCards.map((s) => (
          <div key={s.label} className="stat-card" style={{ "--accent-color": s.color }}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 24 }}>
        {/* My Tasks */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 15 }}>My Upcoming Tasks</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/tasks")}>View all</button>
          </div>
          {myTasks.length === 0 ? (
            <div className="empty-state" style={{ padding: "20px" }}>
              <p>No tasks assigned to you</p>
            </div>
          ) : (
            myTasks.map((t) => (
              <div
                key={t.id}
                className={`task-card priority-${t.priority.toLowerCase()}`}
                onClick={() => navigate(`/projects/${t.projectId}`)}
              >
                <div className="task-title">{t.title}</div>
                <div className="task-meta">
                  <span className={`badge badge-${t.status.toLowerCase()}`}>{STATUS_LABELS[t.status]}</span>
                  <span className="text-xs text-muted">{t.project.name}</span>
                  {t.dueDate && (
                    <span className="text-xs" style={{ color: isPast(new Date(t.dueDate)) ? "var(--danger)" : "var(--text-muted)" }}>
                      Due {format(new Date(t.dueDate), "MMM d")}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Project Progress */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontSize: 15 }}>Project Progress</h3>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate("/projects")}>View all</button>
          </div>
          {projectStats.length === 0 ? (
            <div className="empty-state" style={{ padding: "20px" }}><p>No projects yet</p></div>
          ) : (
            projectStats.map((p) => (
              <div key={p.id} style={{ marginBottom: 16, cursor: "pointer" }} onClick={() => navigate(`/projects/${p.id}`)}>
                <div className="flex justify-between" style={{ marginBottom: 6 }}>
                  <span style={{ fontSize: 13, fontWeight: 500 }}>{p.name}</span>
                  <span className="text-xs text-muted">{p.progress}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                </div>
                <div className="text-xs text-muted mt-1">
                  {p.completedTasks}/{p.totalTasks} tasks · {p.members} members
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontSize: 15 }}>Recent Activity</h3>
        </div>
        {recentActivity.length === 0 ? (
          <div className="empty-state" style={{ padding: "20px" }}><p>No recent activity</p></div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Assignee</th>
                  <th>Status</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {recentActivity.map((t) => (
                  <tr key={t.id} style={{ cursor: "pointer" }} onClick={() => navigate(`/projects/${t.projectId}`)}>
                    <td style={{ fontWeight: 500 }}>{t.title}</td>
                    <td className="text-muted text-sm">{t.project.name}</td>
                    <td className="text-sm">{t.assignee?.name || <span className="text-muted">Unassigned</span>}</td>
                    <td><span className={`badge badge-${t.status.toLowerCase()}`}>{STATUS_LABELS[t.status]}</span></td>
                    <td className="text-xs text-muted">{format(new Date(t.updatedAt), "MMM d, HH:mm")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

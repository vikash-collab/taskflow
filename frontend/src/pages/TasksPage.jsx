import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { format, isPast } from "date-fns";
import { Search, Filter, CheckSquare } from "lucide-react";

const STATUS_LABELS = { TODO: "To Do", IN_PROGRESS: "In Progress", IN_REVIEW: "In Review", DONE: "Done" };

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: "", priority: "", search: "" });
  const { user } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    const params = new URLSearchParams();
    params.set("assigneeId", user.id);
    if (filters.status) params.set("status", filters.status);
    if (filters.priority) params.set("priority", filters.priority);

    api.get(`/tasks?${params}`)
      .then(({ tasks }) => setTasks(tasks))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [filters.status, filters.priority]);

  const displayed = tasks.filter((t) =>
    !filters.search || t.title.toLowerCase().includes(filters.search.toLowerCase())
  );

  const updateStatus = async (taskId, status) => {
    try {
      const { task } = await api.put(`/tasks/${taskId}`, { status });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? task : t)));
      toast.success("Status updated");
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">My Tasks</h2>
          <p className="page-subtitle">{displayed.length} task{displayed.length !== 1 ? "s" : ""} assigned to you</p>
        </div>
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-wrapper">
          <Search className="search-icon" />
          <input
            className="search-input"
            placeholder="Search tasks…"
            value={filters.search}
            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          />
        </div>
        <select className="filter-select" value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All Statuses</option>
          <option value="TODO">To Do</option>
          <option value="IN_PROGRESS">In Progress</option>
          <option value="IN_REVIEW">In Review</option>
          <option value="DONE">Done</option>
        </select>
        <select className="filter-select" value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })}>
          <option value="">All Priorities</option>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="URGENT">Urgent</option>
        </select>
      </div>

      {displayed.length === 0 ? (
        <div className="empty-state">
          <CheckSquare size={48} />
          <h3>No tasks found</h3>
          <p>Tasks assigned to you will appear here</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due Date</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <div style={{ fontWeight: 500, cursor: "pointer" }} onClick={() => navigate(`/projects/${t.projectId}`)}>
                        {t.title}
                      </div>
                      {t.description && <div className="text-xs text-muted mt-1">{t.description.slice(0, 60)}{t.description.length > 60 ? "…" : ""}</div>}
                    </td>
                    <td>
                      <span className="text-sm" style={{ cursor: "pointer", color: "var(--accent)" }} onClick={() => navigate(`/projects/${t.projectId}`)}>
                        {t.project.name}
                      </span>
                    </td>
                    <td><span className={`badge badge-${t.priority.toLowerCase()}`}>{t.priority}</span></td>
                    <td>
                      <select
                        className="filter-select"
                        value={t.status}
                        onChange={(e) => updateStatus(t.id, e.target.value)}
                        style={{ padding: "4px 8px", fontSize: 12 }}
                      >
                        <option value="TODO">To Do</option>
                        <option value="IN_PROGRESS">In Progress</option>
                        <option value="IN_REVIEW">In Review</option>
                        <option value="DONE">Done</option>
                      </select>
                    </td>
                    <td>
                      {t.dueDate ? (
                        <span style={{ fontSize: 13, color: isPast(new Date(t.dueDate)) && t.status !== "DONE" ? "var(--danger)" : "var(--text-secondary)" }}>
                          {format(new Date(t.dueDate), "MMM d, yyyy")}
                          {isPast(new Date(t.dueDate)) && t.status !== "DONE" && " ⚠"}
                        </span>
                      ) : <span className="text-muted text-sm">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

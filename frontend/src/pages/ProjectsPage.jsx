import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";
import { Plus, CheckSquare, Users, Trash2, X, FolderKanban } from "lucide-react";
import { format } from "date-fns";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  useEffect(() => {
    api.get("/projects")
      .then(({ projects }) => setProjects(projects))
      .finally(() => setLoading(false));
  }, []);

  const createProject = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { project } = await api.post("/projects", form);
      setProjects([project, ...projects]);
      setShowModal(false);
      setForm({ name: "", description: "" });
      toast.success("Project created!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Projects</h2>
          <p className="page-subtitle">{projects.length} project{projects.length !== 1 ? "s" : ""}</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={15} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div className="empty-state">
          <FolderKanban size={48} />
          <h3>No projects yet</h3>
          <p>Create your first project to get started</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowModal(true)}>
            <Plus size={15} /> Create Project
          </button>
        </div>
      ) : (
        <div className="project-grid">
          {projects.map((p) => (
            <div key={p.id} className="project-card" onClick={() => navigate(`/projects/${p.id}`)}>
              <div className="project-card-header">
                <div className="project-name">{p.name}</div>
                <p className="project-desc">{p.description || "No description"}</p>
              </div>

              <div className="project-stats">
                <span className="project-stat"><CheckSquare size={12} /> {p._count.tasks} tasks</span>
                <span className="project-stat"><Users size={12} /> {p.members.length} members</span>
                <span className="project-stat" style={{ marginLeft: "auto", fontSize: 11 }}>
                  {format(new Date(p.createdAt), "MMM d, yyyy")}
                </span>
              </div>

              <div style={{ marginTop: 12 }}>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {p.members.slice(0, 4).map((m) => (
                    <div
                      key={m.user.id}
                      className="avatar"
                      style={{ width: 24, height: 24, fontSize: 10 }}
                      title={m.user.name}
                    >
                      {m.user.name.slice(0, 2).toUpperCase()}
                    </div>
                  ))}
                  {p.members.length > 4 && (
                    <div className="avatar" style={{ width: 24, height: 24, fontSize: 10, background: "var(--bg-tertiary)", color: "var(--text-muted)" }}>
                      +{p.members.length - 4}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">New Project</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={createProject}>
              <div className="input-group">
                <label className="input-label">Project Name *</label>
                <input className="input" placeholder="e.g. Website Redesign" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="input-group">
                <label className="input-label">Description</label>
                <textarea className="input" placeholder="What is this project about?" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
              </div>
              <div className="flex gap-2" style={{ justifyContent: "flex-end", marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? "Creating…" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

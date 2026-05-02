import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import TaskModal from "../components/TaskModal";
import { format, isPast } from "date-fns";
import {
  Plus, ArrowLeft, Trash2, UserPlus, X, Edit2, CheckSquare, Users
} from "lucide-react";

const STATUS_LABELS = { TODO: "To Do", IN_PROGRESS: "In Progress", IN_REVIEW: "In Review", DONE: "Done" };
const STATUS_COLS = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [taskModal, setTaskModal] = useState(null); // null | "new" | task obj
  const [addMemberModal, setAddMemberModal] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("MEMBER");
  const [addingMember, setAddingMember] = useState(false);
  const [activeTab, setActiveTab] = useState("board");
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const load = () => {
    api.get(`/projects/${id}`)
      .then(({ project }) => setProject(project))
      .catch(() => navigate("/projects"))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const isAdmin = user.role === "ADMIN" ||
    project?.ownerId === user.id ||
    project?.members.find((m) => m.userId === user.id)?.role === "ADMIN";

  const deleteProject = async () => {
    if (!confirm("Delete this project and all its tasks?")) return;
    try {
      await api.delete(`/projects/${id}`);
      toast.success("Project deleted");
      navigate("/projects");
    } catch (err) { toast.error(err.message); }
  };

  const addMember = async (e) => {
    e.preventDefault();
    setAddingMember(true);
    try {
      const { member } = await api.post(`/projects/${id}/members`, { email: memberEmail, role: memberRole });
      setProject({ ...project, members: [...project.members, member] });
      setAddMemberModal(false);
      setMemberEmail("");
      toast.success("Member added!");
    } catch (err) { toast.error(err.message); }
    finally { setAddingMember(false); }
  };

  const removeMember = async (userId) => {
    if (!confirm("Remove this member?")) return;
    try {
      await api.delete(`/projects/${id}/members/${userId}`);
      setProject({ ...project, members: project.members.filter((m) => m.userId !== userId) });
      toast.success("Member removed");
    } catch (err) { toast.error(err.message); }
  };

  const deleteTask = async (taskId) => {
    if (!confirm("Delete this task?")) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setProject({ ...project, tasks: project.tasks.filter((t) => t.id !== taskId) });
      toast.success("Task deleted");
    } catch (err) { toast.error(err.message); }
  };

  const handleTaskSaved = (savedTask) => {
    setProject((prev) => {
      const exists = prev.tasks.find((t) => t.id === savedTask.id);
      return {
        ...prev,
        tasks: exists
          ? prev.tasks.map((t) => (t.id === savedTask.id ? savedTask : t))
          : [savedTask, ...prev.tasks],
      };
    });
    setTaskModal(null);
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;
  if (!project) return null;

  const tasksByStatus = STATUS_COLS.reduce((acc, s) => {
    acc[s] = project.tasks.filter((t) => t.status === s);
    return acc;
  }, {});

  return (
    <div className="page-container" style={{ maxWidth: "100%", padding: "28px 32px" }}>
      {/* Header */}
      <div className="page-header">
        <div className="flex items-center gap-3">
          <button className="btn btn-ghost btn-icon" onClick={() => navigate("/projects")}><ArrowLeft size={16} /></button>
          <div>
            <h2 className="page-title">{project.name}</h2>
            <p className="page-subtitle">{project.description || "No description"} · {project.tasks.length} tasks</p>
          </div>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => setAddMemberModal(true)}>
                <UserPlus size={14} /> Add Member
              </button>
              <button className="btn btn-primary btn-sm" onClick={() => setTaskModal("new")}>
                <Plus size={14} /> New Task
              </button>
              <button className="btn btn-danger btn-sm" onClick={deleteProject}>
                <Trash2 size={14} />
              </button>
            </>
          )}
          {!isAdmin && (
            <button className="btn btn-primary btn-sm" onClick={() => setTaskModal("new")}>
              <Plus size={14} /> New Task
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2" style={{ marginBottom: 20 }}>
        {["board", "members"].map((tab) => (
          <button
            key={tab}
            className={`btn ${activeTab === tab ? "btn-primary" : "btn-secondary"} btn-sm`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === "board" ? <><CheckSquare size={13} /> Board</> : <><Users size={13} /> Members ({project.members.length})</>}
          </button>
        ))}
      </div>

      {/* Board View */}
      {activeTab === "board" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, minHeight: 400 }}>
          {STATUS_COLS.map((status) => (
            <div key={status} style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", padding: 16 }}>
              <div className="flex justify-between items-center" style={{ marginBottom: 12 }}>
                <span className={`badge badge-${status.toLowerCase()}`}>{STATUS_LABELS[status]}</span>
                <span className="text-xs text-muted">{tasksByStatus[status].length}</span>
              </div>
              {tasksByStatus[status].map((task) => (
                <div
                  key={task.id}
                  className={`task-card priority-${task.priority.toLowerCase()}`}
                  onClick={() => setTaskModal(task)}
                >
                  <div className="task-title">{task.title}</div>
                  {task.description && (
                    <div className="text-xs text-muted" style={{ marginBottom: 8, lineHeight: 1.4 }}>
                      {task.description.slice(0, 80)}{task.description.length > 80 ? "…" : ""}
                    </div>
                  )}
                  <div className="task-meta">
                    <span className={`badge badge-${task.priority.toLowerCase()}`}>{task.priority}</span>
                    {task.assignee && (
                      <div className="avatar" style={{ width: 20, height: 20, fontSize: 9 }} title={task.assignee.name}>
                        {task.assignee.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    {task.dueDate && (
                      <span className="text-xs" style={{ color: isPast(new Date(task.dueDate)) && task.status !== "DONE" ? "var(--danger)" : "var(--text-muted)", marginLeft: "auto" }}>
                        {format(new Date(task.dueDate), "MMM d")}
                      </span>
                    )}
                  </div>
                  {isAdmin && (
                    <button
                      className="btn btn-ghost btn-icon btn-sm"
                      style={{ marginTop: 6, color: "var(--danger)", opacity: 0, transition: "opacity 0.15s" }}
                      onMouseEnter={(e) => e.currentTarget.style.opacity = 1}
                      onMouseLeave={(e) => e.currentTarget.style.opacity = 0}
                      onClick={(e) => { e.stopPropagation(); deleteTask(task.id); }}
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Members View */}
      {activeTab === "members" && (
        <div className="card" style={{ maxWidth: 600 }}>
          {project.members.map((m) => (
            <div key={m.id} className="member-item">
              <div className="avatar lg">{m.user.name.slice(0, 2).toUpperCase()}</div>
              <div className="user-info flex-1">
                <div className="user-name">{m.user.name}</div>
                <div className="text-xs text-muted">{m.user.email}</div>
              </div>
              <span className={`badge badge-${m.role.toLowerCase()}`}>{m.role}</span>
              {isAdmin && m.userId !== project.ownerId && m.userId !== user.id && (
                <button className="btn btn-danger btn-icon btn-sm" onClick={() => removeMember(m.userId)}>
                  <X size={12} />
                </button>
              )}
              {m.userId === project.ownerId && <span className="text-xs text-muted">Owner</span>}
            </div>
          ))}
        </div>
      )}

      {/* Task Modal */}
      {taskModal && (
        <TaskModal
          task={taskModal === "new" ? null : taskModal}
          projectId={id}
          members={project.members}
          onClose={() => setTaskModal(null)}
          onSave={handleTaskSaved}
        />
      )}

      {/* Add Member Modal */}
      {addMemberModal && (
        <div className="modal-overlay" onClick={() => setAddMemberModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Member</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setAddMemberModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={addMember}>
              <div className="input-group">
                <label className="input-label">Email Address</label>
                <input className="input" type="email" placeholder="member@example.com" value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required />
              </div>
              <div className="input-group">
                <label className="input-label">Project Role</label>
                <select className="input" value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
              <div className="flex gap-2" style={{ justifyContent: "flex-end", marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setAddMemberModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={addingMember}>
                  {addingMember ? "Adding…" : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

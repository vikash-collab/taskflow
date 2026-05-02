import React, { useState } from "react";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";
import { X } from "lucide-react";

const STATUS_OPTIONS = ["TODO", "IN_PROGRESS", "IN_REVIEW", "DONE"];
const PRIORITY_OPTIONS = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const STATUS_LABELS = { TODO: "To Do", IN_PROGRESS: "In Progress", IN_REVIEW: "In Review", DONE: "Done" };

export default function TaskModal({ task, projectId, members, onClose, onSave }) {
  const isEdit = !!task;
  const [form, setForm] = useState({
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || "TODO",
    priority: task?.priority || "MEDIUM",
    dueDate: task?.dueDate ? task.dueDate.split("T")[0] : "",
    assigneeId: task?.assigneeId || "",
  });
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        projectId,
        dueDate: form.dueDate || null,
        assigneeId: form.assigneeId || null,
      };
      let result;
      if (isEdit) {
        result = await api.put(`/tasks/${task.id}`, payload);
      } else {
        result = await api.post("/tasks", payload);
      }
      toast.success(isEdit ? "Task updated!" : "Task created!");
      onSave(result.task);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <h3 className="modal-title">{isEdit ? "Edit Task" : "New Task"}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><X size={16} /></button>
        </div>
        <form onSubmit={submit}>
          <div className="input-group">
            <label className="input-label">Title *</label>
            <input className="input" name="title" placeholder="Task title" value={form.title} onChange={handle} required />
          </div>
          <div className="input-group">
            <label className="input-label">Description</label>
            <textarea className="input" name="description" placeholder="Details…" value={form.description} onChange={handle} rows={2} />
          </div>
          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">Status</label>
              <select className="input" name="status" value={form.status} onChange={handle}>
                {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
              </select>
            </div>
            <div className="input-group">
              <label className="input-label">Priority</label>
              <select className="input" name="priority" value={form.priority} onChange={handle}>
                {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p.charAt(0) + p.slice(1).toLowerCase()}</option>)}
              </select>
            </div>
          </div>
          <div className="grid-2">
            <div className="input-group">
              <label className="input-label">Due Date</label>
              <input className="input" type="date" name="dueDate" value={form.dueDate} onChange={handle} />
            </div>
            <div className="input-group">
              <label className="input-label">Assignee</label>
              <select className="input" name="assigneeId" value={form.assigneeId} onChange={handle}>
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user.id} value={m.user.id}>{m.user.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex gap-2" style={{ justifyContent: "flex-end", marginTop: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save Changes" : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

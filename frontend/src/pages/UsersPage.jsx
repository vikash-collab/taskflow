import React, { useEffect, useState } from "react";
import { api } from "../utils/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { format } from "date-fns";
import { Search, Shield, User } from "lucide-react";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const { user: me } = useAuth();
  const toast = useToast();

  const load = (q = "") => {
    api.get(`/users${q ? `?search=${q}` : ""}`)
      .then(({ users }) => setUsers(users))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleRole = async (userId, currentRole) => {
    const newRole = currentRole === "ADMIN" ? "MEMBER" : "ADMIN";
    if (!confirm(`Change this user to ${newRole}?`)) return;
    try {
      const { user } = await api.patch(`/users/${userId}/role`, { role: newRole });
      setUsers((prev) => prev.map((u) => (u.id === userId ? user : u)));
      toast.success("Role updated");
    } catch (err) { toast.error(err.message); }
  };

  if (loading) return <div className="loading-page"><div className="spinner" /></div>;

  const filtered = users.filter((u) =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h2 className="page-title">Users</h2>
          <p className="page-subtitle">{users.length} registered users</p>
        </div>
      </div>

      <div className="filter-bar" style={{ marginBottom: 20 }}>
        <div className="search-wrapper">
          <Search className="search-icon" />
          <input
            className="search-input"
            placeholder="Search users…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="flex items-center gap-2">
                      <div className="avatar" style={{ width: 32, height: 32, fontSize: 12 }}>
                        {u.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span style={{ fontWeight: 500 }}>{u.name}</span>
                      {u.id === me.id && <span className="badge badge-member" style={{ fontSize: 10 }}>You</span>}
                    </div>
                  </td>
                  <td className="text-sm text-muted">{u.email}</td>
                  <td><span className={`badge badge-${u.role.toLowerCase()}`}>{u.role}</span></td>
                  <td className="text-xs text-muted">{format(new Date(u.createdAt), "MMM d, yyyy")}</td>
                  <td>
                    {u.id !== me.id && (
                      <button
                        className={`btn btn-sm ${u.role === "ADMIN" ? "btn-secondary" : "btn-primary"}`}
                        onClick={() => toggleRole(u.id, u.role)}
                        style={{ fontSize: 12 }}
                      >
                        {u.role === "ADMIN" ? <><User size={12} /> Make Member</> : <><Shield size={12} /> Make Admin</>}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

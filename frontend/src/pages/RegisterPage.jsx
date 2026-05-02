import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Zap } from "lucide-react";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const handle = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      toast.success("Account created! Welcome to TaskFlow.");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <h1><Zap size={20} style={{ display: "inline", verticalAlign: "middle", marginRight: 6 }} />TaskFlow</h1>
          <p>Create your account</p>
        </div>

        <form onSubmit={submit}>
          <div className="input-group">
            <label className="input-label">Full Name</label>
            <input className="input" type="text" name="name" placeholder="Jane Smith" value={form.name} onChange={handle} required />
          </div>

          <div className="input-group">
            <label className="input-label">Email</label>
            <input className="input" type="email" name="email" placeholder="you@example.com" value={form.email} onChange={handle} required />
          </div>

          <div className="input-group">
            <label className="input-label">Password</label>
            <input className="input" type="password" name="password" placeholder="Min. 6 characters" value={form.password} onChange={handle} required />
          </div>

          <button className="btn btn-primary w-full" style={{ marginTop: 8, justifyContent: "center" }} disabled={loading}>
            {loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Creating account…</> : "Create Account"}
          </button>
        </form>

        <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 12, textAlign: "center" }}>
          First registered user becomes Admin
        </p>

        <div className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </div>
      </div>
    </div>
  );
}

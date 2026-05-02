import React, { createContext, useContext, useState, useEffect } from "react";
import { api } from "../utils/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("taskflow_token");
    if (token) {
      api.get("/auth/me")
        .then(({ user }) => setUser(user))
        .catch(() => localStorage.removeItem("taskflow_token"))
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const { user, token } = await api.post("/auth/login", { email, password });
    localStorage.setItem("taskflow_token", token);
    setUser(user);
    return user;
  };

  const register = async (name, email, password) => {
    const { user, token } = await api.post("/auth/register", { name, email, password });
    localStorage.setItem("taskflow_token", token);
    setUser(user);
    return user;
  };

  const logout = () => {
    localStorage.removeItem("taskflow_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

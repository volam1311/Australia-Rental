import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

const STORAGE_KEY = "cab230_auth_token";
const EMAIL_KEY = "cab230_auth_email";
const API_URL = "http://4.237.58.241:3000";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY) || "");
  const [email, setEmail] = useState(() => localStorage.getItem(EMAIL_KEY) || "");

  const isAuthed = Boolean(token);

  async function login({ email: nextEmail, password }) {
    const res = await fetch(`${API_URL}/user/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: nextEmail, password }),
    });
    if (!res.ok) {
      let message = "";
      try {
        const payload = await res.json();
        message = payload?.message || "";
      } catch {
        // ignore
      }
      if (res.status === 401 || res.status === 403) {
        throw new Error(message || "Invalid email or password");
      }
      throw new Error(message || `HTTP error: ${res.status}`);
    }
    const payload = await res.json();
    const nextToken = payload?.token;
    if (!nextToken) throw new Error("Login did not return a token");
    localStorage.setItem(STORAGE_KEY, nextToken);
    localStorage.setItem("token", nextToken);
    localStorage.setItem(EMAIL_KEY, nextEmail);
    setToken(nextToken);
    setEmail(nextEmail);
  }

  async function register({ email, password }) {
    const res = await fetch(`${API_URL}/user/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      let message = "";
      try {
        const payload = await res.json();
        message = payload?.message || "";
      } catch {
        //ignore
      }
      throw new Error(message || `HTTP error: ${res.status}`);
    }
    await res.json().catch(() => null);
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("token");
    localStorage.removeItem(EMAIL_KEY);
    setToken("");
    setEmail("");
  }

  const value = useMemo(
    () => ({ token, email, isAuthed, login, register, logout }),
    [token, email, isAuthed]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

//eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}


import { createContext, useContext, useMemo, useState } from "react";
import { apiFetch } from "../utils/apiFetch";

const AuthContext = createContext(null);

const STORAGE_KEY = "cab230_auth_token";
const EMAIL_KEY = "cab230_auth_email";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEY) || "");
  const [email, setEmail] = useState(() => localStorage.getItem(EMAIL_KEY) || "");

  const isAuthed = Boolean(token);

  async function login({ email: nextEmail, password }) {
    let payload;
    try {
      payload = await apiFetch("/user/login", {
        method: "POST",
        body: { email: nextEmail, password },
      });
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        throw new Error(err.payload?.message || "Invalid email or password");
      }
      throw err;
    }
    const nextToken = payload?.token;
    if (!nextToken) throw new Error("Login did not return a token");
    localStorage.setItem(STORAGE_KEY, nextToken);
    localStorage.setItem(EMAIL_KEY, nextEmail);
    setToken(nextToken);
    setEmail(nextEmail);
  }

  async function register({ email, password }) {
    await apiFetch("/user/register", {
      method: "POST",
      body: { email, password },
    });
  }

  function logout() {
    localStorage.removeItem(STORAGE_KEY);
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


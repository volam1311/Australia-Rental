import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthForm from "../components/auth/AuthForm";
import { Link } from "react-router-dom";

const API_URL = "http://4.237.58.241:3000";
const STORAGE_KEY = "cab230_auth_token";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState({ loading: false, error: "" });

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ loading: true, error: "" });
    try {
      const res = await fetch(`${API_URL}/user/login`, {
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
          // ignore
        }
        if (res.status === 401 || res.status === 403) {
          throw new Error(message || "Invalid email or password");
        }
        throw new Error(message || `HTTP error: ${res.status}`);
      }
      const data = await res.json();
      if (!data?.token) throw new Error("Login did not return a token");

      // mentor-style simple key + keep your existing key
      localStorage.setItem("token", data.token);
      localStorage.setItem(STORAGE_KEY, data.token);

      // simplest way to make RequireAuth see the new token immediately
      navigate(from, { replace: true });
      window.location.reload();
    } catch (err) {
      setStatus({ loading: false, error: err?.message || "Login failed" });
      return;
    }
    setStatus({ loading: false, error: "" });
  }

  return (
    <>
      <AuthForm
        title="Login"
        subtitle={
          <>
            Don&apos;t have an account?{" "}
            <Link className="text-blue-600 hover:underline" to="/register">
              Sign up
            </Link>
            .
          </>
        }
        linkTo="/register"
        linkText="Sign up"
        linkPrefix=""
        email={email}
        password={password}
        onEmailChange={setEmail}
        onPasswordChange={setPassword}
        onSubmit={onSubmit}
        submitLabel="Login"
        loadingLabel="Logging in..."
        loading={status.loading}
        error={status.error}
        passwordAutoComplete="current-password"
      />
    </>
  );
}

export default Login;
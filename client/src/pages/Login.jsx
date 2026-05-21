import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AuthForm from "../components/auth/AuthForm";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState({ loading: false, error: "" });
  const REGISTER_SUCCESS_KEY = "cab230_register_success_message";
  const registerSuccessMessage = useMemo(() => {
    const qs = new URLSearchParams(location.search || "");
    const viaQueryParam = qs.get("registered") === "1";
    const stateMessage =
      typeof location.state?.message === "string" ? location.state.message.trim() : "";
    if (stateMessage) return stateMessage;
    if (viaQueryParam) {
      return "Registration successful. You can log in with your email and password.";
    }
    try {
      const stored = sessionStorage.getItem(REGISTER_SUCCESS_KEY);
      return typeof stored === "string" ? stored.trim() : "";
    } catch {
      return "";
    }
  }, [location.search, location.state]);

  useEffect(() => {
    if (registerSuccessMessage) {
      try {
        sessionStorage.removeItem(REGISTER_SUCCESS_KEY);
      } catch {
        // ignore
      }
      const qs = new URLSearchParams(location.search || "");
      if (qs.get("registered") === "1") {
        qs.delete("registered");
      }
      const nextState = { ...location.state };
      delete nextState.message;
      const keys = Object.keys(nextState);
      navigate(location.pathname, {
        replace: true,
        state: keys.length ? nextState : {},
        search: qs.toString() ? `?${qs.toString()}` : "",
      });
    }
  }, [
    location.pathname,
    location.search,
    location.state,
    navigate,
    registerSuccessMessage,
  ]);

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ loading: true, error: "" });
    try {
      await login({ email, password });
      navigate(from, { replace: true });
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
        successMessage={registerSuccessMessage}
      />
    </>
  );
}

export default Login;
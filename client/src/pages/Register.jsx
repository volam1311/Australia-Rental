import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import AuthForm from "../components/auth/AuthForm";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState({ loading: false, error: "", ok: false });

  async function onSubmit(e) {
    e.preventDefault();
    setStatus({ loading: true, error: "", ok: false });
    try {
      await register({ email, password });
      setStatus({ loading: false, error: "", ok: true });
      navigate("/login");
    } catch (err) {
      setStatus({
        loading: false,
        error: err?.message || "Registration failed",
        ok: false,
      });
    }
  }

  return (
    <AuthForm
      title="Register"
      subtitle={
        <>
          Already have an account?{" "}
          <Link className="text-blue-600 hover:underline" to="/login">
            Login
          </Link>
          .
        </>
      }
      linkTo="/login"
      linkText="Login"
      linkPrefix=""
      email={email}
      password={password}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onSubmit={onSubmit}
      submitLabel="Create account"
      loadingLabel="Creating account..."
      loading={status.loading}
      error={status.error}
      passwordAutoComplete="new-password"
    />
  );
}

export default Register;
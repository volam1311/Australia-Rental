import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import AuthForm from "../components/auth/AuthForm";
import { PASSWORD_REQUIREMENTS_HINT, validatePassword } from "../utils/authValidation";

function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const REGISTER_SUCCESS_KEY = "cab230_register_success_message";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [status, setStatus] = useState({ loading: false, error: "" });

  async function onSubmit(e) {
    e.preventDefault();
    const pwdCheck = validatePassword(password);
    if (!pwdCheck.ok) {
      setStatus({ loading: false, error: pwdCheck.message });
      return;
    }
    if (password !== confirmPassword) {
      setStatus({
        loading: false,
        error: "Passwords do not match.",
      });
      return;
    }
    setStatus({ loading: true, error: "" });
    try {
      await register({ email, password });
      setStatus({ loading: false, error: "" });
      const message =
        "Registration successful. You can log in with your email and password.";
      try {
        sessionStorage.setItem(REGISTER_SUCCESS_KEY, message);
      } catch {
        // ignore storage errors (private mode etc.)
      }
      navigate("/login?registered=1", {
        replace: true,
        state: {
          message,
        },
      });
    } catch (err) {
      setStatus({
        loading: false,
        error: err?.message || "Registration failed",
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
      confirmPassword={confirmPassword}
      onConfirmPasswordChange={setConfirmPassword}
      onSubmit={onSubmit}
      submitLabel="Create account"
      loadingLabel="Creating account..."
      loading={status.loading}
      error={status.error}
      passwordAutoComplete="new-password"
      passwordHint={PASSWORD_REQUIREMENTS_HINT}
      passwordMinLength={8}
    />
  );
}

export default Register;
export const PASSWORD_REQUIREMENTS_HINT =
  "Use at least 8 characters, including at least one letter and one number.";
export function validatePassword(password) {
  if (typeof password !== "string") {
    return { ok: false, message: "Password is required." };
  }
  if (password.length < 8) {
    return { ok: false, message: "Password must be at least 8 characters." };
  }
  if (!/[A-Za-z]/.test(password)) {
    return { ok: false, message: "Password must include at least one letter." };
  }
  if (!/[0-9]/.test(password)) {
    return { ok: false, message: "Password must include at least one number." };
  }
  return { ok: true };
}

// Password strength rules, kept in sync with client/src/utils/authValidation.js.
// Returns { ok: true } or { ok: false, message }.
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

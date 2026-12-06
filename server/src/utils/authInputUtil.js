// Type and format checks for auth request bodies (register, login, debugLogin).
// Like validationUtil.js, each helper writes the 400 response itself and returns
// false; callers check for false and return.

const MAX_EMAIL_LENGTH = 254;
// Deliberately simple: something@something.tld, no whitespace, a single "@".
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireStringCredentials(res, email, password) {
  if (typeof email !== "string" || typeof password !== "string") {
    res.status(400).json({
      error: true,
      message: "Email and password must be strings.",
    });
    return false;
  }
  return true;
}

export function isPlausibleEmail(email) {
  return (
    typeof email === "string" &&
    email.length <= MAX_EMAIL_LENGTH &&
    EMAIL_PATTERN.test(email)
  );
}

export function requirePlausibleEmail(res, email) {
  if (!isPlausibleEmail(email)) {
    res.status(400).json({
      error: true,
      message: "Invalid email address.",
    });
    return false;
  }
  return true;
}

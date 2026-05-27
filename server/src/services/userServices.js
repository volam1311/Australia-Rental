import db from "../config/database.js";
import argon2 from "argon2";
import { signToken } from "../middleware/authMiddleware.js";

// Format the date of birth
function formatDob(value) {
  if (typeof value === "string") {
    return value.slice(0, 10);
  }
  if (value instanceof Date) {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
  return value;
}

// Format the profile
export function formatProfile(user, includePrivate) {
  const profile = {
    email: user.email,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
  };

  if (includePrivate) {
    profile.dob = user.dob ? formatDob(user.dob) : null;
    profile.address = user.address ?? null;
  }

  return profile;
}

// Find a user by email
export async function findUserByEmail(email) {
  return db("users").where("email", email).first();
}

// Register a user, hash the password with argon2 before storing
export async function registerUser(email, password) {
  const hashedPassword = await argon2.hash(password);
  await db("users").insert({ email, password: hashedPassword });
}

// When a user logs in, we sign a token and return it
export async function loginUser(email, password, expiresInSeconds) {
  const user = await findUserByEmail(email);
  if (!user) {
    return null;
  }

  try {
    if (!(await argon2.verify(user.password, password))) {
      return null;
    }
  } catch {
    return null;
  }

  const token = signToken(email, expiresInSeconds);
  return {
    token,
    tokenType: "Bearer",
    expiresIn: expiresInSeconds,
  };
}

export async function updateProfile(email, profile) {
  await db("users").where("email", email).update(profile);
  const updated = await findUserByEmail(email);
  return formatProfile(updated, true);
}

import db from "../config/database.js";
import bcrypt from "bcrypt"
import {signToken} from "../middleware/authMiddleware.js";

// format the date of birth
function formatDob(value)
{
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
  
  // Register a user, hash the password with bcrypt before storing
  export async function registerUser(email, password) {
    const hashedPassword = await bcrypt.hash(password, 10);
    await db("users").insert({ email, password: hashedPassword });
  }
  
  // User login with signed
  export async function loginUser(email, password, expiresInSeconds) {
    const user = await findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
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
  
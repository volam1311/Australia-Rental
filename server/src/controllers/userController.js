import * as userService from "../services/userServices.js";
import {isValidDateString,isPastDate} from "../utils/validationUtil.js";
import { validatePassword } from "../utils/passwordUtil.js";
import { requireStringCredentials, requirePlausibleEmail } from "../utils/authInputUtil.js";

// Register a new user
export async function register(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({
      error: true,
      message:
        "Request body incomplete, both email and password are required",
    });
  }
  if (!requireStringCredentials(res, email, password)) return;
  if (!requirePlausibleEmail(res, email)) return;

  const passwordCheck = validatePassword(password);
  if (!passwordCheck.ok) {
    return res.status(400).json({
      error: true,
      message: passwordCheck.message,
    });
  }

  const existing = await userService.findUserByEmail(email);
  if (existing) {
    return res.status(409).json({
      error: true,
      message: "User already exists",
    });
  }

  await userService.registerUser(email, password);
  res.status(201).json({ message: "User created" });
}

// User login with signed token
export async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({
      error: true,
      message:
        "Request body incomplete, both email and password are required",
    });
  }
  if (!requireStringCredentials(res, email, password)) return;

  const result = await userService.loginUser(email, password, 86400);
  if (!result) {
    return res.status(401).json({
      error: true,
      message: "Incorrect email or password",
    });
  }

  res.json(result);
}

// Debug login for testing
export async function debugLogin(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({
      error: true,
      message:
        "Request body incomplete, both email and password are required",
    });
  }
  if (!requireStringCredentials(res, email, password)) return;

  const result = await userService.loginUser(email, password, 1);
  if (!result) {
    return res.status(401).json({
      error: true,
      message: "Incorrect email or password",
    });
  }

  res.json(result);
}

// Get a user's profile
export async function getProfile(req, res) {
  const user = await userService.findUserByEmail(req.params.email);
  if (!user) {
    return res.status(404).json({
      error: true,
      message: "User not found",
    });
  }

  const includePrivate = req.user && req.user.email === user.email;
  res.json(userService.formatProfile(user, includePrivate));
}

export async function updateProfile(req, res) {
  const user = await userService.findUserByEmail(req.params.email);
  if (!user) {
    return res.status(404).json({
      error: true,
      message: "User not found",
    });
  }

  if (req.user.email !== user.email) {
    return res.status(403).json({
      error: true,
      message: "Forbidden",
    });
  }

  const { firstName, lastName, dob, address } = req.body || {};
  if (
    firstName === undefined ||
    lastName === undefined ||
    dob === undefined ||
    address === undefined
  ) {
    return res.status(400).json({
      error: true,
      message:
        "Request body incomplete: firstName, lastName, dob and address are required.",
    });
  }

  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof address !== "string"
  ) {
    return res.status(400).json({
      error: true,
      message:
        "Request body invalid: firstName, lastName and address must be strings only.",
    });
  }

  if (!isValidDateString(dob)) {
    return res.status(400).json({
      error: true,
      message: "Invalid input: dob must be a real date in format YYYY-MM-DD.",
    });
  }

  if (!isPastDate(dob)) {
    return res.status(400).json({
      error: true,
      message: "Invalid input: dob must be a date in the past.",
    });
  }

  const profile = await userService.updateProfile(user.email, {
    firstName,
    lastName,
    dob,
    address,
  });

  res.json(profile);
}

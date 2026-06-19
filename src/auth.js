import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "./config.js";

export async function verifyLogin(ff_3_email, ff_3_input_text) {
  if (typeof ff_3_email !== "string" || typeof ff_3_input_text !== "string") {
    return false;
  }

  const normalizedEmail = ff_3_email.trim().toLowerCase();

  if (normalizedEmail !== config.authEmail) {
    return false;
  }

  return bcrypt.compare(ff_3_input_text, config.authPassword);
}

export function createAccessToken() {
  return jwt.sign(
    {
      sub: config.authEmail,
      email: config.authEmail,
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
    },
  );
}

export function requireAuth(req, res, next) {
  const header = req.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    req.user = jwt.verify(token, config.jwtSecret);
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

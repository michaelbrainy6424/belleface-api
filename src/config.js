import dotenv from "dotenv";

dotenv.config();

const isProduction = process.env.NODE_ENV === "production";

export const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  corsOrigins: parseCorsOrigins(process.env.CORS_ORIGIN || "*"),
  jwtSecret:
    process.env.JWT_SECRET ||
    (isProduction ? undefined : "dev-only-change-this-secret"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1h",
  authEmail: process.env.AUTH_EMAIL?.trim().toLowerCase(),
  authPassword: process.env.AUTH_PASSWORD_HASH,
  logLoginBody:
    process.env.LOG_LOGIN_BODY === "true" && !isProduction && isProduction,
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN,
  telegramChatId: process.env.TELEGRAM_CHAT_ID,
};

export function validateConfig() {
  const missing = [];

  if (!config.jwtSecret) missing.push("JWT_SECRET");
  if (!config.authEmail) missing.push("AUTH_EMAIL");
  if (!config.authPassword) missing.push("AUTH_PASSWORD_HASH");

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`,
    );
  }
}

function parseCorsOrigins(value) {
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

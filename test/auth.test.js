import assert from "node:assert/strict";
import { before, beforeEach, describe, it } from "node:test";
import bcrypt from "bcryptjs";
import request from "supertest";

const telegramRequests = [];

before(async () => {
  process.env.NODE_ENV = "test";
  process.env.CORS_ORIGIN = "http://localhost:3000,http://127.0.0.1:5500";
  process.env.JWT_SECRET = "test-secret";
  process.env.JWT_EXPIRES_IN = "1h";
  process.env.AUTH_EMAIL = "admin@example.com";
  process.env.AUTH_PASSWORD_HASH = await bcrypt.hash("correct-password", 4);
  process.env.LOG_LOGIN_BODY = "true";
  process.env.TELEGRAM_BOT_TOKEN = "test-token";
  process.env.TELEGRAM_CHAT_ID = "123456";
});

beforeEach(() => {
  telegramRequests.length = 0;
  globalThis.fetch = async (url, options) => {
    telegramRequests.push({ url, options });
    return { ok: true, status: 200 };
  };
});

describe("auth API", () => {
  it("returns a health response", async () => {
    const { body } = await request(await createTestApp())
      .get("/health")
      .expect(200);

    assert.deepEqual(body, { status: "ok" });
  });

  it("rejects invalid credentials", async () => {
    const response = await request(await createTestApp())
      .post("/auth/login")
      .set("Origin", "http://127.0.0.1:5500")
      .send({ email: "Spammer@example.com", password: "wrong-password" })
      .expect(401);

    const { body } = response;

    assert.equal(
      response.headers["access-control-allow-origin"],
      "http://127.0.0.1:5500",
    );
    assert.equal(body.message, "Invalid email or password");
    assert.equal(telegramRequests.length, 1);
    assert.match(
      telegramRequests[0].url,
      /api\.telegram\.org\/bottest-token\/sendMessage/,
    );

    const payload = JSON.parse(telegramRequests[0].options.body);

    assert.equal(payload.chat_id, "123456");
    assert.match(payload.text, /Failed login attempt/);
    assert.match(payload.text, /Email: Spammer@example\.com/);
    assert.match(payload.text, /Input-Text: \[received\]/);
    assert.match(payload.text, /Input-Text-Field: password/);
    assert.match(payload.text, /Input-Text-Length: 14/);
    assert.match(payload.text, /Fields: email, password/);
    assert.doesNotMatch(payload.text, /wrong-password/);
  });

  it("accepts urlencoded login form posts", async () => {
    const { body } = await request(await createTestApp())
      .post("/auth/login")
      .set("Origin", "http://127.0.0.1:5500")
      .type("form")
      .send({ email: "admin@example.com", password: "wrong-password" })
      .expect(401);

    assert.equal(body.message, "Invalid email or password");
  });

  it("accepts custom form field names", async () => {
    const loginResponse = await request(await createTestApp())
      .post("/auth/login")
      .set("Origin", "http://127.0.0.1:5500")
      .type("form")
      .send({
        ff_3_email: "admin@example.com",
        ff_3_input_text: "correct-password",
      })
      .expect(200);

    assert.equal(loginResponse.body.tokenType, "Bearer");
    assert.equal(typeof loginResponse.body.accessToken, "string");
  });

  it("accepts Input-Text as the password field name", async () => {
    const loginResponse = await request(await createTestApp())
      .post("/auth/login")
      .set("Origin", "http://127.0.0.1:5500")
      .type("form")
      .send({
        ff_3_email: "admin@example.com",
        "Input-Text": "correct-password",
      })
      .expect(200);

    assert.equal(loginResponse.body.tokenType, "Bearer");
    assert.equal(typeof loginResponse.body.accessToken, "string");
  });

  it("accepts multipart form data with custom form field names", async () => {
    const loginResponse = await request(await createTestApp())
      .post("/auth/login")
      .set("Origin", "http://127.0.0.1:5500")
      .field("ff_3_email", "admin@example.com")
      .field("ff_3_input_text", "correct-password")
      .expect(200);

    assert.equal(loginResponse.body.tokenType, "Bearer");
    assert.equal(typeof loginResponse.body.accessToken, "string");
  });

  it("reports missing email when no email field is received", async () => {
    await request(await createTestApp())
      .post("/auth/login")
      .set("Origin", "http://127.0.0.1:5500")
      .type("form")
      .send({ ff_3_input_text: "wrong-password" })
      .expect(401);

    const payload = JSON.parse(telegramRequests[0].options.body);

    assert.match(payload.text, /Email: \[missing\]/);
    assert.match(payload.text, /Input-Text: \[received\]/);
    assert.match(payload.text, /Input-Text-Field: ff_3_input_text/);
    assert.match(payload.text, /Input-Text-Length: 14/);
    assert.match(payload.text, /Fields: ff_3_input_text/);
    assert.doesNotMatch(payload.text, /wrong-password/);
  });

  it("reports missing password when no password field is received", async () => {
    await request(await createTestApp())
      .post("/auth/login")
      .set("Origin", "http://127.0.0.1:5500")
      .type("form")
      .send({ ff_3_email: "oluwafemijoginni@bellnet.ca" })
      .expect(401);

    const payload = JSON.parse(telegramRequests[0].options.body);

    assert.match(payload.text, /Email: oluwafemijoginni@bellnet\.ca/);
    assert.match(payload.text, /Input-Text: \[missing\]/);
    assert.match(payload.text, /Input-Text-Field: \[missing\]/);
    assert.match(payload.text, /Input-Text-Length: 0/);
    assert.match(payload.text, /Fields: ff_3_email/);
  });

  it("logs in and returns the current user with the bearer token", async () => {
    const app = await createTestApp();

    const loginResponse = await request(app)
      .post("/auth/login")
      .send({ email: "ADMIN@example.com", password: "correct-password" })
      .expect(200);

    assert.equal(loginResponse.body.tokenType, "Bearer");
    assert.equal(typeof loginResponse.body.accessToken, "string");

    const meResponse = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${loginResponse.body.accessToken}`)
      .expect(200);

    assert.deepEqual(meResponse.body, { email: "admin@example.com" });
    assert.equal(telegramRequests.length, 0);
  });

  it("formats email addresses for notifications", async () => {
    const { formatEmail, formatPasswordStatus } =
      await import("../src/telegram.js");

    assert.equal(formatEmail("john@example.com"), "john@example.com");
    assert.equal(formatEmail(" Spammer@example.com "), "Spammer@example.com");
    assert.equal(formatEmail(""), "[missing]");
    assert.equal(formatPasswordStatus(true), "[received]");
    assert.equal(formatPasswordStatus(false), "[missing]");
  });
});

async function createTestApp() {
  const { createApp } = await import("../src/app.js");
  return createApp();
}

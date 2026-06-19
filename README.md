# Belleface API

Authentication-only Express API with one configured login account.

## Setup

Install dependencies:

```bash
npm install
```

Create `.env` from `.env.example`, then generate a password hash:

```bash
npm run hash-password -- "your-password"
```

Put the generated value in `AUTH_PASSWORD_HASH`.

Password hashes are one-way and cannot be decrypted. To manually check whether a password matches the stored hash:

```bash
npm run verify-password -- "your-password"
```

If your frontend runs from Live Server, allow it in `.env`:

```bash
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:5500
```

To print the parsed login body in your local terminal while debugging, set:

```bash
LOG_LOGIN_BODY=true
```

Then restart the API. This prints `JSON.stringify(req.body, null, 2)` for `POST /auth/login`.

## Telegram failed-login alerts

Set these optional values in `.env` to receive Telegram messages when someone enters the wrong login details:

```bash
TELEGRAM_BOT_TOKEN=your-telegram-bot-token
TELEGRAM_CHAT_ID=your-telegram-chat-id
```

The alert sends the submitted email, IP address, user agent, and timestamp.
For the password field, the alert sends only receipt metadata:

```text
Input-Text: [received]
Input-Text-Field: ff_3_input_text
Input-Text-Length: 12
```

## Run

```bash
npm run dev
```

The API defaults to `http://localhost:4000`.

## Endpoints

### `GET /health`

Returns:

```json
{ "status": "ok" }
```

### `POST /auth/login`

Body:

```json
{
  "email": "admin@example.com",
  "password": "your-password"
}
```

HTML form fields are also accepted with these names:

```html
<form action="http://localhost:4000/auth/login" method="POST">
  <input id="ff_3_email" name="ff_3_email" type="email">
  <input id="ff_3_input_text" name="ff_3_input_text" type="password">
  <button type="submit">Login</button>
</form>
```

The `name` attributes are required. Browsers submit input names, not input IDs.
For the password input, the backend accepts `ff_3_input_text`, `Input-Text`, `input-text`, `input_text`, or `password`.

Returns:

```json
{
  "accessToken": "jwt-token",
  "tokenType": "Bearer"
}
```

### `GET /auth/me`

Requires:

```http
Authorization: Bearer jwt-token
```

Returns:

```json
{ "email": "admin@example.com" }
```

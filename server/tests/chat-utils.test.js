const test = require("node:test");
const assert = require("node:assert/strict");
const {
  createRateLimiter,
  isOriginAllowed,
  parseAllowedOrigins,
  validateUsername,
} = require("../lib/chat-utils");

test("parseAllowedOrigins includes localhost in development and trims duplicates", () => {
  const origins = parseAllowedOrigins(
    "development",
    "https://app.example.com",
    " https://api.example.com , https://app.example.com "
  );

  assert.deepEqual(origins, [
    "http://localhost:5173",
    "https://app.example.com",
    "https://api.example.com",
  ]);
});

test("isOriginAllowed blocks unknown origins in production", () => {
  assert.equal(isOriginAllowed("https://app.example.com", ["https://app.example.com"], "production"), true);
  assert.equal(isOriginAllowed("https://evil.example.com", ["https://app.example.com"], "production"), false);
});

test("validateUsername rejects reserved names and duplicates case-insensitively", () => {
  const users = {
    a1: { id: "a1", username: "Alice" },
  };

  assert.deepEqual(validateUsername("system", users), {
    ok: false,
    message: "That username is reserved.",
  });

  assert.deepEqual(validateUsername("alice", users), {
    ok: false,
    message: "That username is already in use.",
  });
});

test("validateUsername accepts supported usernames", () => {
  assert.deepEqual(validateUsername("Alice_01", {}), {
    ok: true,
    username: "Alice_01",
  });
});

test("rate limiter blocks requests after the configured limit and can clear state", async () => {
  const limiter = createRateLimiter(1000, 2);

  assert.equal(limiter.allow("socket-1"), true);
  assert.equal(limiter.allow("socket-1"), true);
  assert.equal(limiter.allow("socket-1"), false);

  limiter.clear("socket-1");
  assert.equal(limiter.allow("socket-1"), true);
});

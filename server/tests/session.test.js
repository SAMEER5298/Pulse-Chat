const test = require("node:test");
const assert = require("node:assert/strict");
const { createSessionToken, verifySessionToken } = require("../lib/session");

test("session tokens round-trip a username", () => {
  const token = createSessionToken({
    username: "Alice",
    secret: "test-secret",
    ttlMs: 1000,
    now: 100,
  });

  const verified = verifySessionToken({
    token,
    secret: "test-secret",
    now: 500,
  });

  assert.equal(verified.ok, true);
  assert.equal(verified.username, "Alice");
});

test("session tokens fail verification with the wrong secret", () => {
  const token = createSessionToken({
    username: "Alice",
    secret: "secret-a",
  });

  const verified = verifySessionToken({
    token,
    secret: "secret-b",
  });

  assert.deepEqual(verified, {
    ok: false,
    message: "Invalid session token signature.",
  });
});

test("session tokens expire correctly", () => {
  const token = createSessionToken({
    username: "Alice",
    secret: "test-secret",
    ttlMs: 1000,
    now: 100,
  });

  const verified = verifySessionToken({
    token,
    secret: "test-secret",
    now: 1200,
  });

  assert.deepEqual(verified, {
    ok: false,
    message: "Session token has expired.",
  });
});

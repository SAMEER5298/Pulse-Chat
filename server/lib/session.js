const crypto = require("crypto");

const DEFAULT_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

const base64UrlEncode = (value) =>
  Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");

const base64UrlDecode = (value) => {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padding = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  return Buffer.from(`${normalized}${padding}`, "base64").toString("utf8");
};

const sign = (payload, secret) =>
  crypto.createHmac("sha256", secret).update(payload).digest("base64url");

const createSessionToken = ({
  username,
  secret,
  ttlMs = DEFAULT_SESSION_TTL_MS,
  now = Date.now(),
}) => {
  const payload = {
    username,
    exp: now + ttlMs,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encodedPayload, secret);
  return `${encodedPayload}.${signature}`;
};

const verifySessionToken = ({
  token,
  secret,
  now = Date.now(),
}) => {
  if (!token || typeof token !== "string" || !token.includes(".")) {
    return { ok: false, message: "Missing or invalid session token." };
  }

  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) {
    return { ok: false, message: "Missing or invalid session token." };
  }

  const expectedSignature = sign(encodedPayload, secret);
  const actualSignature = Buffer.from(signature);
  const expectedSignatureBuffer = Buffer.from(expectedSignature);

  if (
    actualSignature.length !== expectedSignatureBuffer.length ||
    !crypto.timingSafeEqual(actualSignature, expectedSignatureBuffer)
  ) {
    return { ok: false, message: "Invalid session token signature." };
  }

  try {
    const payload = JSON.parse(base64UrlDecode(encodedPayload));

    if (!payload.username || typeof payload.username !== "string" || !payload.exp) {
      return { ok: false, message: "Invalid session token payload." };
    }

    if (payload.exp <= now) {
      return { ok: false, message: "Session token has expired." };
    }

    return {
      ok: true,
      username: payload.username,
      exp: payload.exp,
    };
  } catch (_error) {
    return { ok: false, message: "Invalid session token payload." };
  }
};

module.exports = {
  DEFAULT_SESSION_TTL_MS,
  createSessionToken,
  verifySessionToken,
};

const RESERVED_USERNAMES = new Set(["system"]);

const parseAllowedOrigins = (nodeEnv, clientUrl, clientUrls) =>
  Array.from(
    new Set(
      [
        ...(nodeEnv === "development" ? ["http://localhost:5173"] : []),
        clientUrl,
        clientUrls,
      ]
        .filter(Boolean)
        .flatMap((value) => value.split(","))
        .map((origin) => origin.trim())
        .filter(Boolean)
    )
  );

const isOriginAllowed = (origin, allowedOrigins, nodeEnv) => {
  if (!origin) {
    return true;
  }

  if (!allowedOrigins.length) {
    return nodeEnv !== "production";
  }

  return allowedOrigins.includes(origin);
};

const validateUsername = (username, users, exceptSocketId = null) => {
  const trimmedUsername = typeof username === "string" ? username.trim() : "";

  if (trimmedUsername.length < 2 || trimmedUsername.length > 20) {
    return { ok: false, message: "Username must be 2-20 characters." };
  }

  if (!/^[a-zA-Z0-9_ -]+$/.test(trimmedUsername)) {
    return {
      ok: false,
      message: "Username can only contain letters, numbers, spaces, hyphens, and underscores.",
    };
  }

  if (RESERVED_USERNAMES.has(trimmedUsername.toLowerCase())) {
    return { ok: false, message: "That username is reserved." };
  }

  const isTaken = Object.entries(users).some(
    ([socketId, user]) => socketId !== exceptSocketId && user.username.toLowerCase() === trimmedUsername.toLowerCase()
  );

  if (isTaken) {
    return { ok: false, message: "That username is already in use." };
  }

  return { ok: true, username: trimmedUsername };
};

const createRateLimiter = (windowMs, maxCount) => {
  const buckets = new Map();

  return {
    allow(key) {
      const now = Date.now();
      const timestamps = buckets.get(key) || [];
      const recent = timestamps.filter((timestamp) => now - timestamp < windowMs);

      if (recent.length >= maxCount) {
        buckets.set(key, recent);
        return false;
      }

      recent.push(now);
      buckets.set(key, recent);
      return true;
    },
    clear(key) {
      buckets.delete(key);
    },
  };
};

module.exports = {
  createRateLimiter,
  isOriginAllowed,
  parseAllowedOrigins,
  validateUsername,
};

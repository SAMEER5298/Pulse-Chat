const fs = require("fs");
const path = require("path");
const { parseAllowedOrigins } = require("./chat-utils");
const { DEFAULT_SESSION_TTL_MS } = require("./session");

const parsePositiveInteger = (value, fallback, name) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }

  return parsed;
};

const buildConfig = (env = process.env, options = {}) => {
  const rootDir = path.join(__dirname, "..");
  const clientDistPath = path.join(rootDir, "..", "client", "dist");
  const pathExists = options.pathExists || fs.existsSync;
  const nodeEnv = env.NODE_ENV || "development";
  const port = parsePositiveInteger(env.PORT, 4000, "PORT");
  const messageHistoryLimit = parsePositiveInteger(
    env.MESSAGE_HISTORY_LIMIT,
    50,
    "MESSAGE_HISTORY_LIMIT"
  );
  const messageRateLimitWindowMs = parsePositiveInteger(
    env.MESSAGE_RATE_LIMIT_WINDOW_MS,
    10000,
    "MESSAGE_RATE_LIMIT_WINDOW_MS"
  );
  const messageRateLimitCount = parsePositiveInteger(
    env.MESSAGE_RATE_LIMIT_COUNT,
    8,
    "MESSAGE_RATE_LIMIT_COUNT"
  );
  const sessionTtlMs = parsePositiveInteger(
    env.SESSION_TTL_MS,
    DEFAULT_SESSION_TTL_MS,
    "SESSION_TTL_MS"
  );
  const dataDir = env.DATA_DIR
    ? path.resolve(rootDir, env.DATA_DIR)
    : path.join(rootDir, "data");
  const messageStorePath = path.join(dataDir, "messages.json");
  const allowedOrigins = parseAllowedOrigins(nodeEnv, env.CLIENT_URL, env.CLIENT_URLS);
  const serveClient = nodeEnv === "production" && pathExists(clientDistPath);

  if (nodeEnv === "production" && !allowedOrigins.length && !serveClient) {
    throw new Error(
      "Production requires CLIENT_URL/CLIENT_URLS or a built client at client/dist."
    );
  }

  if (nodeEnv === "production" && !env.SESSION_SECRET) {
    throw new Error("Production requires SESSION_SECRET.");
  }

  return {
    port,
    nodeEnv,
    messageHistoryLimit,
    messageRateLimitWindowMs,
    messageRateLimitCount,
    sessionTtlMs,
    dataDir,
    messageStorePath,
    clientDistPath,
    serveClient,
    trustProxy: env.TRUST_PROXY === "true",
    allowedOrigins,
    sessionSecret: env.SESSION_SECRET || "development-session-secret",
  };
};

module.exports = {
  buildConfig,
};

const express = require("express");
const http = require("http");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { Server } = require("socket.io");
const { v4: uuid } = require("uuid");
const { buildConfig } = require("./lib/config");
const { createSessionToken, verifySessionToken } = require("./lib/session");
const {
  createRateLimiter,
  isOriginAllowed,
  validateUsername,
} = require("./lib/chat-utils");

const config = buildConfig();
const {
  port: PORT,
  nodeEnv: NODE_ENV,
  messageHistoryLimit: MESSAGE_HISTORY_LIMIT,
  messageRateLimitWindowMs: MESSAGE_RATE_LIMIT_WINDOW_MS,
  messageRateLimitCount: MESSAGE_RATE_LIMIT_COUNT,
  sessionTtlMs: SESSION_TTL_MS,
  dataDir: DATA_DIR,
  messageStorePath: MESSAGE_STORE_PATH,
  clientDistPath: CLIENT_DIST_PATH,
  serveClient: SERVE_CLIENT,
  trustProxy: TRUST_PROXY,
  allowedOrigins,
  sessionSecret: SESSION_SECRET,
} = config;

const app = express();
const server = http.createServer(app);

if (TRUST_PROXY) {
  app.set("trust proxy", true);
}

app.disable("x-powered-by");
app.use((request, _response, next) => {
  request.requestId = uuid();
  request.startedAt = Date.now();
  next();
});

app.use((request, response, next) => {
  response.on("finish", () => {
    console.log(
      JSON.stringify({
        type: "http_request",
        requestId: request.requestId,
        method: request.method,
        path: request.originalUrl,
        statusCode: response.statusCode,
        durationMs: Date.now() - request.startedAt,
        ip: request.ip,
      })
    );
  });

  next();
});

app.use((request, response, next) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Referrer-Policy", "no-referrer");
  response.setHeader("Cross-Origin-Resource-Policy", "same-site");

  if (request.secure || request.headers["x-forwarded-proto"] === "https") {
    response.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  next();
});

app.use(
  cors({
    origin(origin, callback) {
      if (isOriginAllowed(origin, allowedOrigins, NODE_ENV)) {
        callback(null, true);
        return;
      }

      callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "16kb" }));

const io = new Server(server, {
  cors: {
    origin(origin, callback) {
      if (isOriginAllowed(origin, allowedOrigins, NODE_ENV)) {
        callback(null, true);
        return;
      }

      callback(new Error("CORS origin not allowed"));
    },
    credentials: true,
  },
});

const users = {};
const messageRateLimiter = createRateLimiter(
  MESSAGE_RATE_LIMIT_WINDOW_MS,
  MESSAGE_RATE_LIMIT_COUNT
);

const ensureDataDir = () => {
  fs.mkdirSync(DATA_DIR, { recursive: true });
};

const trimMessages = (messages) =>
  messages.length > MESSAGE_HISTORY_LIMIT
    ? messages.slice(-MESSAGE_HISTORY_LIMIT)
    : messages;

const isValidMessage = (message) =>
  Boolean(
    message &&
      typeof message.id === "string" &&
      typeof message.sender === "string" &&
      typeof message.text === "string" &&
      typeof message.timestamp === "string" &&
      typeof message.type === "string"
  );

const loadMessages = () => {
  try {
    ensureDataDir();

    if (!fs.existsSync(MESSAGE_STORE_PATH)) {
      return [];
    }

    const raw = fs.readFileSync(MESSAGE_STORE_PATH, "utf8");

    if (!raw.trim()) {
      return [];
    }

    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return trimMessages(parsed.filter(isValidMessage));
  } catch (error) {
    console.error("Failed to load messages from disk:", error);
    return [];
  }
};

let messages = loadMessages();

const persistMessages = () => {
  try {
    ensureDataDir();
    fs.writeFileSync(MESSAGE_STORE_PATH, JSON.stringify(messages, null, 2));
  } catch (error) {
    console.error("Failed to persist messages to disk:", error);
  }
};

const buildSystemMessage = (text) => ({
  id: uuid(),
  sender: "system",
  text,
  timestamp: new Date().toISOString(),
  type: "system",
});

const appendMessage = (message) => {
  messages = trimMessages([...messages, message]);
  persistMessages();
};

const broadcastUsers = () => {
  io.emit("user_list", Object.values(users));
};

app.get("/health", (_request, response) => {
  response.json({
    status: "ok",
    env: NODE_ENV,
    users: Object.keys(users).length,
    messages: messages.length,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get("/ready", (_request, response) => {
  let writable = true;

  try {
    ensureDataDir();
    fs.accessSync(DATA_DIR, fs.constants.W_OK);
  } catch (_error) {
    writable = false;
  }

  response.json({
    status: writable ? "ready" : "degraded",
    messageStorePath: MESSAGE_STORE_PATH,
    writable,
    timestamp: new Date().toISOString(),
  });
});

if (SERVE_CLIENT) {
  app.use(express.static(CLIENT_DIST_PATH));

  app.use((request, response, next) => {
    if (request.path.startsWith("/socket.io") || request.path.startsWith("/health") || request.path.startsWith("/ready")) {
      next();
      return;
    }

    response.sendFile(path.join(CLIENT_DIST_PATH, "index.html"));
  });
}

io.on("connection", (socket) => {
  socket.on("join_room", (payload = {}) => {
    const tokenCheck = verifySessionToken({
      token: payload.token,
      secret: SESSION_SECRET,
    });

    if (payload.token && !tokenCheck.ok) {
      socket.emit("join_error", { message: "Your session expired. Please join again." });
      return;
    }

    const requestedUsername = tokenCheck.ok ? tokenCheck.username : payload.username;
    const validation = validateUsername(requestedUsername, users, socket.id);

    if (!validation.ok) {
      socket.emit("join_error", { message: validation.message });
      return;
    }

    const trimmedUsername = validation.username;
    const existingUser = users[socket.id];
    const usernameChanged = existingUser && existingUser.username !== trimmedUsername;

    users[socket.id] = { id: socket.id, username: trimmedUsername };
    socket.data.username = trimmedUsername;
    socket.join("general");
    socket.emit("join_success", {
      username: trimmedUsername,
      token: createSessionToken({
        username: trimmedUsername,
        secret: SESSION_SECRET,
        ttlMs: SESSION_TTL_MS,
      }),
    });

    socket.emit("message_history", messages);
    broadcastUsers();

    if (!existingUser || usernameChanged) {
      const systemMessage = buildSystemMessage(`${trimmedUsername} joined the chat`);
      appendMessage(systemMessage);
      io.to("general").emit("receive_message", systemMessage);
    }
  });

  socket.on("send_message", (payload = {}) => {
    const trimmedText = typeof payload.text === "string" ? payload.text.trim() : "";
    const safeSender = socket.data.username || "";

    if (!trimmedText || trimmedText.length > 500 || !safeSender) {
      return;
    }

    const user = users[socket.id];

    if (!user || user.username !== safeSender) {
      return;
    }

    if (!messageRateLimiter.allow(socket.id)) {
      socket.emit("message_error", {
        message: "You're sending messages too quickly. Please slow down.",
      });
      return;
    }

    const message = {
      id: uuid(),
      sender: safeSender,
      text: trimmedText,
      timestamp: new Date().toISOString(),
      type: "message",
    };

    appendMessage(message);
    io.to("general").emit("receive_message", message);
  });

  socket.on("typing", (payload = {}) => {
    const username = socket.data.username || "";
    const user = users[socket.id];

    if (!user || user.username !== username) {
      return;
    }

    socket.broadcast.to("general").emit("user_typing", {
      username,
      isTyping: Boolean(payload.isTyping),
    });
  });

  socket.on("disconnect", () => {
    const user = users[socket.id];

    if (!user) {
      messageRateLimiter.clear(socket.id);
      return;
    }

    delete users[socket.id];
    messageRateLimiter.clear(socket.id);

    const systemMessage = buildSystemMessage(`${user.username} left the chat`);
    appendMessage(systemMessage);

    io.to("general").emit("receive_message", systemMessage);
    broadcastUsers();
  });
});

const shutdown = (signal) => {
  console.log(`${signal} received. Shutting down gracefully.`);

  io.close(() => {
    server.close((error) => {
      if (error) {
        console.error("Error while closing server:", error);
        process.exit(1);
        return;
      }

      process.exit(0);
    });
  });

  setTimeout(() => {
    console.error("Forced shutdown after timeout.");
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

server.listen(PORT, () => {
  console.log(
    JSON.stringify({
      type: "startup",
      env: NODE_ENV,
      port: PORT,
      serveClient: SERVE_CLIENT,
      allowedOrigins,
      messageStorePath: MESSAGE_STORE_PATH,
    })
  );
});

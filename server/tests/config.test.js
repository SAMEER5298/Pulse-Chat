const test = require("node:test");
const assert = require("node:assert/strict");
const { buildConfig } = require("../lib/config");

test("buildConfig uses sane defaults in development", () => {
  const config = buildConfig({
    NODE_ENV: "development",
  });

  assert.equal(config.port, 4000);
  assert.equal(config.nodeEnv, "development");
  assert.equal(config.allowedOrigins.includes("http://localhost:5173"), true);
});

test("buildConfig rejects invalid numeric env values", () => {
  assert.throws(
    () =>
      buildConfig({
        NODE_ENV: "development",
        PORT: "0",
      }),
    /PORT must be a positive integer/
  );
});

test("buildConfig requires an explicit production origin when no built client exists", () => {
  assert.throws(
    () =>
      buildConfig({
        NODE_ENV: "production",
        DATA_DIR: "./data",
      }, { pathExists: () => false }),
    /Production requires CLIENT_URL\/CLIENT_URLS or a built client/
  );
});

test("buildConfig accepts explicit production origins", () => {
  const config = buildConfig({
    NODE_ENV: "production",
    CLIENT_URL: "https://chat.example.com",
    SESSION_SECRET: "test-secret",
  });

  assert.deepEqual(config.allowedOrigins, ["https://chat.example.com"]);
});

test("buildConfig requires SESSION_SECRET in production", () => {
  assert.throws(
    () =>
      buildConfig(
        {
          NODE_ENV: "production",
          CLIENT_URL: "https://chat.example.com",
        },
        { pathExists: () => false }
      ),
    /Production requires SESSION_SECRET/
  );
});

#!/usr/bin/env node
/**
 * RATVIC preflight — validates the external-service configuration before a deploy.
 *
 *   node scripts/preflight.mjs --env .env             # shape validation, no network
 *   node scripts/preflight.mjs --env .env --connect   # also attempt real connections
 *
 * It never prints a secret: passwords are shown as a length and a masked tail.
 * Exit codes: 0 = ready, 1 = configuration problem, 2 = connection failed.
 */
import fs from "node:fs";
import net from "node:net";
import tls from "node:tls";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);
const args = process.argv.slice(2);
const envPath = args.includes("--env") ? args[args.indexOf("--env") + 1] : ".env";
const connect = args.includes("--connect");

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "postgres", "redis", "db"]);

function loadEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const raw of fs.readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq < 0) continue;
    out[line.slice(0, eq).trim()] = line.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const env = { ...loadEnv(envPath), ...process.env };
const errors = [];
const warnings = [];
const notes = [];

const fail = (m) => errors.push(m);
const warn = (m) => warnings.push(m);
const ok = (m) => notes.push(m);
const mask = (v) => (!v ? "(empty)" : `${v.length} chars …${v.slice(-2)}`);

/* ---------------------------------------------------------------- PostgreSQL */
const dbUrl = env.RATVIC_DB_URL || "";
const isLocalDb = (host) => LOCAL_HOSTS.has(host) || host.endsWith(".local");

if (dbUrl) {
  if (!/^jdbc:postgresql:\/\//.test(dbUrl)) fail("RATVIC_DB_URL must start with jdbc:postgresql:// (Neon gives a libpq URL — prefix it with jdbc:)");
  let parsed;
  try {
    parsed = new URL(dbUrl.replace(/^jdbc:/, ""));
  } catch {
    fail("RATVIC_DB_URL is not a parseable URL");
  }
  if (parsed) {
    const sslmode = parsed.searchParams.get("sslmode");
    const local = isLocalDb(parsed.hostname);
    if (!sslmode) fail("RATVIC_DB_URL has no sslmode parameter (Neon requires sslmode=require)");
    else if (!local && ["disable", "allow"].includes(sslmode)) fail(`sslmode=${sslmode} is not acceptable for a remote database (use require or verify-full)`);
    else if (!local && sslmode === "prefer") warn("sslmode=prefer works but does not prove TLS was used; use require for Neon");
    else ok(`database host ${parsed.hostname} with sslmode=${sslmode}`);
    if (parsed.hostname.includes("-pooler")) ok("pooled Neon endpoint detected — correct for a small per-instance pool");
    if (!local && parsed.port && parsed.port !== "5432") warn(`non-default port ${parsed.port} — confirm it is the TLS port your provider publishes`);
  }
} else {
  const required = ["RATVIC_DB_HOST", "RATVIC_DB_NAME", "RATVIC_DB_USER", "RATVIC_DB_PASSWORD"];
  const missing = required.filter((k) => !env[k]);
  if (missing.length) fail(`either RATVIC_DB_URL or all of ${required.join(", ")} must be set (missing: ${missing.join(", ")})`);
  else if (!isLocalDb(env.RATVIC_DB_HOST) && ["disable", "allow"].includes(env.RATVIC_DB_SSLMODE || "prefer"))
    fail("RATVIC_DB_SSLMODE must be require for a remote host");
  else ok(`discrete database parts for ${env.RATVIC_DB_HOST}, sslmode=${env.RATVIC_DB_SSLMODE || "prefer (default)"}`);
}
if (env.RATVIC_DB_PASSWORD && env.RATVIC_DB_PASSWORD.length < 8) warn("RATVIC_DB_PASSWORD looks short for a managed database");
if (dbUrl && env.RATVIC_DB_PASSWORD) warn("both RATVIC_DB_URL and RATVIC_DB_PASSWORD are set — the URL's own credentials win; keep only one source");

/* --------------------------------------------------------------------- Redis */
const redisHost = env.RATVIC_REDIS_HOST || "";
const redisPort = Number(env.RATVIC_REDIS_PORT || 6379);
const redisSsl = String(env.RATVIC_REDIS_SSL || "false").toLowerCase() === "true";
const localRedis = isLocalDb(redisHost);

if (!redisHost) fail("RATVIC_REDIS_HOST is required");
else if (!Number.isInteger(redisPort) || redisPort < 1 || redisPort > 65535) fail(`RATVIC_REDIS_PORT is not a valid port: ${env.RATVIC_REDIS_PORT}`);
else ok(`redis ${redisHost}:${redisPort} tls=${redisSsl}`);

if (redisHost && !localRedis) {
  if (!redisSsl) fail("RATVIC_REDIS_SSL must be true for a remote Redis host (use the provider's rediss:// endpoint)");
  if (!env.RATVIC_REDIS_PASSWORD) fail("RATVIC_REDIS_PASSWORD is required for a remote Redis host");
}
if (redisHost && /^rediss?:\/\//.test(redisHost)) fail("RATVIC_REDIS_HOST must be a hostname, not a URL — split the URL into host/port/user/password");

/* ------------------------------------------------------------------ platform */
const jwt = env.RATVIC_JWT_SECRET || "";
if (!jwt) warn("RATVIC_JWT_SECRET is not set here (Render generates it) — required in production");
else if (jwt.length < 32) fail(`RATVIC_JWT_SECRET must be 32+ characters for HS256 (currently ${jwt.length})`);
else ok(`jwt secret ${mask(jwt)}`);

const cors = env.RATVIC_CORS_ORIGINS || "";
if (cors) {
  const origins = cors.split(",").map((o) => o.trim());
  origins.forEach((o) => {
    if (o.endsWith("/")) fail(`CORS origin has a trailing slash: ${o}`);
    if (o.includes("*")) fail(`CORS origin must not be a wildcard: ${o}`);
    if (!/^https?:\/\//.test(o)) fail(`CORS origin must include a scheme: ${o}`);
  });
  if (origins.length) ok(`${origins.length} CORS origin(s) configured`);
}

/* ----------------------------------------------------------------- connect */
async function checkDatabase() {
  const url = dbUrl || `postgresql://${env.RATVIC_DB_USER}:${encodeURIComponent(env.RATVIC_DB_PASSWORD || "")}@${env.RATVIC_DB_HOST}:${env.RATVIC_DB_PORT || 5432}/${env.RATVIC_DB_NAME}?sslmode=${env.RATVIC_DB_SSLMODE || "prefer"}`;
  const libpq = url.replace(/^jdbc:/, "");
  try {
    const { stdout } = await run("psql", [libpq, "-tAc", "select current_database(), version()"], { timeout: 15000 });
    ok(`database connected: ${stdout.trim().split("\n")[0]}`);
    return true;
  } catch (e) {
    // psql echoes the URL it was given; strip any credentials before printing.
    const raw = (e.stderr || e.message || "").trim().split("\n").slice(0, 2).join(" | ");
    const detail = raw.replace(/\/\/[^\s@/]+@/g, "//***@");
    fail(`database connection failed: ${detail || "unknown error"}`);
    return false;
  }
}

function checkRedis() {
  return new Promise((resolve) => {
    const socket = redisSsl
      ? tls.connect({ host: redisHost, port: redisPort, servername: redisHost, timeout: 8000 })
      : net.connect({ host: redisHost, port: redisPort, timeout: 8000 });
    let buffer = "";
    let step = env.RATVIC_REDIS_PASSWORD ? "auth" : "ping";
    const done = (okFlag, message) => {
      socket.destroy();
      if (okFlag) ok(message);
      else fail(message);
      resolve(okFlag);
    };
    socket.on("connect", () => {
      if (env.RATVIC_REDIS_PASSWORD) {
        const cmd = env.RATVIC_REDIS_USERNAME
          ? `AUTH ${env.RATVIC_REDIS_USERNAME} ${env.RATVIC_REDIS_PASSWORD}`
          : `AUTH ${env.RATVIC_REDIS_PASSWORD}`;
        socket.write(`${cmd}\r\n`);
      } else {
        socket.write("PING\r\n");
      }
    });
    socket.on("secureConnect", () => {
      if (env.RATVIC_REDIS_PASSWORD) socket.write(`${env.RATVIC_REDIS_USERNAME ? `AUTH ${env.RATVIC_REDIS_USERNAME} ${env.RATVIC_REDIS_PASSWORD}` : `AUTH ${env.RATVIC_REDIS_PASSWORD}`}\r\n`);
      else socket.write("PING\r\n");
    });
    socket.on("data", (chunk) => {
      buffer += chunk.toString();
      if (buffer.includes("-ERR") || buffer.includes("-WRONGPASS") || buffer.includes("-NOAUTH")) {
        return done(false, `redis rejected authentication: ${buffer.trim().slice(0, 80)}`);
      }
      if (step === "auth" && buffer.includes("+OK")) {
        step = "ping";
        buffer = "";
        socket.write("PING\r\n");
        return;
      }
      if (buffer.includes("+PONG")) return done(true, `redis connected${redisSsl ? " over TLS" : ""} and answered PING`);
    });
    socket.on("timeout", () => done(false, `redis timed out after 8s at ${redisHost}:${redisPort}`));
    socket.on("error", (e) => done(false, `redis connection failed: ${e.code || e.message}`));
  });
}

/* ------------------------------------------------------------------- report */
console.log(`\nRATVIC preflight — env: ${envPath}${connect ? " (with connection checks)" : " (validation only)"}\n`);
for (const n of notes) console.log(`  OK    ${n}`);
for (const w of warnings) console.log(`  WARN  ${w}`);
for (const e of errors) console.log(`  FAIL  ${e}`);

let connectionFailed = false;
if (connect && errors.length === 0) {
  console.log("\n  connecting…");
  const errorsBefore = errors.length;
  const notesBefore = notes.length;
  const dbOk = await checkDatabase();
  const redisOk = await checkRedis();
  // Results of the live checks are added after the report above was printed, so emit them now.
  for (const n of notes.slice(notesBefore)) console.log(`  OK    ${n}`);
  for (const e of errors.slice(errorsBefore)) console.log(`  FAIL  ${e}`);
  connectionFailed = !(dbOk && redisOk);
}

const hardErrors = errors.filter((e) => !e.startsWith("database connection failed") && !e.startsWith("redis "));
console.log("");
if (hardErrors.length) {
  console.log(`Configuration: ${hardErrors.length} problem(s). Fix these before deploying.\n`);
  process.exit(1);
}
if (connectionFailed) {
  console.log("Configuration looks valid, but a connection failed. See the FAIL lines above.\n");
  process.exit(2);
}
console.log(connect ? "Preflight passed: configuration valid and both services reachable.\n" : "Preflight passed: configuration valid. Re-run with --connect to test reachability.\n");
